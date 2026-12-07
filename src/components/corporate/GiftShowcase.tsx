"use client";
import { useState } from "react";
import Link from "next/link";
import photos from "./photos.json";
import { CollectionFrame } from "../store/CollectionFrame";
import { BindingFeature } from "../guide/BindingFeature";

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
          <p className="gift-label">Бизнес-подарки · Артворк №381</p>
          <h1>
            Блокноты
            <br />
            <span>с логотипом</span>
          </h1>
          <p>
            Напечатаем обложку в цветах компании. Внутрь добавим обращение к партнёру, план проекта для команды или программу
            конференции.
          </p>
          <div className="gift-links">
            <Link className="gift-action" href="/corporate#brief">
              Рассчитать тираж <span aria-hidden>↗</span>
            </Link>
            <Link href="#portfolio">
              Все работы <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
        <CollectionFrame index={i} count={projects.length} change={set} caption={caption}>
          <img src={photo.src} alt={caption} fetchPriority="high" width={photo.width} height={photo.height} />
        </CollectionFrame>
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
      <BindingFeature corporate />
    </div>
  );
}

export function GiftBrief({ email, initial }: { email: string; initial?: string }) {
  const [text, setText] = useState("");
  const [copied, copy] = useState(false);
  const [occasion, choose] = useState(initial && occasions.some((o) => o[1] === initial) ? initial : "Партнёрам");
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
