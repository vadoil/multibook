"use client";
import { useId, useState } from "react";
import Link from "next/link";
import photos from "./photos.json";
import { StoreNavIcon } from "../store/StoreNavIcon";

const projects = [
  [1, "Обложка с виниловой пластинкой"],
  [0, "Обложка и страницы в стиле компании"],
  [3, "Два формата для одного бренда"],
  [17, "Программа события и фирменные страницы"],
] as const;
const occasions = [
  [12, "Партнёрам"],
  [0, "Команде"],
  [17, "На конференцию"],
] as const;

export function CorporateHero() {
  const [index, setIndex] = useState(0);
  const [photoId, caption] = projects[index];
  const photo = photos.find(p => p.id === photoId)!;
  const id = useId();
  const move = (delta: number) => setIndex(value => (value + delta + projects.length) % projects.length);
  return (
    <section className="corporate-hero" aria-labelledby="corporate-title">
      <div className="corporate-hero-copy">
        <p className="corporate-maker"><StoreNavIcon kind="gift" />Своя типография Артворк №381</p>
        <h1 id="corporate-title">Блокноты<br />с вашим брендом</h1>
        <p>Для команды, партнёров и событий. Фирменная обложка, свои страницы и упаковка — напечатаем и соберём ваш тираж.</p>
        <div className="corporate-hero-actions">
          <Link className="gift-action" href="#brief">Рассчитать тираж</Link>
          <Link className="corporate-text-link" href="#portfolio">Смотреть работы <span aria-hidden="true">↓</span></Link>
        </div>
        <p className="corporate-maker-note">От идеи на бумаге до готового подарка.</p>
      </div>
      <div className="corporate-hero-gallery" role="region" aria-label="Примеры корпоративных блокнотов" aria-roledescription="карусель" onKeyDown={event => {
        if(event.key === "ArrowLeft" || event.key === "ArrowRight") {event.preventDefault();move(event.key === "ArrowRight" ? 1 : -1);}
      }}>
        <figure id={id}>
          <a href={photo.src} target="_blank" rel="noopener noreferrer" aria-label={`Открыть фотографию: ${caption}`}>
            <img src={photo.src} alt={caption} width={photo.width} height={photo.height} fetchPriority="high" />
          </a>
          <figcaption>
            <span aria-live="polite" aria-atomic="true">{caption}</span>
            <div className="corporate-hero-arrows">
              <button type="button" aria-label="Предыдущая работа" aria-controls={id} onClick={() => move(-1)}>←</button>
              <button type="button" aria-label="Следующая работа" aria-controls={id} onClick={() => move(1)}>→</button>
            </div>
          </figcaption>
        </figure>
        <div className="corporate-hero-thumbs" aria-label="Выбрать работу">
          {projects.map(([n, title], i) => <button key={n} type="button" aria-pressed={i===index} aria-controls={id} aria-label={`Показать: ${title}`} onClick={() => setIndex(i)}>
            <img src={photos.find(p => p.id===n)!.preview} alt="" width={100} height={68} />
          </button>)}
        </div>
      </div>
    </section>
  );
}

export function GiftBrief({ email, initial }: { email: string; initial?: string }) {
  const [text, setText] = useState("");
  const [copied, copy] = useState(false);
  const [occasion, choose] = useState(initial && occasions.some((o) => o[1] === initial) ? initial : "Партнёрам");
  return (
    <section id="brief" className="gift-brief">
      <div className="corporate-brief-copy">
        <img src="/corporate/18-preview.webp" alt="Синий фирменный блокнот Multibook в подарочной упаковке" width={600} height={400} loading="lazy" />
        <p className="gift-label">Обсудить заказ</p>
        <h2>Рассчитаем ваш тираж</h2>
        <p>Расскажите, кому готовите подарок и к какой дате. Если есть логотип или пример обложки, приложите файл к письму.</p>
        <a href={"mailto:" + email}>{email}</a>
      </div>
      <form
        onChange={() => {
          setText("");
          copy(false);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          setText(
            [
              "Здравствуйте! Прошу рассчитать тираж блокнотов.",
              "Для кого — " + occasion,
              "Количество — " + (d.get("qty") || "пока обсуждаем"),
              "Когда нужны — " + (d.get("date") || "срок уточняется"),
              String(d.get("note") || ""),
            ].join("\n"),
          );
        }}
      >
        <label>
          Кому дарим
          <select value={occasion} onChange={(e) => choose(e.target.value)}>
            {[...occasions.map((o) => o[1]), "Другой повод"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Сколько штук
          <input name="qty" type="number" min="1" placeholder="Примерный тираж" />
        </label>
        <label>
          К какой дате
          <input name="date" placeholder="Месяц или дата" maxLength={80} />
        </label>
        <label>
          Что хочется сделать
          <textarea name="note" maxLength={450} placeholder="Например, обложку с логотипом и программу встречи внутри" />
        </label>
        <button className="gift-action">Подготовить письмо →</button>
        {text ? (
          <div aria-live="polite">
            <p>Письмо готово. Отправьте его из своей почты.</p>
            <textarea aria-label="Текст письма" readOnly value={text} rows={5} />
            <a
              className="gift-action"
              href={
                "mailto:" +
                email +
                "?subject=" +
                encodeURIComponent("Расчёт тиража Multibook") +
                "&body=" +
                encodeURIComponent(text)
              }
            >
              Открыть почту ↗
            </a>{" "}
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(text);
                  copy(true);
                } catch {
                  document.querySelector<HTMLTextAreaElement>("#brief textarea[readonly]")?.select();
                }
              }}
            >
              {copied ? "Скопировано" : "Скопировать"}
            </button>
          </div>
        ) : (
          <small>Вы сможете проверить текст перед отправкой.</small>
        )}
      </form>
    </section>
  );
}
