"use client";
import { useState } from "react";
import Link from "next/link";
import { CollectionFrame } from "./CollectionFrame";
import { RetailScene } from "./RetailScene";
import { StoreNavIcon } from "./StoreNavIcon";
import "./retail-hero.css";

type Slide = { scene: string; name: string; title: string; accent: string; copy: string; href: string; price: string };

export function RetailHero({ slides, ozon }: { slides: Slide[]; ozon: string }) {
  const [i, set] = useState(0);
  const slide = slides[i] ?? slides[0];
  return (
    <section className="city-stage" aria-label="Коллекция Multibook" aria-roledescription="Карусель">
      <div className="retail-sheet">
        <div className="retail-maker">
          <StoreNavIcon kind="binding" />
          Печатаем и собираем в своей типографии
        </div>
        <div className="city-stories">
          {slides.map((s, n) => (
            <div key={s.scene} aria-hidden={i !== n}>
              {i === n ? (
                <h1><span>{s.title}</span><span>{s.accent}</span></h1>
              ) : (
                <div className="edition-title"><span>{s.title}</span><span>{s.accent}</span></div>
              )}
              <p>{s.copy}</p>
            </div>
          ))}
        </div>
        <div className="retail-actions">
          <Link className="gift-action" href="/catalog">Готовые модели <span aria-hidden>→</span></Link>
          <Link className="store-tab" href="/constructor"><StoreNavIcon kind="constructor" />Конструктор</Link>
        </div>
        <a className="ozon-shop" href={ozon} target="_blank" rel="noopener noreferrer">
          Купить на Ozon <span aria-hidden>↗</span>
        </a>
      </div>
      <CollectionFrame
        index={i}
        count={slides.length}
        change={set}
        href={slide.href}
        caption={"«" + slide.name + "»" + (slide.price ? " · " + slide.price : "")}
      >
        <Link className="city-scene" href={slide.href} aria-label={"Открыть «" + slide.name + "»"}>
          <RetailScene key={slide.scene} scene={slide.scene} />
        </Link>
      </CollectionFrame>
    </section>
  );
}
