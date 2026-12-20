"use client";
import { useState } from "react";
import Link from "next/link";
import { CollectionFrame } from "./CollectionFrame";
import { RetailScene } from "./RetailScene";
import "./retail-hero.css";

type Slide = { scene: string; name: string; title: string; accent: string; copy: string; href: string; price: string };
export function RetailHero({ slides, ozon }: { slides: Slide[]; ozon: string }) {
  const [i, set] = useState(0);
  const slide = slides[i] ?? slides[0];
  return (
    <section className="gift-stage city-stage" aria-label="Коллекция Multibook" aria-roledescription="Карусель">
      <div className="gift-copy">
        <p className="gift-label">Multibook · Коллекция на дисках</p>
        <div className="city-stories">
          {slides.map((s, n) => (
            <div key={s.scene} aria-hidden={i !== n}>
              {i === n ? (
                <h1>
                  <span>{s.title}</span><span>{s.accent}</span>
                </h1>
              ) : (
                <div className="edition-title">
                  <span>{s.title}</span><span>{s.accent}</span>
                </div>
              )}
              <p>{s.copy}</p>
            </div>
          ))}
        </div>
        <div className="gift-links">
          <Link className="gift-action" href="/catalog">
            Выбрать на сайте <span aria-hidden>→</span>
          </Link>
          <a className="ozon-shop" href={ozon} target="_blank" rel="noopener noreferrer">
            Купить на Ozon <span aria-hidden>↗</span>
          </a>
        </div>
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
