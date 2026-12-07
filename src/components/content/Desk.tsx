import { stage as step } from "./StudioShell";
import { SheetPreview } from "./SheetPreview";
import Link from "next/link";
import type { ContentItem } from "@/db/schema";
import { mediaFor } from "@/lib/studio-media";
import { modes } from "@/lib/studio";
import { composeFinal, KIND_LABELS, STATUS_LABELS } from "@/lib/content";

export type Filters = {
  view?: string;
  format?: string;
  line?: string;
  q?: string;
  ids?: string;
  idea?: string;
  kind?: string;
  angle?: string;
};
const research = [
  [
    "Atoma",
    "https://atoma.be/en/",
    "Блокноты на дисках и сменные блоки",
    "Можно долго выбирать обложку и всё равно не понять, зачем нужны диски. Покажем крупно, как переставить исписанный лист.",
    "Куда деть заметку со встречи, если она оказалась в середине списка покупок?",
    "how",
  ],
  [
    "Happy Planner",
    "https://thehappyplanner.com/",
    "Планеры, наклейки и аксессуары",
    "У одного человека неделя умещается на развороте, другому нужен отдельный лист на каждый день. Покажем оба варианта на одном столе.",
    "Как уместить в одной неделе пять встреч и ремонт кухни?",
    "planning",
  ],
  [
    "Falafel Books",
    "https://falafelbooks.com/corporate-gifts/",
    "Фирменные тиражи и примеры заказов",
    "Покажем подарок открытым. Пусть на первой странице будет то, за чем сотрудник обычно идёт в общий чат.",
    "Кому написать за пропуском в первый рабочий день?",
    "business",
  ],
  [
    "MONOMOUNT",
    "https://monomount.com/catalog/korporativnye-podarki/ezhednevniki_i_bloknoty_s_logotipom/",
    "Ежедневники с логотипом",
    "Снимем один подарок дважды. В день конференции внутри программа. Через неделю на её месте список людей, которым пора позвонить.",
    "Что осталось от конференции через неделю?",
    "business",
  ],
];
const ideas = [
  [
    "Сценка дома",
    "Ты тоже хранишь размеры кухни рядом с рецептом сырников?",
    "Дайте героям повод искать запись. Переставьте замеры к плану ремонта и вернитесь к шутке в последней реплике.",
    "how",
  ],
  [
    "Подарок от команды",
    "Как подарить коллеге рабочий чат?",
    "Пусть каждый напишет на отдельном листе фразу, которую в отделе узнают без подписи. Соберите страницы на диски.",
    "business",
  ],
  [
    "Рабочий стол",
    "На листе три правки от клиента. Зачем переписывать их в план проекта?",
    "Снимите лист одним движением. Покажите, куда он переехал.",
    "how",
  ],
  [
    "Подарок партнёру",
    "Что написать на первой странице вместо «Желаем успехов»?",
    "Вспомните один общий проект. Покажите короткую записку от руки и место для следующей встречи.",
    "business",
  ],
  [
    "Вопрос про товар",
    "Все эти страницы точно поместятся?",
    "Покажите счётчик в конструкторе. Добавьте ещё один блок и объясните, какие листы оставить про запас.",
    "kit",
  ],
  [
    "Угадайте по детали",
    "Почему у блокнота на обложке пластинка?",
    "Начните с дорожек крупным планом. Покажите обложку целиком и предложите придумать такую деталь для своей компании.",
    "business",
  ],
  [
    "Разговор в типографии",
    "Почему лист держится, если у него прорези?",
    "Менеджер показывает движение рукой, ИИ увеличивает край листа. Если цитируете покупателя, приложите отзыв и проверьте разрешение.",
    "how",
  ],
];
function takeIdea(text: string, angle: string) {
  return (
    <Link className="cf-ghost" href={"/admin/content?" + new URLSearchParams({ idea: text, angle }) + "#new"}>
      Взять тему →
    </Link>
  );
}
export function Desk({
  items,
  sp,
}: {
  items: { item: ContentItem; product: string | null; slug: string | null }[];
  sp: Filters;
}) {
  const view = sp.view || "now";
  const label = (c: ContentItem) => (c.data.studio ? modes[c.data.studio.mode] : KIND_LABELS[c.kind]);
  const area = (c: ContentItem) => (c.angle === "business" ? "Бизнес-подарки" : "Витрина");
  const stages = [
    ["agent", "Ждут подготовки"],
    ["draft", "Черновики"],
    ["film", "Нужен монтаж"],
    ["review", "На проверке"],
    ["approved", "К выпуску"],
    ["published", "Опубликовано"],
  ];
  const rows = items.filter(
    ({ item: c, product }) =>
      (!sp.ids || sp.ids.split(",").includes(String(c.id))) &&
      (!sp.format || sp.format === (c.data.studio?.mode ?? c.kind)) &&
      (!sp.line || sp.line === (c.angle === "business" ? "business" : "shop")) &&
      [c.id, c.title, c.data.hook, c.data.studio?.brief, product]
        .join(" ")
        .toLowerCase()
        .includes((sp.q ?? "").trim().toLowerCase()) &&
      (view !== "waiting" || c.data.studio?.pending) &&
      (!["film", "review", "approved", "published"].includes(view) || step(c) === view),
  );
  function card(c: ContentItem) {
    const slug = items.find((row) => row.item.id === c.id)?.slug;
    const full = view === "preview" || (["review", "approved"].includes(view) || (view === "now" && step(c) === "review" && !!mediaFor(c)));
    const m = mediaFor(c),
      href = "/admin/content/" + c.id,
      poster = href + "/frame/0?w=360&v=" + c.updatedAt.getTime();
    return (
      <article className="mb-card" key={c.id}>
        {full && m?.video ? (
          <video controls playsInline preload="none" poster={poster} src={href + "/media?v=" + c.updatedAt.getTime()} />
        ) : full ? (
          <SheetPreview base={href} title={c.title} count={Math.max(1, c.data.slides.length)} v={c.updatedAt.getTime()} />
        ) : (
          <Link href={href} aria-label={"Открыть " + c.title}>
            <img src={poster} loading="lazy" alt="" />
          </Link>
        )}
        <Link className="mb-caption" href={href}>
          <small>
            №{c.id} · {label(c)}
            {m?.video ? " · MP4" : ""}
          </small>
          <strong>{c.title}</strong>
          <span>
            {area(c)} · {stages.find(([key]) => key === step(c))?.[1]}
          </span>
          {c.data.studio?.planned && (
            <small>
              {c.data.studio.planned} {c.data.studio.channel}
            </small>
          )}
        </Link>
        {full && (
          <details>
            <summary>Прочитать текст</summary>
            <p>{composeFinal(c, slug ? { slug } : null)}</p>
          </details>
        )}
      </article>
    );
  }
  const shown = view === "now" ? ["review", "film", "approved", "agent", "draft"] : stages.map(([id]) => id);
  return (
    <section className="mb-production" id="production">
      {view === "stats" ? (
        <>
          <p>Сколько материалов каждого формата есть в редакции. Выпуск учитывается после ручной отметки.</p>
          <div className="studio-table">
            <table>
              <thead>
                <tr>
                  <th>Формат</th>
                  <th>Всего</th>
                  <th>На проверке</th>
                  <th>К выпуску</th>
                  <th>Опубликовано</th>
                </tr>
              </thead>
              <tbody>
                {Array.from(new Set(items.map(({ item }) => label(item)))).map((name) => {
                  const group = items.filter(({ item }) => label(item) === name);
                  return (
                    <tr key={name}>
                      <th>{name}</th>
                      <td>{group.length}</td>
                      {["review", "approved", "published"].map((k) => (
                        <td key={k}>{group.filter(({ item }) => step(item) === k).length}</td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : view === "formats" ? (
        <div className="mb-notes">
          {Object.entries(modes).map(([key, name]) => (
            <article key={key}>
              <h3>{name}</h3>
              <p>
                {
                  (
                    {
                      story:
                        "Два героя попадают в знакомую переделку. Покажите, как выручает блокнот, и оставьте самую смешную реплику на конец. Пример — ролик про трёх Саш.",
                      post: "Одна ситуация, одно настоящее фото и короткий рассказ с ответом на вопрос с обложки.",
                      carousel: "На первом слайде задайте вопрос. Дальше покажите действия по порядку и закончите результатом.",
                      review:
                        "Приложите ссылку и разрешение. Менеджер отвечает покупателю, а ИИ сверяет детали по карточке товара.",
                      article:
                        "Раз в неделю подробно ответьте на вопрос покупателя. Сверьте факты и добавьте ссылки на подходящие модели.",
                      quick: "Быстрый анонс из фотографий товара с подписями.",
                    } as Record<string, string>
                  )[key]
                }
              </p>
              <Link className="cf-ghost" href={"?kind=" + key + "#new"}>
                Создать →
              </Link>
              <Link href={"?view=preview&format=" + key + "#studio-top"}>
                Смотреть материалы ({items.filter(({ item }) => (item.data.studio?.mode ?? item.kind) === key).length})
              </Link>
            </article>
          ))}
        </div>
      ) : view === "competitors" ? (
        <>
          <h2>Как показывают блокноты</h2>
          <p>
            Смотрим, что предлагают другие марки, и придумываем свои сюжеты. Первые две марки выпускают блокноты на дисках, ещё
            две работают с корпоративными заказами.
          </p>
          <div className="mb-notes">
            {research.map(([name, url, what, why, topic, angle]) => (
              <article key={name}>
                <a href={url} target="_blank" rel="noreferrer">
                  {name} ↗
                </a>
                <h3>{what}</h3>
                <p>{why}</p>
                <b>{topic}</b>
                {takeIdea(topic + " " + why, angle)}
              </article>
            ))}
          </div>
        </>
      ) : view === "ideas" ? (
        <div className="mb-notes">
          {ideas.map(([line, q, example, angle]) => (
            <article key={q}>
              <small>{line}</small>
              <h3>{q}</h3>
              <p>{example}</p>
              {takeIdea(q + " " + example, angle)}
            </article>
          ))}
        </div>
      ) : view === "rules" ? (
        <div className="mb-notes">
          {[
            [
              "О чём рассказываем",
              "Одна страница из рабочего дня. У дизайнера на ней правки, у руководителя договорённости, у новичка имена коллег. Покажите, что человек сделает с этим листом завтра.",
            ],
            [
              "Как начинаем",
              "Начните с вопроса, который можно задать коллеге за столом. Например, «Ты каждый понедельник всё это переписываешь?» Дайте ответ в кадре.",
            ],
            [
              "Что видно на обложке",
              "Фото занимает весь кадр. Сверху логотип и небольшая подпись. Внизу одна фраза, например «А за пропуском к кому?». Ответ оставьте для следующего кадра или текста поста.",
            ],
            [
              "Как снимаем",
              "Откройте сцену живой репликой. Как в ролике про трёх Саш, дайте героям поговорить, покажите переплёт в деле и вернитесь к шутке. Два голоса, тихая музыка. Для ролика берём вертикаль 9×16, для ленты 4×5. Тёмная зелень, бумага, один жёлтый акцент. Прямой шрифт.",
            ],
            [
              "Кто говорит",
              "Менеджер объясняет на примере. Когда нужно сверить размер или вместимость, подключается ИИ и показывает деталь крупно. Отзыв берём только с источником и разрешением.",
            ],
            [
              "Куда ведём",
              "Для себя — к конкретной модели. Для компании — к расчёту тиража. В конце попросите назвать повод, количество и дату. Не обещайте сроки без подтверждения типографии.",
            ],
            [
              "Что проверяем",
              "Сверьте фото, модель, ссылку и права на показ чужого логотипа. Посмотрите ролик со звуком и без. После утверждения скачайте архив и разместите вручную.",
            ],
          ].map(([t, p]) => (
            <article key={t}>
              <h3>{t}</h3>
              <p>{p}</p>
            </article>
          ))}
        </div>
      ) : (
        <>
          <form className="mb-filters" action="/admin/content#production">
            <input type="hidden" name="view" value={view} />
            {sp.ids && <input type="hidden" name="ids" value={sp.ids} />}
            <input name="q" aria-label="Поиск" placeholder="Название, товар или номер" defaultValue={sp.q} />
            <select aria-label="Направление" name="line" defaultValue={sp.line}>
              <option value="">Все направления</option>
              <option value="shop">Витрина</option>
              <option value="business">Бизнес-подарки</option>
            </select>
            <select aria-label="Формат" name="format" defaultValue={sp.format}>
              <option value="">Все форматы</option>
              {Object.entries(modes).map(([k, t]) => (
                <option key={k} value={k}>
                  {t}
                </option>
              ))}
            </select>
            <button className="cf-primary">Показать</button>
            <Link href={"?view=" + view + "#production"}>Сбросить</Link>
          </form>
          {view === "plan" ? (
            <>
              <h2>План и первые фразы</h2>
              <p>Дату и площадку можно указать в карточке. Публикуете вы.</p>
              {[...rows]
                .sort((a, b) => (a.item.data.studio?.planned || "я").localeCompare(b.item.data.studio?.planned || "я"))
                .map(({ item: c }) => (
                  <Link className="mb-plan" key={c.id} href={"/admin/content/" + c.id}>
                    <span>
                      {c.data.studio?.planned || "Без даты"}
                      <br />
                      {c.data.studio?.channel}
                    </span>
                    <b>
                      {label(c)} · {c.title}
                    </b>
                    <span>{c.data.hook || c.data.studio?.brief}</span>
                    <small>{STATUS_LABELS[c.status]} →</small>
                  </Link>
                ))}
            </>
          ) : view === "board" ? (
            <div className="mb-lanes">
              {stages.map(([k, t]) => {
                const cards = rows.filter(({ item }) => step(item) === k);
                return (
                  <section key={k}>
                    <h3>
                      {t} · {cards.length}
                    </h3>
                    {cards.map(({ item }) => card(item))}
                  </section>
                );
              })}
            </div>
          ) : view === "preview" ? (
            <div className="mb-grid">{rows.map(({ item }) => card(item))}</div>
          ) : (
            shown.map((k) => {
              const cards = rows.filter(({ item }) => step(item) === k);
              return cards.length ? (
                <section key={k}>
                  <h2>
                    {stages.find(([id]) => id === k)?.[1]} · {cards.length}
                  </h2>
                  <div className="mb-grid">{cards.map(({ item }) => card(item))}</div>
                </section>
              ) : null;
            })
          )}
          {(!rows.length || (view === "now" && rows.every(({ item }) => item.status === "published"))) && (
            <p>Здесь пока нет материалов.</p>
          )}
        </>
      )}
    </section>
  );
}
