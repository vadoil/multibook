import type { Metadata } from "next";
import { Desk, type Filters } from "@/components/content/Desk";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

import { ProductPicker, SubmitButton } from "@/components/content/ContentControls";
import { aiReady } from "@/lib/ai";
import { requireAdmin } from "@/lib/auth";
import { ANGLES } from "@/lib/content";
import { modes, weekKey } from "@/lib/studio";
import { createContent } from "./actions";
import "./content.css";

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
  searchParams: Promise<Filters & { product?: string; error?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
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
    })
    .from(schema.products)
    .where(eq(schema.products.isActive, true))
    .orderBy(schema.products.sortOrder)
    .all()
    .map((p) => ({
      id: p.id,
      title: p.title,
      type: p.type,
      image: p.images[0] ? `/_next/image?url=${encodeURIComponent(p.images[0])}&w=96&q=75` : null,
    }));
  const waiting = items.filter((x) => x.item.data.studio?.pending).length;
  const weekly = items.find((x) => x.item.data.studio?.week === weekKey());
  return (
    <div className="cf">
      <header className="cf-head mb-desk">
        <div>
          <small>MULTIBOOK　 /　 АРТВОРК #381</small>
          <h1>Контент-завод</h1>
          <p>Здесь можно выбрать сюжет, собрать серию и проверить каждый материал перед выпуском.</p>
        </div>
        <div className="desk-links">
          <a href="?view=review#production">На проверке · {items.filter((x) => x.item.status === "review").length}</a>
          <a href="?view=waiting#production">Ждут агента · {waiting}</a>
          <a href={weekly ? "/admin/content/" + weekly.item.id : "?kind=article#new"}>
            {weekly ? "Открыть статью недели →" : "Запланировать статью недели ↓"}
          </a>
        </div>
      </header>
      {sp.error && (
        <p className="cf-alert" role="alert">
          {sp.error}
        </p>
      )}

      <details id="new" className="studio-new" open={!items.length || Boolean(sp.idea || sp.product || sp.kind || sp.error)}>
        <summary>Новая тема и выбор форматов</summary>
        <form action={createContent} className="cf-create">
          <section>
            <h2>Товар</h2>
            <p className="cf-hint">
              Выберите основу. Для бизнес-подарков берём фото выполненных заказов и ведём к расчёту тиража. Для розницы используем
              фото и ссылку товара.
            </p>
            <ProductPicker products={products} initial={Number(sp.product) || undefined} />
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
                    defaultChecked={sp.kind === "article" ? k.v === "article" : i === 0}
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
              Для серии всегда работает редакция. Быстрый режим доступен для поста, карусели и конструктора. При подключённой
              модели расходуется её лимит. Остальные форматы попадут в очередь редакции.
            </p>
            <h2>О чём расскажем</h2>
            <select defaultValue={sp.angle || "how"} name="angle" aria-label="Тема">
              {ANGLES.map((a) => (
                <option key={a.v} value={a.v}>
                  {a.label}
                </option>
              ))}
            </select>
            <h2>Замысел и источники</h2>
            <textarea
              name="note"
              defaultValue={sp.idea}
              rows={4}
              placeholder="Необязательно. Например, что останется в блокноте после конференции? Для разбора приложите цитату, ссылку и основание для использования."
            />
            <SubmitButton className="cf-primary" pending="Готовим карточку…">
              Добавить в работу
            </SubmitButton>
          </section>
        </form>
      </details>

      <Desk items={items} sp={sp} />
    </div>
  );
}
