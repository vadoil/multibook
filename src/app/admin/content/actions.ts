"use server";

import { randomUUID } from "node:crypto";
import { mediaReady } from "@/lib/studio-media";
import { imagesFor } from "@/lib/editorial-images";
import { enqueue, current, match, modes, nextTime, type Mode } from "@/lib/studio";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { CONTENT_KINDS, CONTENT_STATUSES, type ContentKind, type ContentStatus } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ANGLES, type Angle, composeFinal, frameCount, generateContent, normalizeData } from "@/lib/content";
import { renderFrame } from "@/lib/content-render";
import { CHANNELS, type Channel, publish } from "@/lib/publish";
import { findReel, openingIndex, reelAssignment } from "@/lib/reel-library";

// Каждое действие само проверяет права.

const getItem = (id: number) => db.select().from(schema.contentItems).where(eq(schema.contentItems.id, id)).get();
const getProduct = (id: number | null) =>
  id ? (db.select().from(schema.products).where(eq(schema.products.id, id)).get() ?? null) : null;
const msg = (id: number, key: "ok" | "error", text: string) =>
  `/admin/content/${id}?${key}=${encodeURIComponent(text.slice(0, 300))}`;

export async function createContent(fd: FormData) {
  const admin = await requireAdmin();
  const productId = Number(fd.get("productId"));
  const mode = String(fd.get("kind")) as Mode;
  if (!Object.hasOwn(modes, mode)) redirect("/admin/content?error=" + encodeURIComponent("Выберите хотя бы один формат"));
  const kind: ContentKind = mode === "story" || mode === "quick" ? "reel" : mode === "carousel" ? "carousel" : "post";
  const reel = findReel(String(fd.get("reelId") ?? ""));
  if (fd.has("reelId") && !reel) redirect("/admin/content?error=" + encodeURIComponent("Сюжет не найден. Выберите его в подборке заново."));
  const angle = (reel?.angle ?? ANGLES.find((a) => a.v === fd.get("angle"))?.v ?? "review") as Angle;
  const p = getProduct(productId);
  if (!p || !CONTENT_KINDS.includes(kind)) redirect("/admin/content?error=" + encodeURIComponent("Выберите товар и формат"));
  const brief = String(fd.get("note") ?? "")
    .trim()
    .slice(0, 2200);
  if (!p.isActive || !p.images.length)
    redirect("/admin/content?error=" + encodeURIComponent("Нужен активный товар с фотографией"));
  const formats = [...new Set(fd.getAll("kind").map(String))].filter((v) => Object.hasOwn(modes, v)) as Mode[];
  // Only an explicit submit creates a draft. Build the seed from curated sources,
  // not from editable/hidden copies of openings and proof in the browser.
  if (reel && (mode !== "story" || formats.length !== 1 || !["Тетради", "Блокноты"].includes(p.type) || p.stock === 0))
    redirect("/admin/content?error=" + encodeURIComponent("Для сюжета выберите доступную модель блокнота и формат story."));
  const seed = reel ? reelAssignment(reel, openingIndex(String(fd.get("opening") ?? "")), p) : undefined;
  if (formats.length > 1) {
    const series = randomUUID();
    const ids = db.transaction(() => formats.map((m) => enqueue(p.id, m, brief, angle, admin.email, series).id), {
      behavior: "immediate",
    });
    redirect("/admin/content?ids=" + ids.join(",") + "#production");
  }
  if (fd.get("engine") !== "router" || ["article", "review", "story"].includes(mode)) {
    const { id } = enqueue(p.id, mode, brief, angle, admin.email, undefined, seed);
    redirect("/admin/content/" + id);
  }
  const g = await generateContent(p, kind, angle, String(fd.get("note") ?? ""));
  const now = new Date();
  const row = db
    .insert(schema.contentItems)
    .values({
      productId: p.id,
      kind,
      title: g.title,
      angle,
      data: g.data,
      source: g.source,
      createdBy: admin.email,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: schema.contentItems.id })
    .get();
  revalidatePath("/admin/content");
  redirect(
    g.warning ? msg(row.id, "error", `ИИ не ответил, собран черновик по шаблону. ${g.warning}`) : `/admin/content/${row.id}`,
  );
}

