import Link from "next/link";

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinejoin="round" transform={diagonal ? "rotate(-45)" : undefined}>
    <path d="M2 12h19m-7-7 7 7-7 7" />
  </svg>;
}

export function BoxPoster({ phone, phoneHref, onRequest, onPhoto }: {
  phone: string;
  phoneHref: string;
  onRequest: () => void;
  onPhoto: () => void;
}) {
  return (
    <div className="poster-cover">
      <header>
        <div className="poster-mast">
          <div className="box-shell">
            <span>Типография Артворк №381</span>
            <Link href="/box-media">Вариант 01 <Arrow diagonal /></Link>
          </div>
        </div>
        <div className="poster-nav box-shell">
          <nav aria-label="Меню проекта">
            <a href="#box-how">Как это работает</a>
            <a href="#box-printers">Типографиям</a>
          </nav>
          <Link className="poster-logo" href="/box-media/2" aria-label="Вместе с визитками">
            <svg viewBox="0 0 42 36" fill="currentColor" aria-hidden="true">
              <path d="M0 8 19 0l17 7-19 8zM0 11l16 7v17L0 28zM19 18l17-7v4l-12 5v8l12-5v5l-17 7z" />
              <path d="M27 21.5 42 15v5l-15 6z" />
            </svg>
            Вместе
          </Link>
          <nav aria-label="Контакты">
            <a href={phoneHref}>{phone}</a>
            <a href="#box-request">Связаться <Arrow diagonal /></a>
          </nav>
        </div>
      </header>
      <section className="poster-stage box-shell" aria-labelledby="box-title">
        <div className="poster-print">
          <h1 id="box-title">
            <svg viewBox="0 0 1200 190" aria-hidden="true" fill="currentColor">
              <text x="-17" y="185" textLength="1204" lengthAdjust="spacingAndGlyphs">РЕКЛАМА</text>
            </svg>
            <span className="sr-only">Реклама </span>
            <span className="poster-subject">на коробках <br />для визиток</span>
          </h1>
          <button type="button" className="poster-object" aria-label="Увеличить фотографию коробки" onClick={onPhoto}>
            <img src="/box-media/studio/box-3.webp" alt="Рекламная коробка с выдвинутым красным лотком" width="1086" height="1448" fetchPriority="high" />
          </button>
          <p>Вашу рекламу увидят компании, которые заказывают визитки в типографиях.</p>
          <div className="poster-actions">
            <button type="button" className="box-button" onClick={onRequest}>Разместить рекламу <Arrow diagonal /></button>
            <a href="#box-printers">Коробки для типографий <span aria-hidden="true">↓</span></a>
          </div>
        </div>
      </section>
    </div>
  );
}

const parts = [
  { id: "sleeve", name: "Футляр", src: "/box-media/studio/box-2.webp", action: "Рассмотреть футляр в 3D" },
  { id: "tray", name: "Лоток", src: "/box-media/studio/box-2.webp", action: "Выдвинуть лоток" },
  { id: "card", name: "Визитка", src: "/box-media/flyer-1430x850.png", action: "Визитка — примерить свой макет" },
] as const;

export function BoxParts({ onInspect }: { onInspect: (part: typeof parts[number]["id"]) => void }) {
  return (
    <nav className="poster-parts" aria-label="Рассмотреть коробку по частям">
      {parts.map(part => (
        <button key={part.id} type="button" onClick={() => onInspect(part.id)} aria-label={part.action}>
          <span className={`poster-part poster-part-${part.id}`}><img src={part.src} alt="" /></span>
          <span>{part.name}<Arrow /></span>
        </button>
      ))}
    </nav>
  );
}
