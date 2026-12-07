import { eq } from "drizzle-orm";
import { strToU8, zipSync } from "fflate";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";
import { mediaFor, mediaReady, readMedia } from "@/lib/studio-media";
import { current } from "@/lib/studio";
import { destination, composeFinal, composeScript, frameCount } from "@/lib/content";
import { renderFrame } from "@/lib/content-render";

export const dynamic = "force-dynamic";

/** Архив для ручной публикации: картинки, готовый текст и раскадровка. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (u?.role !== "admin") return new Response("Not found", { status: 404 });
  const item = db
    .select()
    .from(schema.contentItems)
    .where(eq(schema.contentItems.id, Number((await params).id)))
    .get();
  if (!item) return new Response("Not found", { status: 404 });
  const p = item.productId
    ? (db.select().from(schema.products).where(eq(schema.products.id, item.productId)).get() ?? null)
    : null;
  const s = item.data.studio;
  if (s && (s.pending || !current(item, p) || !["approved", "published"].includes(item.status)))
    return new Response("Требуется проверка", { status: 409 });
  const media = mediaFor(item);
  if (s && (s.media || s.mode === "story") && !mediaReady(item)) return new Response("Обновите файлы выпуска", { status: 409 });
  const files: Record<string, Uint8Array> = {
    "текст.txt": strToU8(composeFinal(item, p)),
    [item.kind === "reel" ? "раскадровка.txt" : "слайды.txt"]: strToU8(composeScript(item)),
  };
  if (media?.video) {
    files["reel.mp4"] = new Uint8Array(readMedia(media.video));
    files["cover.png"] = new Uint8Array(readMedia(media.frames[0]));
  } else
    for (let n = 0; n < frameCount(item); n++)
      files[`${item.kind === "reel" ? "кадр" : "слайд"}-${String(n + 1).padStart(2, "0")}.png`] = new Uint8Array(
        await renderFrame(item, p, n),
      );
  if (s) {
    files["редактору.txt"] = strToU8([s.proof, ...(s.openings ?? [])].join("\n\n"));
    if (s.mode === "article" || s.mode === "review") {
      const esc = (v: string) =>
        v.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
      const d = item.data,
        link = destination(item, p),
        slug = s.seo?.slug ?? "review";
      const body = d.caption
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => (line.startsWith("## ") ? "<h2>" + esc(line.slice(3)) + "</h2>" : "<p>" + esc(line) + "</p>"))
        .join("\n");
      files[slug + ".html"] = strToU8(
        `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.hook)}</title><meta name="description" content="${esc(s.seo?.description ?? d.hook)}"><article><h1>${esc(d.hook)}</h1>${body}<p><a href="${esc(link)}">${esc(d.cta || "Подробнее")}</a></p></article></html>`,
      );
      files[slug + ".md"] = strToU8("# " + composeFinal(item, p).replaceAll("<", "&lt;"));
    }
  }
  const zip = zipSync(files, { level: 0 });
  return new Response(new Uint8Array(zip), {
    headers: {
      "content-type": "application/zip",
      "cache-control": "private, no-store",
      "content-disposition": `attachment; filename="multibook-content-${item.id}.zip"`,
    },
  });
}
