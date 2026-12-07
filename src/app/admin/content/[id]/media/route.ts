import { createReadStream, statSync } from "node:fs";
import { Readable } from "node:stream";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";
import { attach, mediaFor, mediaPath } from "@/lib/studio-media";
import { SITE } from "@/lib/site";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
const missing = () => new Response(null, { status: 404 });
export async function GET(req: Request, { params }: Context) {
  if ((await currentUser())?.role !== "admin") return missing();
  const id = Number((await params).id);
  const item = db.select().from(schema.contentItems).where(eq(schema.contentItems.id, id)).get();
  const key = item && mediaFor(item)?.video;
  if (!key) return missing();
  const path = mediaPath(key),
    size = statSync(path, { throwIfNoEntry: false })?.size;
  if (!size) return missing();
  const range = req.headers.get("range"),
    m = range?.match(/^bytes=(\d*)-(\d*)$/);
  const start = m?.[1] ? Number(m[1]) : m?.[2] ? Math.max(0, size - Number(m[2])) : 0;
  const end = m?.[1] && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
  if (range && (!m || (!m[1] && !m[2]) || start > end))
    return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
  const headers = new Headers({
    "Content-Type": "video/mp4",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
    "Content-Length": String(end - start + 1),
  });
  if (range) headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  if (new URL(req.url).searchParams.has("dl")) headers.set("Content-Disposition", `attachment; filename="multibook-${id}.mp4"`);
  return new Response(Readable.toWeb(createReadStream(path, { start, end })) as ReadableStream, {
    headers,
    status: range ? 206 : 200,
  });
}
export async function POST(req: Request, { params }: Context) {
  if ((await currentUser())?.role !== "admin" || req.headers.get("origin") !== new URL(SITE.url).origin) return missing();
  const id = Number((await params).id);
  const back = new URL("/admin/content/" + id, SITE.url);
  try {
    const size = Number(req.headers.get("content-length"));
    if (!size || size > 50 * 1024 * 1024) throw Error("Общий размер файлов до 50 МБ");
    const f = await req.formData();
    const frames = await Promise.all(
      f.getAll("frames").map(async (file) => {
        if (!(file instanceof File)) throw Error("Выберите PNG");
        return Buffer.from(await file.arrayBuffer());
      }),
    );
    const video = f.get("video");
    attach(id, Number(f.get("version")), frames, video instanceof File ? Buffer.from(await video.arrayBuffer()) : undefined);
    back.searchParams.set("ok", "Файлы на проверке");
  } catch (e) {
    back.searchParams.set(
      "error",
      e instanceof Error && /^[А-Я]/.test(e.message) ? e.message : "Проверьте файлы и повторите загрузку",
    );
  }
  return Response.redirect(back, 303);
}
