import Link from "next/link";
import { RetailHero } from "@/components/store/RetailHero";
import { BindingFeature } from "@/components/guide/BindingFeature";
import { HomeStorefront } from "@/components/store/HomeStorefront";
import { JsonLd } from "@/components/JsonLd";
import { listProducts } from "@/lib/catalog";
import { formatPrice } from "@/lib/money";
import { SITE } from "@/lib/site";
import { organizationJsonLd } from "@/lib/seo";

export const metadata = {
  title: "Ежедневники и блокноты на дисках Multibook",
  description:
    "Выберите ежедневник на сайте или на Ozon. Соберите блокнот со сменными страницами для себя или закажите бизнес-подарки с логотипом.",
};
export const dynamic = "force-dynamic";

const collection = [
  [
    "937894370012",
    "city-meeting",
    "Важная птица",
    "Ежедневники",
    "на дисках",
    "Листы можно снимать и переставлять. Выберите готовый ежедневник или соберите свой из обложки, дисков и сменных блоков.",
  ],
  [
    "556041946942",
    "premium-executive",
    "Золотое время",
    "Неделя",
    "на развороте",
    "Добавьте чистый лист к расписанию. Слева останутся встречи, справа запишите, о чём договорились.",
  ],
  [
    "760853733322",
    "premium-coaching",
    "Ботаника",
    "Место для",
    "новых идей",
    "Если из одной заметки вырос целый проект, добавьте несколько листов прямо за ней.",
  ],
  [
    "763698818122",
    "premium-city-night",
    "Красные кони",
    "Завтра",
    "с чистого листа",
    "Уберите заполненные страницы в архив. Оставьте под рукой планы на завтра.",
  ],
  [
    "725111859732",
    "premium-academy",
    "Весна",
    "Блокнот",
    "в подарок",
    "Напишите пожелание на первой странице. Когда бумага закончится, этот лист можно сохранить в новом блоке.",
  ],
] as const;

export default function Home() {
  const all = listProducts();
  const slides = collection.flatMap(([uid, scene, name, title, accent, copy]) => {
    const book = all.find((p) => p.tildaUid === uid);
    return book
      ? [
          {
            scene,
            name,
            title,
            accent,
            copy,
            href: "/product/" + book.slug,
            price: book.price > 0 ? formatPrice(book.price) : "",
          },
        ]
      : [];
  });
  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <div className="page-shell edition retail-home">
        {slides.length > 0 && <RetailHero slides={slides} ozon={SITE.ozonNotebooks} />}
        <HomeStorefront products={all} />
        <BindingFeature />
        <section className="edition-build">
          <img loading="lazy" src="/hero/lifestyle-writing-1600.webp" alt="Открытый блокнот Multibook на рабочем столе" />
          <div>
            <p className="gift-label">Конструктор Multibook</p>
            <h2>Соберите свой блокнот</h2>
            <p>
              Выберите обложку, цвет дисков и страницы. В одном блокноте можно совместить планер, листы в клетку и чистую бумагу
              для эскизов.
            </p>
            <Link className="gift-action" href="/constructor">
              Открыть конструктор <span aria-hidden>→</span>
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
