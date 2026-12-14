import type { Metadata } from "next";
import { Desk, type Filters } from "@/components/content/Desk";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

import { ProductPicker, SubmitButton } from "@/components/content/ContentControls";
import { aiReady } from "@/lib/ai";
import { requireAdmin } from "@/lib/auth";
import { ANGLES } from "@/lib/content";
import { StudioShell, titleOf } from "@/components/content/StudioShell";
import { modes } from "@/lib/studio";
import { createContent } from "./actions";
import "./content.css";
import { ReelLibrary } from "@/components/content/ReelLibrary";
import { findReel, openingIndex, OPENING_LABELS, reelAssignment } from "@/lib/reel-library";

export const metadata: Metadata = { title: "Контент-завод" };

const KINDS = [
  { v: "story", hint: "Живая съёмка, интрига и развязка" },
  { v: "post", hint: "Товар или подарок для компании" },
  { v: "carousel", hint: "Покажите детали по шагам" },
  { v: "review", hint: "Менеджер и ИИ разбирают реальный отзыв" },
  { v: "article", hint: "Один материал в неделю для сайта" },
  { v: "quick", hint: "Быстрая сборка из фото" },
] as const;

export default async function ContentBoard({
  searchParams,
}: {
  searchParams: Promise<Filters & { product?: string; error?: string; reel?: string; opening?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const reel = findReel(sp.reel);
  const opening = openingIndex(sp.opening);
  const assignment = reel ? reelAssignment(reel, opening) : undefined;
  const items = db
    .select({ item: schema.contentItems, product: schema.products.shortTitle, slug: schema.products.slug })
    .from(schema.contentItems)
    .leftJoin(schema.products, eq(schema.products.id, schema.contentItems.productId))
    .orderBy(desc(schema.contentItems.updatedAt))
    .all();
  const products = db
    .select({
      id: schema.products.id,
      title: schema.products.shortTitle,
      type: schema.products.type,
      images: schema.products.images,
      slug: schema.products.slug,
      stock: schema.products.stock,
    })
    .from(schema.products)
    .where(eq(schema.products.isActive, true))
    .orderBy(schema.products.sortOrder)
    .all()
    .map((p) => ({
      id: p.id,
      title: p.title,
      type: p.type,
      slug: p.slug,
      stock: p.stock,
      image: p.images[0] ? `/_next/image?url=${encodeURIComponent(p.images[0])}&w=96&q=75` : null,
    }));
  const view = sp.view || (sp.kind || sp.idea || sp.product || reel ? "new" : "now");
  const eligible = reel ? products.filter((p) => p.image && ["Тетради", "Блокноты"].includes(p.type) && p.stock !== 0) : products;
  return (
    <StudioShell items={items.map((x) => x.item)} view={view}>
      <div className="cf">
        <header className="studio-title">
          <small>АРТВОРК #381　 /　 КОНТЕНТ-ЗАВОД</small>
          <h1>{view === "new" ? "Новая тема" : titleOf(view)}</h1>
        </header>
        {sp.error && (
          <p className="cf-alert" role="alert">
            {sp.error}
          </p>
        )}

        {(view === "new" || sp.error || (!items.length && view !== "reels")) && (
          <details
            id="new"
            className="studio-new"
            open={view === "new" || !items.length || Boolean(sp.idea || sp.product || sp.kind || sp.error)}
          >
            <summary>Новая тема и выбор форматов</summary>
            <form key={reel ? reel.id + opening : "new"} action={createContent} className="cf-create">
              {reel && assignment && <div className="reels-handoff"><span className="reels-new">★ Новое</span><h2>{reel.id} · {reel.title} · начало {OPENING_LABELS[opening]}</h2><p>«{assignment.hook}»</p><p>Задание перенесено в форму. Выберите модель и нажмите «Добавить в работу», когда будете готовы. Карточка пока не создана.</p><input type="hidden" name="reelId" value={reel.id}/><input type="hidden" name="opening" value={OPENING_LABELS[opening]}/><a href="?view=reels#studio-top">Вернуться к подборке</a></div>}
              <section>
                <h2>Товар</h2>
                <p className="cf-hint">
                  Выберите основу. Для бизнес-подарков берём фото выполненных заказов и ведём к расчёту тиража. Для розницы
                  используем фото и ссылку товара.
                </p>
                <ProductPicker products={eligible} initial={reel ? undefined : Number(sp.product) || undefined} verify={Boolean(reel)} />
              </section>
              <section>
                <h2>Форматы</h2>
                <p>Можно выбрать несколько. По одной теме редакция подготовит отдельный материал для каждого формата.</p>
                <div className="cf-kinds">
                  {KINDS.map((k, i) => (
                    <label key={k.v}>
                      <input
                        type="checkbox"
                        name="kind"
                        value={k.v}
                        defaultChecked={reel ? k.v === "story" : KINDS.some((kind) => kind.v === sp.kind) ? k.v === sp.kind : i === 0}
                        disabled={Boolean(reel) && k.v !== "story"}
                      />
                      <b>{modes[k.v]}</b>
                      <small>{k.hint}</small>
                    </label>
                  ))}
                </div>
              </section>
              <section>
                <h2>Кто готовит материал</h2>
                <select name="engine" aria-label="Исполнитель">
                  <option value="agent">Редакция · Codex или Claude</option>
                  <option value="router">Быстрый режим · {aiReady() ? "NordRouter" : "шаблон"}</option>
                </select>
                <p className="cf-hint">
                  Для серии всегда работает редакция. Быстрый режим доступен для поста, карусели и конструктора. При
                  подключённой модели расходуется её лимит. Остальные форматы попадут в очередь редакции.
                </p>
                <h2>О чём расскажем</h2>
                <select key={reel?.id || "angle"} defaultValue={reel?.angle || sp.angle || "how"} name="angle" aria-label="Тема" disabled={Boolean(reel)}>
                  {ANGLES.map((a) => (
                    <option key={a.v} value={a.v}>
                      {a.label}
                    </option>
                  ))}
                </select>
                {reel && <input type="hidden" name="angle" value={reel.angle}/>}
                <h2>Замысел и источники</h2>
                <textarea
                  name="note"
                  defaultValue={assignment?.brief || sp.idea}
                  rows={4}
                  placeholder="Необязательно. Например, что останется в блокноте после конференции? Для разбора приложите цитату, ссылку и основание для использования."
                />
                {assignment && <div className="reels-seed-fields"><label>openings · выбранное начало первым<textarea name="openings" readOnly value={assignment.openings.join("\n")} rows={4}/></label><label>proof · ограничения и план съёмки<textarea name="proof" readOnly value={assignment.proof} rows={8}/></label><p className="cf-hint">После выбора модель и источники её фото добавятся к proof. Задание останется в ручной очереди редакции.</p></div>}
                <SubmitButton className="cf-primary" pending="Готовим карточку…">
                  Добавить в работу
                </SubmitButton>
              </section>
            </form>
          </details>
        )}

        {view === "reels" ? <ReelLibrary /> : view !== "new" && <Desk items={items} sp={sp} />}
      </div>
    </StudioShell>
  );
}
