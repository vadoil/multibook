"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useRef, useState, type ReactNode } from "react";
import "./card-surface.css";

/** A visual photo browser. The catalogue order, destination and purchase flow stay on the server. */
export function ProductCardSurface({ href, images, title, cover, initialIndex = 0, children }: {
  href: string; images: string[]; title: string; cover: boolean; initialIndex?: number; children: ReactNode;
}) {
  const initial = images[initialIndex] ? initialIndex : 0;
  const [shown, show] = useState(initial);
  const [requested, request] = useState(initial);
  const [keyboard, setKeyboard] = useState(false);
  const requestedRef = useRef(initial);
  const media = useRef<HTMLDivElement>(null);
  const id = useId();
  const select = (index: number) => {
    if (requestedRef.current === index) return;
    requestedRef.current = index;
    request(index);
  };
  const reset = () => { requestedRef.current = initial; request(initial); show(initial); setKeyboard(false); };
  return (
    <Link href={href} className="shop-product-card group flex flex-col gap-3 rounded-[var(--radius-card)] p-2 transition hover:bg-card"
      aria-describedby={images.length > 1 ? id : undefined}
      onPointerMove={event => {
        if (event.pointerType !== "mouse" || images.length < 2 || !window.matchMedia("(any-hover: hover) and (any-pointer: fine)").matches) return;
        const box = media.current?.getBoundingClientRect();
        if (!box || event.clientY < box.top || event.clientY > box.bottom || box.width <= 0) return;
        const ratio = Math.max(0, Math.min(.999999, (event.clientX - box.left) / box.width));
        setKeyboard(false); select(Math.floor(ratio * images.length));
      }}
      onPointerLeave={reset} onBlur={reset}
      onKeyDown={event => {
        if (images.length < 2 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        let next: number;
        if (event.key === "ArrowRight") next = (requestedRef.current + 1) % images.length;
        else if (event.key === "ArrowLeft") next = (requestedRef.current - 1 + images.length) % images.length;
        else if (event.key === "Home" || event.key === "Escape") next = initial;
        else if (event.key === "End") next = images.length - 1;
        else return;
        event.preventDefault(); setKeyboard(true); select(next);
      }}>
      <div ref={media} className={`card-photo-browser ${cover ? "card-photo-cover" : ""}`} data-photo-index={shown} data-photo-count={images.length}>
        {images.length > 0 ? [...new Set([shown, requested])].map(index => <Image
          key={images[index]} src={images[index]} alt={index === shown ? title : ""} fill
          sizes="(min-width:1024px) 25vw, 50vw" className={index === shown ? "card-photo-visible" : "card-photo-pending"}
          onLoad={() => { if (requestedRef.current === index) show(index); }}
          onError={() => { if (requestedRef.current === index) {requestedRef.current = shown; request(shown);} }}
        />) : <span className="card-photo-empty">Фото скоро</span>}
        {images.length > 1 && <div className="card-photo-indicator" aria-hidden="true"><div className="card-photo-progress">{images.map((_,index) => <i key={index} data-current={shown === index || undefined} />)}</div><span>{shown + 1} / {images.length}</span></div>}
      </div>
      {children}
      {images.length > 1 && <><span id={id} className="sr-only">Несколько фотографий. Стрелки вправо и влево листают фото, Enter открывает товар.</span><span className="sr-only" aria-live="polite">{keyboard ? `Фото ${shown + 1} из ${images.length}` : ""}</span></>}
    </Link>
  );
}
