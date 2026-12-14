import originals from "../../.agents/skills/multibook-content-factory/references/hooks-63.json";
import additions from "../../.agents/skills/multibook-content-factory/references/artlist-hooks.json";
import scenarios from "../../.agents/skills/multibook-content-factory/references/artlist-reels.json";

export type Reel = (typeof scenarios)[number];
export const OPENING_LABELS = ["A", "B", "C"] as const;
export type Opening = 0 | 1 | 2;
export type ReelFilter = "new" | "all" | "retail" | "business";

// Compose a catalogue, never append to a file or the database on page load.
// Existing numbers win, so re-importing the selection cannot duplicate 64–78.
export function mergeHookGroups(base: string[][], extra: string[][]) {
  const seen = new Set<string>();
  return [...base, ...extra].filter(([id]) => !seen.has(id) && Boolean(seen.add(id)));
}
export const hookGroups = mergeHookGroups(originals, additions);
export const reels = scenarios.filter((r) => r.brand === "Мультибук");
export const groupOf = (r: Reel) => String(63 + Number(r.id.slice(2)));
export function findReel(id?: string) {
  return reels.find((r) => r.id === id);
}
export function openingIndex(value?: string): Opening {
  return value === "B" ? 1 : value === "C" ? 2 : 0;
}
const normalize = (s: string) => s.toLocaleLowerCase("ru").replaceAll("ё", "е").trim();
export function matchesReel(r: Reel, filter: ReelFilter, query: string) {
  if (filter === "retail" && r.track !== "Витрина") return false;
  if (filter === "business" && r.track !== "Тираж") return false;
  const text = normalize([r.id, groupOf(r), r.title, r.topic, r.method, r.middle, r.end, r.check,
    ...r.starts.flatMap((s) => [s.line, s.frame]), ...r.presets.map((p) => p.name)].join(" "));
  return normalize(query).split(/\s+/).every((word) => text.includes(word));
}
export function matchesHook(row: string[], query: string) {
  const text = normalize(row.join(" "));
  return normalize(query).split(/\s+/).every((word) => text.includes(word));
}

export type ReelSource = { title: string; slug: string; stock: number | null; images: string[] };
export function reelAssignment(r: Reel, selected: Opening, source?: ReelSource) {
  const start = r.starts[selected];
  const order = [selected, ...([0, 1, 2] as const).filter((i) => i !== selected)];
  const openings = order.map((i) => r.starts[i].line);
  const destination = r.track === "Тираж" ? "/corporate#brief" : source ? "/product/" + source.slug : "Карточка выбранной модели";
  const model = source
    ? `Модель: ${source.title}. Источник фактов: /product/${source.slug}. Фото: ${source.images[0]}. Наличие: ${source.stock === null ? "не подтверждено каталогом, уточнить до съёмки" : source.stock > 0 ? `${source.stock} шт. по каталогу, перепроверить перед выпуском` : "нет в наличии"}.`
    : "Модель выбирает редактор в форме. До съёмки сверить её карточку, фото, состав и доступность; наличие пока не подтверждено.";
  const proof = [
    `Artlist · ${r.id} · группа № ${groupOf(r)}. Выбрано начало ${OPENING_LABELS[selected]}.`,
    "Формат выпуска № 11: живая реплика, ответ собеседника, действие с блокнотом и развязка. Постановочная сценка, не отзыв или заказ клиента.",
    `0–2 с · Первый кадр: ${start.frame}. Реплика: «${start.line}». Длинную реплику продолжить в следующем плане.`,
    `2–10 с · Действие: ${r.middle}`,
    `10–16 с · Развязка: ${r.end} Для естественных пауз допустимо до 25 с.`,
    `Что снять: ${r.check}`,
    model,
    r.track === "Тираж"
      ? "Тираж: образец и фирменные страницы сверить с /corporate. Не обещать цену или срок; расчёт индивидуальный. Не смешивать разные образцы."
      : "Витрина: один настоящий блокнот одной модели во всех планах. Совместимость и состав сверить с карточкой. Реквизит не выдавать за комплект.",
    "Исходник движения: /media/disc-binding-original.mp4 — справка по механике, не доказательство комплектации. Остальные планы нужно снять. Не генерировать товар, не менять рисунок, цвет и диски. Свои тексты и рисунки, без личных данных. Проверить права на кадры и звук, русский титр, просмотр без звука.",
    `Приём: ${r.method}. Пресеты — только ориентир для обычного монтажа; платные сервисы не запускать.`,
    ...r.presets.map((p) => `${p.name}${p.category ? " (раздел)" : ""}: ${p.url}`),
    `Призыв в подпись: ${r.cta} Переход: ${destination}. Выпуск вручную владельцем.`,
  ].join("\n");
  const brief = `${r.id} · № ${groupOf(r)} · ${r.title}\n${r.track}. ${r.topic}. story, вертикаль 9:16.\nВыбрано ${OPENING_LABELS[selected]}: «${start.line}». Первый кадр: ${start.frame}.\nПриём: ${r.method}.\nСохранить живой диалог выпуска № 11, общий поворот и развязку. Три начала и план переданы отдельно в openings и proof. Призыв в подпись: ${r.cta}`;
  const copy = [brief, "", "openings (выбранный первым):", ...openings.map((line, i) => `${i + 1}. ${line}`), "", "proof:", proof].join("\n");
  return { hook: start.line, cta: r.cta, openings, proof, brief, copy };
}
export type ReelSeed = ReturnType<typeof reelAssignment>;
