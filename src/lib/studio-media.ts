import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { eq } from "drizzle-orm";
import { db, schema } from "../db";
import type { ContentItem, ContentData } from "../db/schema";
import { match, nextTime } from "./studio";

export type Media = { signature: string; frames: string[]; video?: string };
const root = () => join(dirname(process.env.DATABASE_PATH || "./data/multibook.db"), "editorial-media");
const hash = (b: Buffer | string) => createHash("sha256").update(b).digest("hex");
function signature(d: ContentData) {
  return hash(
    JSON.stringify(
      d.scenes.length
        ? [d.scenes.map((x) => [x.image, x.overlay, x.voice, x.seconds]), d.music || ""]
        : [d.template, d.slides.map((x) => [x.image, x.title, x.text])],
    ),
  );
}
export function mediaFor(item: ContentItem) {
  const m = item.data.studio?.media;
  return m && !item.data.studio?.pending && m.signature === signature(item.data) ? m : undefined;
}
export function mediaPath(key: string) {
  if (!/^[a-f0-9]{64}\.(png|mp4)$/.test(key)) throw Error("Неверный файл");
  return join(root(), key);
}
export function readMedia(key: string) {
  return readFileSync(mediaPath(key));
}
export function mediaReady(item: ContentItem) {
  const m = mediaFor(item);
  return (
    !!m && [...m.frames, ...(m.video ? [m.video] : [])].every((k) => existsSync(mediaPath(k)) && statSync(mediaPath(k)).size > 0)
  );
}
function store(bytes: Buffer, ext: "png" | "mp4") {
  const key = hash(bytes) + "." + ext;
  mkdirSync(root(), { recursive: true, mode: 0o700 });
  const file = mediaPath(key);
  if (!existsSync(file)) writeFileSync(file, bytes, { flag: "wx", mode: 0o600 });
  return key;
}
function mp4(b: Buffer) {
  const boxes = new Set<string>();
  for (let at = 0; at + 8 <= b.length;) {
    const size = b.readUInt32BE(at);
    if (size < 8 || size > b.length - at) return false;
    boxes.add(b.toString("ascii", at + 4, at + 8));
    at += size;
  }
  return ["ftyp", "moov", "mdat"].every((k) => boxes.has(k));
}
export function attach(id: number, version: number, frames: Buffer[], video?: Buffer) {
  const item = db.select().from(schema.contentItems).where(eq(schema.contentItems.id, id)).get();
  const s = item?.data.studio;
  if (!item || !s || s.pending || !["draft", "review"].includes(item.status) || item.updatedAt.getTime() !== version)
    throw Error("Откройте актуальный материал на проверке или в черновиках");
  const reel = item.kind === "reel";
  if (reel !== !!video || frames.length !== (reel ? 1 : item.data.slides.length))
    throw Error("Нужны все слайды или ролик с обложкой");
  if (video && (video.length > 40 * 1024 * 1024 || !mp4(video))) throw Error("Нужен MP4 до 40 МБ");
  for (const b of frames) {
    if (
      b.length < 67 ||
      b.toString("ascii", 12, 16) !== "IHDR" ||
      b.toString("ascii", b.length - 8, b.length - 4) !== "IEND" ||
      !b.includes(Buffer.from("IDAT")) ||
      b.length > 6 * 1024 * 1024 ||
      b.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a" ||
      b.readUInt32BE(16) !== 1080 ||
      b.readUInt32BE(20) !== (reel ? 1920 : 1350)
    )
      throw Error("Проверьте PNG, размер и ориентацию");
  }
  const media = {
    signature: signature(item.data),
    frames: frames.map((b) => store(b, "png")),
    video: video ? store(video, "mp4") : undefined,
  };
  const updatedAt = nextTime(item);
  const data = {
    ...item.data,
    studio: {
      ...s,
      media,
      history: [
        ...(s.history ?? []),
        new Date().toISOString().slice(0, 10) +
          " · " +
          (reel ? "Загружены ролик и обложка" : "Загружено изображений — " + frames.length),
      ],
    },
  };
  if (!db.update(schema.contentItems).set({ data, status: "review", updatedAt }).where(match(item)).run().changes)
    throw Error("Материал изменился. Обновите страницу");
  return { id, version: updatedAt.getTime(), frames: frames.length, video: !!video };
}
