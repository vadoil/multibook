import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { ContentStatus } from "@/db/schema";
import { fmtDate } from "@/components/admin";
import { CopyButton, SubmitButton } from "@/components/content/ContentControls";
import { ContentPreview } from "@/components/content/ContentPreview";
import { requireAdmin } from "@/lib/auth";
import { composeFinal, frameCount, KIND_LABELS, STATUS_LABELS } from "@/lib/content";
import { CHANNELS } from "@/lib/publish";
import { imagesFor } from "@/lib/editorial-images";
import { current, modes } from "@/lib/studio";
import { deleteContent, requestRevision, publishContent, regenerateContent, saveContent, setContentStatus } from "../actions";
import { mediaFor } from "@/lib/studio-media";
import { StudioShell, stage } from "@/components/content/StudioShell";
import "../content.css";

export const metadata: Metadata = { title: "Материал" };

const TEMPLATES = [
  { v: "photo", label: "Фото во весь кадр" },
  { v: "paper", label: "Бумага" },
  { v: "ink", label: "Тёмный" },
] as const;

const NEXT: Record<ContentStatus, { to: ContentStatus; label: string }[]> = {
  draft: [
    { to: "review", label: "Отправить на проверку" },
    { to: "approved", label: "Утвердить" },
  ],
  review: [
    { to: "approved", label: "Утвердить" },
    { to: "draft", label: "Вернуть в черновики" },
  ],
  approved: [
    { to: "published", label: "Отметить опубликованным" },
    { to: "draft", label: "Вернуть в черновики" },
  ],
  published: [{ to: "approved", label: "Снять отметку" }],
};

