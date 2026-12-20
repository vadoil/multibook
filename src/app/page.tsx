import Link from "next/link";
import { RetailHero } from "@/components/store/RetailHero";
import { BindingFeature } from "@/components/guide/BindingFeature";
import { HomeStorefront } from "@/components/store/HomeStorefront";
import { JsonLd } from "@/components/JsonLd";
import { listProducts } from "@/lib/catalog";
import { formatPrice } from "@/lib/money";
import { SITE } from "@/lib/site";
import { organizationJsonLd } from "@/lib/seo";
import { CorporateHero } from "@/components/corporate/GiftShowcase";
import { CoverStudio } from "@/components/corporate/CoverStudio";
import { HomeAudience } from "@/components/store/HomeAudience";

export const metadata = {
  title: "Корпоративные блокноты с вашим дизайном · Multibook",
  description:
    "Блокноты с вашим дизайном для команды, партнёров и мероприятий. Своя типография, фирменные страницы и примерка обложки. Готовые ежедневники — для себя.",
};
export const dynamic = "force-dynamic";

const collection = [
  [
    "937894370012",
    "city-meeting",
    "Важная птица",
    "Ежедневники",
    "для больших дел",
    "Записали идею на встрече? Снимите лист с дисков и перенесите его к плану проекта. Переписывать заметки не придётся.",
  ],
  [
    "556041946942",
    "premium-executive",
    "Золотое время",
    "Неделя",
    "на развороте",
    "Добавьте к расписанию чистый лист. Слева останутся встречи, справа можно записать, о чём договорились.",
  ],
  [
    "760853733322",
    "premium-coaching",
    "Ботаника",
    "Место для",
    "новых идей",
    "Начните с одной страницы. Если из заметки вырастет целый проект, добавьте ещё несколько листов прямо за ней.",
  ],
  [
    "763698818122",
    "premium-city-night",
    "Красные кони",
    "Завтра",
    "с чистого листа",
    "Вечером уберите заполненные страницы в архив. На утро оставьте под рукой только то, к чему хотите вернуться.",
  ],
  [
    "725111859732",
    "premium-academy",
    "Весна",
    "Блокнот",
    "в подарок",
    "Напишите пару слов на первой странице. Когда бумага закончится, этот лист можно оставить под обложкой.",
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
        <HomeAudience corporate={<CorporateHero />} retail={slides.length > 0 ? <RetailHero slides={slides} ozon={SITE.ozonNotebooks} /> : <CorporateHero />} />
        <CoverStudio />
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