export async function regenerateContent(id: number, fd: FormData) {
  await requireAdmin();
  const item = getItem(id);
  if (item?.data.studio || item?.status === "published") redirect(msg(id, "error", "Сначала верните материал в работу"));
  const p = getProduct(item?.productId ?? null);
  if (!item || !p) redirect("/admin/content");
  const g = await generateContent(p, item.kind, (item.angle as Angle) ?? "review", String(fd.get("note") ?? ""));
  db.update(schema.contentItems)
    .set({
      title: g.title,
      data: { ...g.data, template: item.data.template },
      source: g.source,
      status: "draft",
      updatedAt: nextTime(item),
    })
    .where(match(item))
    .run();
  redirect(
    g.warning
      ? msg(id, "error", `ИИ не ответил, собран черновик по шаблону. ${g.warning}`)
      : msg(id, "ok", "Новый вариант готов"),
  );
}

export async function saveContent(id: number, fd: FormData) {
  await requireAdmin();
  const item = getItem(id);
  if (!item) redirect("/admin/content");
  const p = getProduct(item.productId);
  const s = (k: string) => String(fd.get(k) ?? "");
  const count = Math.min(8, Number(fd.get("count")) || 0);
  const rows = Array.from({ length: count }, (_, i) => i);
  let slides = rows.map((i) => ({
    title: s(`slide_title_${i}`),
    text: s(`slide_text_${i}`),
    image: Number(s(`slide_image_${i}`)),
  }));
  let scenes = rows.map((i) => ({
    seconds: Number(s(`scene_seconds_${i}`)),
    image: Number(s(`scene_image_${i}`)),
    overlay: s(`scene_overlay_${i}`),
    voice: s(`scene_voice_${i}`),
  }));
  const op = s("op");
  if (op === "add") {
    slides = [...slides, { title: "Новый слайд", text: "", image: 0 }];
    scenes = [...scenes, { seconds: 3, image: 0, overlay: "Новый кадр", voice: "" }];
  } else if (op.startsWith("del:") && count > 1) {
    const k = Number(op.slice(4));
    slides = slides.filter((_, i) => i !== k);
    scenes = scenes.filter((_, i) => i !== k);
  }
  const data = normalizeData(
    {
      hook: s("hook"),
      caption: s("caption"),
      cta: s("cta"),
      hashtags: s("hashtags").split(/[\s,]+/),
      template: s("template") as "photo",
      music: s("music"),
      slides,
      scenes,
    },
    item.kind,
    { images: imagesFor(p, item.angle) },
  );
  if (item.status === "published" || Number(fd.get("version")) !== item.updatedAt.getTime())
    redirect(msg(id, "error", "Карточка изменилась или уже опубликована. Обновите страницу."));
  data.cover = item.data.cover;
  const studio = item.data.studio;
  if (studio) {
    if (studio.mode === "article") data.caption = s("caption").trim().slice(0, 16000);
    data.studio = {
      ...studio,
      channel: s("channel").trim().slice(0, 64),
      planned: /^\d{4}-\d{2}-\d{2}$/.test(s("planned")) ? s("planned") : "",
      permission: fd.get("permission") === "yes",
      proof: s("proof").trim().slice(0, 3000),
      url: undefined,
    };
    if (studio.seo) data.studio.seo = { ...studio.seo, description: s("description").trim().slice(0, 200) };
  }
  const saved = db
    .update(schema.contentItems)
    .set({ title: s("title").trim().slice(0, 120) || item.title, data, status: "draft", updatedAt: nextTime(item) })
    .where(match(item))
    .run();
  if (!saved.changes) redirect(msg(id, "error", "Версия изменилась"));
  revalidatePath("/admin/content");
  redirect(msg(id, "ok", "Сохранено, превью обновлено"));
}

export async function requestRevision(id: number, version: number, fd: FormData) {
  await requireAdmin();
  const c = getItem(id);
  if (!c?.data.studio || c.status === "published" || c.updatedAt.getTime() !== version)
    redirect(msg(id, "error", "Обновите карточку"));
  const note = String(fd.get("note") ?? "")
    .trim()
    .slice(0, 1800);
  if (!note) redirect(msg(id, "error", "Укажите правку"));
  const old = c.data.studio;
  const studio = {
    ...old,
    pending: true,
    brief: (old.brief + "\n" + note).slice(-4000),
    history: [...(old.history ?? []), "Правка · " + note],
  };
  if (
    !db
      .update(schema.contentItems)
      .set({ data: { ...c.data, studio }, status: "draft", updatedAt: nextTime(c) })
      .where(match(c))
      .run().changes
  )
    redirect(msg(id, "error", "Версия изменилась"));
  redirect(msg(id, "ok", "Правка добавлена в очередь"));
}

