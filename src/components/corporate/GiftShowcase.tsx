"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import photos from "./photos.json";
import "./gifts.css";

const projects = [
  [1, "Обложка с виниловой пластинкой"],
  [14, "Золотая отделка на чёрной обложке"],
  [17, "Программа конференции и страницы для заметок"],
  [3, "Настольный и карманный форматы"],
] as const;
const occasions = [
  [12, "Партнёрам", "Подарочная обложка, тиснение и личное обращение на первой странице."],
  [0, "Команде", "Фирменные разделители, полезные контакты и место для рабочих записей."],
  [17, "На конференцию", "Программа и спикеры в начале. После встречи эти листы легко заменить."],
] as const;

export function GiftShowcase() {
  const [i, set] = useState(0);
  const [id, caption] = projects[i];
  const photo = photos.find((p) => p.id === id)!;
  return (
    <div className="gift-home">
      <section className="gift-stage" aria-label="Корпоративные подарки">
        <div className="gift-copy">
          <p className="gift-label">Бизнес-подарки　 /　 Артворк #381</p>
          <h1>
            Блокноты
            <br />с вашим <em>логотипом</em>
          </h1>
          <p>
            Подарок для команды и партнёров. Напечатаем вашу обложку и страницы. Когда бумага закончится, достаточно заменить
            листы.
          </p>
          <div className="gift-links">
            <Link className="gift-action" href="/corporate#brief">
              Запросить расчёт тиража <span aria-hidden>↗</span>
            </Link>
            <Link href="/corporate">
              Все работы <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
        <div className="gift-photo">
          <img src={photo.src} alt={caption} fetchPriority="high" width={photo.width} height={photo.height} />
          <div className="gift-controls">
            <div aria-live="polite">
              <small>
                Проект 0{i + 1} / 0{projects.length}
              </small>
              <strong>{caption}</strong>
            </div>
            <button type="button" aria-label="Предыдущая работа" onClick={() => set((i + projects.length - 1) % projects.length)}>
              ←
            </button>
            <button type="button" aria-label="Следующая работа" onClick={() => set((i + 1) % projects.length)}>
              →
            </button>
          </div>
        </div>
      </section>
      <section className="gift-ideas" aria-labelledby="gift-heading">
        <div className="gift-row">
          <h2 id="gift-heading">Кому дарим?</h2>
          <Link href="/constructor">Собрать один блокнот →</Link>
        </div>
        <div className="gift-options">
          {occasions.map(([n, title, desc]) => (
            <Link key={n} href={"/corporate?occasion=" + encodeURIComponent(title) + "#brief"}>
              <img loading="lazy" src={photos.find((p) => p.id === n)!.src} alt={photos.find((p) => p.id === n)!.title} />
              <h3>
                {title} <span aria-hidden>↗</span>
              </h3>
              <p>{desc}</p>
            </Link>
          ))}
        </div>
      </section>
      <section className="gift-demo">
        <video
          controls
          playsInline
          preload="metadata"
          aria-label="Как снять и вернуть лист на диски"
          src="/media/disc-binding-original.mp4"
        />
        <div>
          <p className="gift-label">Как это устроено</p>
          <h2>Конференция прошла. Что останется?</h2>
          <p>
            Снимите с дисков программу выступлений. Оставьте записи со встреч, добавьте чистые страницы. На обложке по-прежнему
            ваш логотип.
          </p>
          <Link className="gift-action" href="/corporate?occasion=На%20конференцию#brief">
            Обсудить свой тираж ↗
          </Link>
        </div>
      </section>
    </div>
  );
}

export function GiftBrief({ email }: { email: string }) {
  const [text, setText] = useState("");
  const [copied, copy] = useState(false);
  const [occasion, choose] = useState("Партнёрам");
  useEffect(() => {
    const q = new URLSearchParams(location.search).get("occasion");
    if (q && occasions.some((o) => o[1] === q)) choose(q);
  }, []);
  return (
    <section id="brief" className="gift-brief">
      <div>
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
