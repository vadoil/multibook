import { SITE } from "@/lib/site";
import Link from "next/link";

import { formatPrice } from "@/lib/money";
import type { Product } from "@/db/schema";
import "../corporate/gifts.css";
import "./retail-hero.css";

export function RetailHero({ book }: { book?: Product }) {
  return (
    <div className="gift-home retail-home">
      <section className="gift-stage city-stage" aria-label="Коллекция Multibook">
        <div className="gift-copy">
          <p className="gift-label">Multibook　 /　 Деловая коллекция</p>
          <h1>
            Ежедневники
            <br />
            для <em>больших дел</em>
          </h1>
          <p>
            Перенесите заметки со встречи прямо к плану проекта. В Multibook листы легко снять с дисков и поставить в нужное
            место.
          </p>
          <div className="gift-links">
            <Link className="gift-action" href="/catalog">
              Выбрать на сайте <span aria-hidden>→</span>
            </Link>
            <a className="ozon-shop" href={SITE.ozonNotebooks} target="_blank" rel="noopener noreferrer">
              Купить на Ozon <span aria-hidden>↗</span>
            </a>
          </div>
        </div>
        <Link className="city-scene" href={book ? "/product/" + book.slug : "/catalog"}>
          <img className="city-view" src="/hero/city-meeting.webp" fetchPriority="high" alt="" width={1536} height={1024} />
          <div className="city-object">
            <img
              src="/hero/paper-lifestyle-gallery-product.webp"
              alt="Чёрный ежедневник с золотой птицей на обложке"
              width={938}
              height={1132}
              fetchPriority="high"
            />
          </div>
          <span className="city-caption">«Важная птица»{book && book.price > 0 ? " · " + formatPrice(book.price) : ""}　↗</span>
        </Link>
      </section>
    </div>
  );
}