export async function setContentStatus(id: number, status: ContentStatus, version: number, fd: FormData) {
  await requireAdmin();
  const c = getItem(id);
  if (!c || c.updatedAt.getTime() !== version || !CONTENT_STATUSES.includes(status))
    redirect(msg(id, "error", "Обновите карточку"));
  const allowed = {
    draft: ["review", "approved"],
    review: ["draft", "approved"],
    approved: ["published", "draft"],
    published: ["approved"],
  };
  if (!allowed[c.status].includes(status)) redirect(msg(id, "error", "Проверьте этап"));
  const studio = c.data.studio;
  if (
    studio &&
    (studio.mode === "story" || studio.media) &&
    (status === "approved" || status === "published") &&
    c.status !== "published" &&
    !mediaReady(c)
  )
    redirect(msg(id, "error", "Загрузите готовые файлы для этой версии"));
  if (
    status !== "draft" &&
    c.status !== "published" &&
    (studio?.pending ||
      !current(c, getProduct(c.productId)) ||
      !c.data.caption.trim() ||
      !c.data.hook.trim() ||
      (studio && !studio.proof?.trim()))
  )
    redirect(msg(id, "error", "Сверьте товар, текст, источники и дождитесь ответа редакции"));
  if (studio) {
    if (status !== "draft" && c.status !== "published") {
      if (
        studio.mode === "review" &&
        (!studio.permission ||
          !/https:\/\/[^\s]+/.test(studio.proof ?? "") ||
          !c.data.caption.includes("Менеджер") ||
          !c.data.caption.includes("ИИ"))
      )
        redirect(
          msg(
            id,
            "error",
            "Проверьте ссылку на отзыв, обе реплики и подтвердите право использовать цитату. Сохраните изменения.",
          ),
        );
      if (studio.mode === "article" && (!studio.seo?.description || !/^## .+/m.test(c.data.caption)))
        redirect(msg(id, "error", "Проверьте описание и подзаголовки статьи"));
    }
    let url: string | undefined;
    if (status === "published") {
      try {
        const u = new URL(String(fd.get("url")));
        if (u.protocol !== "https:" || u.username || u.password) throw Error();
        url = u.href;
      } catch {
        redirect(msg(id, "error", "Вставьте HTTPS-ссылку на публикацию"));
      }
    }
    c.data.studio = {
      ...studio,
      url,
      history: [
        ...(studio.history ?? []),
        {
          draft: "Возвращено в работу",
          review: "Передано на проверку",
          approved: "Одобрено",
          published: "Размещено вручную " + url,
        }[status],
      ],
    };
  }
  if (
    !db
      .update(schema.contentItems)
      .set({ status, data: c.data, updatedAt: nextTime(c) })
      .where(match(c))
      .run().changes
  )
    redirect(msg(id, "error", "Версия изменилась"));
  revalidatePath("/admin/content");
  revalidatePath("/admin/content/" + id);
}

export async function deleteContent(id: number) {
  await requireAdmin();
  db.delete(schema.contentItems).where(eq(schema.contentItems.id, id)).run();
  revalidatePath("/admin/content");
  redirect("/admin/content");
}

export async function publishContent(id: number, channel: Channel) {
  await requireAdmin();
  const item = getItem(id);
  if (!item) redirect("/admin/content");
  if (item.data.studio) redirect(msg(id, "error", "У этого материала ручной выпуск"));
  const label = CHANNELS.find((c) => c.v === channel)?.label ?? channel;
  // Публикуем только утверждённое: это уходит наружу и назад не возвращается.
  if (item.status !== "approved" && item.status !== "published") redirect(msg(id, "error", "Сначала утвердите материал"));
  const p = getProduct(item.productId);
  try {
    const images: Buffer[] = [];
    for (let n = 0; n < frameCount(item); n++) images.push(await renderFrame(item, p, n));
    await publish(channel, composeFinal(item, p), images);
  } catch (e) {
    redirect(msg(id, "error", `Не опубликовано: ${(e as Error).message}`));
  }
  db.update(schema.contentItems)
    .set({ status: "published", publishedTo: [...new Set([...item.publishedTo, label])], updatedAt: new Date() })
    .where(eq(schema.contentItems.id, id))
    .run();
  revalidatePath("/admin/content");
  redirect(msg(id, "ok", `Опубликовано: ${label}`));
}