export default async function ContentEditor({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  await requireAdmin();
  const id = Number((await params).id);
  const item = Number.isInteger(id)
    ? db.select().from(schema.contentItems).where(eq(schema.contentItems.id, id)).get()
    : undefined;
  if (!item) notFound();
  const p = item.productId
    ? (db.select().from(schema.products).where(eq(schema.products.id, item.productId)).get() ?? null)
    : null;
  const sp = await searchParams;
  const d = item.data;
  const studio = d.studio;
  const media = mediaFor(item);
  const related = studio?.series
    ? db
        .select()
        .from(schema.contentItems)
        .all()
        .filter((x) => x.id !== id && x.data.studio?.series === studio.series)
    : [];
  const reel = item.kind === "reel";
  const rows = reel ? d.scenes : d.slides;
  const final = composeFinal(item, p);
  const v = item.updatedAt.getTime();
  const approved = item.status === "approved" || item.status === "published";
  const thumbs = imagesFor(p, item.angle)
    .slice(0, 8)
    .map((u) => `/_next/image?url=${encodeURIComponent(u)}&w=96&q=75`);

  const editor = (
    <div className="cf cf-editor">
      <Link href="/admin/content" className="cf-back">
        ← Все материалы
      </Link>
      <header className="cf-edit-head">
        <div>
          <p className="cf-meta">
            <span className="cf-kind">{studio ? modes[studio.mode] : KIND_LABELS[item.kind]}</span>
            <span className="cf-state" data-status={item.status}>
              {STATUS_LABELS[item.status]}
            </span>
            {item.angle === "business" ? (
              <Link href="/corporate#portfolio">Портфолио типографии</Link>
            ) : (
              p && <Link href={`/admin/products/${p.id}`}>{p.shortTitle}</Link>
            )}
            <span>
              Текст: {item.source ?? "вручную"} · {fmtDate(item.updatedAt)}
            </span>
          </p>
          <h1>{item.title}</h1>
        </div>
        <div className="cf-steps">
          {!studio?.pending &&
            NEXT[item.status].map((s, i) => (
              <form key={s.to} action={setContentStatus.bind(null, item.id, s.to, v)}>
                {studio && s.to === "published" && (
                  <input name="url" required type="url" placeholder="Ссылка на публикацию" aria-label="Ссылка на публикацию" />
                )}
                <button className={i === 0 ? "cf-primary" : "cf-ghost"}>{s.label}</button>
              </form>
            ))}
        </div>
      </header>

      {sp.ok && (
        <p className="cf-alert" data-ok role="status">
          {sp.ok}
        </p>
      )}
      {sp.error && (
        <p className="cf-alert" role="alert">
          {sp.error}
        </p>
      )}

      {studio && (
        <section className="mb-task" id="brief">
          <nav className="mb-nav" aria-label="В карточке">
            <a href="#preview">Посмотреть</a>
            <a href="#text">Текст и план</a>
            <a href="#frames">{reel ? "Сценарий" : "Макет"}</a>
            <a href="#release">Выпуск и правки</a>
            {studio.history && <a href="#history">История</a>}
          </nav>
          {related.length > 0 && (
            <p>
              В этой серии{" "}
              {related.map((x) => (
                <Link key={x.id} href={"/admin/content/" + x.id}>
                  {" "}
                  · №{x.id} {KIND_LABELS[x.kind]}
                </Link>
              ))}
            </p>
          )}
          <h2>{studio.pending ? "Задание №" + id + " ждёт агента" : "Редакторская карточка №" + id}</h2>
          <p>{studio.brief}</p>
          {item.angle === "business" && <p>Фото из портфолио типографии. Ссылка ведёт к расчёту тиража.</p>}
          {studio.pending && (
            <>
              <p>В проекте Multibook скажите агенту следующую фразу. Он заберёт задание и вернёт черновик сюда.</p>
              <CopyButton
                text={
                  "Используй навык multibook-content-factory. Продолжи материал №" +
                  id +
                  " на sport-brend.ru до проверки редактором."
                }
                className="cf-ghost"
              />
              <code>Продолжи материал №{id} в Multibook</code>
            </>
          )}
          {!current(item, p) && <p role="alert">Карточка товара изменилась. Верните задание агенту для сверки.</p>}
          {studio.mode === "story" && !media && (
            <p>Фото ниже помогают проверить темп и плашки. Для финального ролика снимите действия из плана съёмки.</p>
          )}
          {studio.openings && (
            <details>
              <summary>Три варианта начала</summary>
              <ol>
                {studio.openings.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ol>
            </details>
          )}
          {studio.history && (
            <details id="history">
              <summary>История решений</summary>
              {studio.history.map((t, i) => (
                <p key={i}>{t}</p>
              ))}
            </details>
          )}
          {studio.url && <a href={studio.url}>Открыть публикацию ↗</a>}
        </section>
      )}
      <div className="cf-workbench">
        <aside className="cf-preview" id="preview">
          {studio?.media && !media && <p role="alert">Макет изменился. Загрузите свежие файлы перед утверждением.</p>}
          {media?.video ? (
            <>
              <video
                className="mb-player"
                controls
                playsInline
                preload="metadata"
                poster={`/admin/content/${id}/frame/0?v=${v}`}
                src={`/admin/content/${id}/media?v=${v}`}
              />
              <a className="cf-ghost" href={`/admin/content/${id}/media?dl=1`}>
                Скачать MP4
              </a>{" "}
              <a href={`/admin/content/${id}/frame/0?dl=1`}>Обложка PNG</a>
            </>
          ) : (
            <ContentPreview
              id={item.id}
              kind={item.kind}
              count={frameCount(item)}
              v={v}
              scenes={d.scenes.map((s) => ({ seconds: s.seconds }))}
            />
          )}
          {studio && !approved && !studio.pending && (
            <details className="mb-upload">
              <summary>Загрузить готовый {reel ? "ролик" : "макет"}</summary>
              <form action={`/admin/content/${id}/media`} method="post" encType="multipart/form-data">
                <p>Сначала сохраните правки в карточке. После загрузки материал вернётся на проверку.</p>
                <input type="hidden" name="version" value={v} />
                <label>
                  {reel ? "Обложка PNG 1080 × 1920" : "PNG 1080 × 1350 по порядку, файлов " + rows.length}
                  <input required type="file" name="frames" multiple={!reel && rows.length > 1} accept="image/png" />
                </label>
                {reel && (
                  <label>
                    Ролик MP4 до 40 МБ
                    <input required type="file" name="video" accept="video/mp4" />
                  </label>
                )}
                <button className="cf-primary">Загрузить на проверку</button>
              </form>
            </details>
          )}
        </aside>

        <form action={saveContent.bind(null, item.id)} className="cf-form" id="text">
          {studio && (
            <div className="cf-two">
              <label>
                Площадка
                <input name="channel" maxLength={64} defaultValue={studio.channel} placeholder="Например, ВКонтакте" />
              </label>
              <label>
                Дата в плане
                <input name="planned" type="date" defaultValue={studio.planned} />
              </label>
              <small>Публикуем вручную. Сохранение правок снимает утверждение.</small>
            </div>
          )}
          <button className="cf-sr" tabIndex={-1} aria-hidden="true">
            Сохранить
          </button>
          <input type="hidden" name="version" value={v} />
          {studio && (
            <>
              <label>
                Источники и план съёмки
                <textarea name="proof" rows={5} defaultValue={studio.proof} />
              </label>
              {studio.mode === "review" && (
                <label>
                  <input type="checkbox" name="permission" value="yes" defaultChecked={studio.permission} /> Я сверил цитату с
                  оригиналом и могу использовать её в публикации
                </label>
              )}
              {studio.seo && (
                <p>
                  Запрос «{studio.seo.query}» · /{studio.seo.slug}
                </p>
              )}
              {studio.seo && (
                <label>
                  Описание для поиска
                  <textarea name="description" defaultValue={studio.seo.description} />
                </label>
              )}
            </>
          )}
          <input type="hidden" name="count" value={rows.length} />
          <label>
            <span>Рабочее название</span>
            <input name="title" defaultValue={item.title} />
          </label>
          <label>
            <span>
              {studio?.mode === "article"
                ? "Заголовок статьи"
                : item.kind === "post"
                  ? "Первая строка поста"
                  : reel
                    ? "Крючок"
                    : "Заголовок обложки"}
            </span>
            <input name="hook" defaultValue={d.hook} />
          </label>
          <label>
            <span>
              {studio?.mode === "article"
                ? "Статья (подзаголовки начинайте с ##)"
                : item.kind === "post"
                  ? "Текст поста"
                  : "Подпись"}
            </span>
            <textarea name="caption" rows={item.kind === "post" ? 9 : 5} defaultValue={d.caption} />
          </label>
          <div className="cf-two">
            <label>
              <span>Призыв</span>
              <input name="cta" defaultValue={d.cta} />
            </label>
            <label>
              <span>Хэштеги через пробел</span>
              <input name="hashtags" defaultValue={d.hashtags.join(" ")} />
            </label>
          </div>
          {reel ? (
            <label>
              <span>Музыка</span>
              <input name="music" defaultValue={d.music ?? ""} placeholder="Настроение или название трека" />
            </label>
          ) : (
            <fieldset className="cf-chips">
              <legend>Оформление слайдов</legend>
              {TEMPLATES.map((t) => (
                <label key={t.v}>
                  <input type="radio" name="template" value={t.v} defaultChecked={d.template === t.v} />
                  {t.label}
                </label>
              ))}
            </fieldset>
          )}

          <h2 id="frames">{reel ? "Кадры" : "Слайды"}</h2>
          {d.cover === "full" && (
            <p className="cf-hint">
              На обложке оставьте одну фразу. Логотип и рубрика уже в макете. Подробности перенесите в подпись или следующий кадр.
            </p>
          )}
          {media && (
            <p className="cf-hint">
              Сейчас показаны загруженные файлы. Если поменяете кадры или оформление, потребуется загрузить новую версию.
            </p>
          )}
          <ol className="cf-rows">
            {rows.map((r, i) => (
              <li key={i}>
                <div className="cf-row-fields">
                  {reel ? (
                    <>
                      <label>
                        <span>Надпись в кадре</span>
                        <input name={`scene_overlay_${i}`} defaultValue={d.scenes[i].overlay} maxLength={60} />
                      </label>
                      <label>
                        <span>Голос за кадром</span>
                        <textarea name={`scene_voice_${i}`} rows={2} defaultValue={d.scenes[i].voice} />
                      </label>
                      <label className="cf-sec">
                        <span>Секунд</span>
                        <input name={`scene_seconds_${i}`} type="number" min={2} max={8} defaultValue={d.scenes[i].seconds} />
                      </label>
                    </>
                  ) : (
                    <>
                      <label>
                        <span>Заголовок</span>
                        <input name={`slide_title_${i}`} defaultValue={d.slides[i].title} maxLength={60} />
                      </label>
                      <label>
                        <span>{i === 0 && d.cover === "full" ? "Заметка к обложке (на фото не появится)" : "Текст"}</span>
                        <textarea name={`slide_text_${i}`} rows={2} defaultValue={d.slides[i].text} />
                      </label>
                    </>
                  )}
                </div>
                <fieldset className="cf-photos">
                  <legend>Фото</legend>
                  {thumbs.map((src, k) => (
                    <label key={k}>
                      <input
                        type="radio"
                        name={`${reel ? "scene" : "slide"}_image_${i}`}
                        value={k}
                        defaultChecked={r.image === k}
                      />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={`Фото ${k + 1}`} width={48} height={48} loading="lazy" />
                    </label>
                  ))}
                </fieldset>
                {rows.length > 1 && item.kind !== "post" && (
                  <button
                    className="cf-del"
                    name="op"
                    value={`del:${i}`}
                    aria-label={`Удалить ${reel ? "кадр" : "слайд"} ${i + 1}`}
                  >
                    Удалить
                  </button>
                )}
              </li>
            ))}
          </ol>
          <div className="cf-form-actions">
            <SubmitButton className="cf-primary" pending="Сохраняем…">
              Сохранить и обновить превью
            </SubmitButton>
            {item.kind !== "post" && rows.length < 8 && (
              <button className="cf-ghost" name="op" value="add">
                Добавить {reel ? "кадр" : "слайд"}
              </button>
            )}
          </div>
        </form>

        <aside className="cf-out" id="release">
          <section>
            <h2>{approved ? "Материал для выпуска" : "Предпросмотр"}</h2>
            <p className="cf-hint">Перед выпуском проверьте текст и адрес ссылки.</p>
            <textarea readOnly value={final} rows={12} aria-label="Готовый текст публикации" />
            <CopyButton text={final} className="cf-ghost" />
            {!studio || (approved && current(item, p)) ? (
              <a className="cf-ghost" href={`/admin/content/${item.id}/export`}>
                Скачать материалы ZIP
              </a>
            ) : (
              <p>Архив откроется после проверки и утверждения актуальной версии.</p>
            )}
            {reel && !media && studio?.mode !== "story" && (
              <p className="cf-hint">Видео скачивается кнопкой под превью: браузер записывает ролик за время его длительности.</p>
            )}
          </section>

          {studio ? (
            <section>
              <h2>Ручной выпуск</h2>
              <p>Проверьте версии и исходники. После самостоятельного размещения укажите ссылку. Сайт ничего не отправит.</p>
              {item.status !== "published" && (
                <form action={requestRevision.bind(null, id, v)}>
                  <label>
                    Что исправить
                    <textarea name="note" required rows={3} />
                  </label>
                  <button className="cf-ghost">Вернуть агенту</button>
                </form>
              )}
            </section>
          ) : (
            <>
              {" "}
              <section>
                <h2>Публикация</h2>
                {!approved && <p className="cf-hint">Кнопки включатся после утверждения.</p>}
                {CHANNELS.map((c) =>
                  c.ready() && !approved ? (
                    <p key={c.v} className="cf-off">
                      {c.label}: подключён, ждёт утверждения.
                    </p>
                  ) : c.ready() ? (
                    <form key={c.v} action={publishContent.bind(null, item.id, c.v)}>
                      <SubmitButton className="cf-primary" pending="Отправляем…">
                        {item.publishedTo.includes(c.label) ? `Отправить ещё раз: ${c.label}` : `Опубликовать: ${c.label}`}
                      </SubmitButton>
                    </form>
                  ) : (
                    <p key={c.v} className="cf-off">
                      {c.label} не подключён. Нужны {c.env} в .env на сервере.
                    </p>
                  ),
                )}
                <p className="cf-off">Instagram: только вручную, из архива. Автопубликация туда из России недоступна.</p>
                {item.publishedTo.length > 0 && <p className="cf-hint">Уже отправлено: {item.publishedTo.join(", ")}.</p>}
              </section>
              <section>
                <h2>Другой вариант</h2>
                <form action={regenerateContent.bind(null, item.id)} className="cf-regen">
                  <textarea
                    name="note"
                    rows={2}
                    placeholder="Что изменить: короче, про подарок, без цены…"
                    aria-label="Пожелание к новому варианту"
                  />
                  <SubmitButton className="cf-ghost" pending="Пишем заново, 10–20 секунд…">
                    Написать заново
                  </SubmitButton>
                </form>
              </section>
            </>
          )}
          <section>
            <form action={deleteContent.bind(null, item.id)}>
              <button className="cf-danger">Удалить материал</button>
            </form>
          </section>
        </aside>
      </div>
    </div>
  );
  return (
    <StudioShell items={db.select().from(schema.contentItems).all()} view={stage(item) === "agent" ? "waiting" : stage(item)}>
      {editor}
    </StudioShell>
  );
}
