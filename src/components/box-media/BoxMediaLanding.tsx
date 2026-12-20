"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import "./box-media.css";

type Audience = "advertiser" | "printer";
const photos = [
  { src: "/box-media/box-3.webp", title: "Выдвижная коробка", alt: "Коробка для визиток с рекламным футляром и красной выдвижной частью" },
  { src: "/box-media/box-1.webp", title: "Наружный футляр", alt: "Наружный рекламный футляр коробки с изображением, текстом и QR-кодом" },
  { src: "/box-media/box-2.webp", title: "Две части отдельно", alt: "Внешний футляр и внутренняя часть рекламной коробки для визиток" },
  { src: "/box-media/box-4.webp", title: "Сообщение внутри", alt: "Разобранная коробка: печать на красной внутренней части и на футляре" },
];
function BoxIcon({ kind = "box" }: { kind?: "box" | "print" | "business" | "qr" | "check" | "arrow" }) {
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === "box" && <><path d="m4 10 12-6 12 6v14l-12 5-12-5V10Zm0 0 12 6 12-6M16 16v13M10 7l12 6" /></>}
    {kind === "print" && <><path d="M9 10V3h14v7M9 24H4V12h24v12h-5M9 19h14v10H9zM8 15h1" /></>}
    {kind === "business" && <><rect x="4" y="10" width="24" height="18" rx="2" /><path d="M11 10V5h10v5M4 17h24M14 17v4h4v-4" /></>}
    {kind === "qr" && <><path d="M3 3h10v10H3zM19 3h10v10H19zM3 19h10v10H3zM19 19h4v4h6v6H19v-5M29 19v-1M8 8h.1M24 8h.1M8 24h.1" /></>}
    {kind === "check" && <path d="m7 16 6 6L26 9" />}
    {kind === "arrow" && <path d="M4 16h24M19 7l9 9-9 9" />}
  </svg>;
}

export function BoxMediaLanding({ email, phone, phoneHref }: { email: string; phone: string; phoneHref: string }) {
  const [photo, setPhoto] = useState(0);
  const [audience, setAudience] = useState<Audience>("advertiser");
  const [letter, setLetter] = useState("");
  const [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const photoId = useId();
  const subject = audience === "advertiser" ? "Реклама на коробках с визитками" : "Бесплатные коробки для типографии";
  const selectAudience = (value: Audience) => { setAudience(value); setLetter(""); setCopied(false); };
  const request = (value: Audience) => {
    selectAudience(value);
    document.getElementById("box-request")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    document.getElementById("box-request-title")?.focus({ preventScroll: true });
  };
  return <div className="box-media">
    <header className="box-header box-shell"><Link href="/box-media" className="box-brand"><BoxIcon /><span>Реклама<br />на коробках</span></Link><nav aria-label="Меню проекта"><a href="#box-how">Как работает</a><a href="#box-printers">Типографиям</a><button type="button" className="box-button" onClick={() => request("advertiser")}>Обсудить размещение</button></nav></header>
    <div className="box-shell">
      <section className="box-hero" aria-labelledby="box-title">
        <div className="box-hero-copy"><p className="box-kicker"><span />Печатный рекламный канал для B2B</p><h1 id="box-title">Ваша реклама.<br />Вместе<br /><span>с визитками.</span></h1><p className="box-lead">Компании забирают готовые визитки из типографии. Вместе с ними — коробку с вашим предложением.</p><div className="box-hero-actions"><button className="box-button" type="button" onClick={() => request("advertiser")}>Разместить рекламу <BoxIcon kind="arrow" /></button><a className="box-text-link" href="#box-how">Посмотреть, как это работает ↓</a></div><p className="box-small">Типография получает коробки бесплатно.<br />Рекламодатель размещает на них своё сообщение.</p></div>
        <div className="box-hero-gallery" role="region" aria-label="Реальная рекламная коробка" aria-roledescription="карусель" onKeyDown={e => {if(e.key === "ArrowLeft" || e.key === "ArrowRight"){e.preventDefault();setPhoto(n => (n + (e.key === "ArrowRight" ? 1 : -1) + photos.length) % photos.length);}}}>
          <button type="button" className="box-main-photo" aria-label={`Увеличить: ${photos[photo].title}`} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}><img id={photoId} key={photos[photo].src} src={photos[photo].src} width={960} height={1280} alt={photos[photo].alt} fetchPriority="high" /><span>Реальный образец носителя <span aria-hidden="true">↗</span></span></button>
          <div className="box-photo-caption"><span aria-live="polite">{photos[photo].title}</span><div className="box-photo-thumbs">{photos.map((item, i) => <button key={item.src} type="button" aria-label={`Показать: ${item.title}`} aria-pressed={i === photo} aria-controls={photoId} onClick={() => setPhoto(i)}><img src={item.src} width={48} height={48} alt="" /></button>)}</div></div>
        </div>
      </section>

      <section id="box-how" className="box-section box-how" aria-labelledby="box-how-title"><div className="box-section-heading"><p className="box-kicker"><BoxIcon kind="arrow" />Путь вашей рекламы</p><h2 id="box-how-title">Из типографии —<br />прямо в компанию.</h2><p>Носитель становится упаковкой готового заказа. Для его распространения не нужна отдельная раздача листовок.</p></div><ol className="box-steps">
        <li><BoxIcon kind="qr" /><div><span className="box-step-number">01</span><h3>Готовим ваше сообщение</h3><p>Согласуем предложение, макет, QR-код или ссылку, географию и партию.</p></div></li>
        <li><BoxIcon kind="print" /><div><span className="box-step-number">02</span><h3>Передаём коробки типографиям</h3><p>Печатаем рекламную упаковку. Типографии получают коробки бесплатно.</p></div></li>
        <li><BoxIcon kind="business" /><div><span className="box-step-number">03</span><h3>Компании забирают визитки</h3><p>Типография складывает готовые визитки в коробку с вашим рекламным оформлением.</p></div></li>
      </ol></section>

      <section className="box-section box-message" aria-labelledby="box-message-title"><figure><img src="/box-media/box-4.webp" width={960} height={1280} loading="lazy" alt="Наружный футляр и красная внутренняя часть коробки с напечатанной рекламой" /><figcaption>Снаружи и внутри — место для вашего сообщения. На фото показан образец оформления.</figcaption></figure><div><p className="box-kicker"><BoxIcon />Формат, который можно рассмотреть</p><h2 id="box-message-title">Один носитель.<br />Несколько точек контакта.</h2><dl><div><dt><BoxIcon />Наружный футляр</dt><dd>Бренд, изображение и короткое предложение, которое видно на закрытой коробке.</dd></div><div><dt><BoxIcon kind="print" />Внутренняя часть</dt><dd>Подробности и призыв к действию — на поверхностях, которые открываются вместе с коробкой.</dd></div><div><dt><BoxIcon kind="qr" />QR-код или ссылка</dt><dd>Переход на страницу вашей кампании. Отдельная ссылка помогает учитывать отклик в вашей аналитике.</dd></div></dl></div></section>

      <section id="box-printers" className="box-printers" aria-labelledby="box-printers-title"><div><p className="box-kicker"><BoxIcon kind="print" />Типографиям-партнёрам</p><h2 id="box-printers-title">Коробки — бесплатно.<br />Визитки — вашим клиентам.</h2><p>Выдавайте готовые визитки в коробках с уже напечатанной рекламой. Саму упаковку покупать не нужно.</p><ul><li><BoxIcon kind="check" />Согласуем потребность и партию</li><li><BoxIcon kind="check" />Обсудим передачу коробок в вашем городе</li><li><BoxIcon kind="check" />Вы упаковываете в них заказы на визитки</li></ul><button type="button" className="box-button box-button-light" onClick={() => request("printer")}>Получить бесплатные коробки <BoxIcon kind="arrow" /></button></div><img src="/box-media/box-2.webp" width={960} height={1280} loading="lazy" alt="Две части коробки для упаковки готовых визиток" /></section>

      <section className="box-section box-faq" aria-labelledby="box-faq-title"><div><p className="box-kicker"><BoxIcon kind="business" />До старта кампании</p><h2 id="box-faq-title">Что обсудим<br />перед запуском</h2></div><div><details><summary>Сколько стоит размещение?<span aria-hidden="true">+</span></summary><p>Стоимость рассчитаем под задачу после согласования партии, оформления и географии. Оставьте вводные в заявке.</p></details><details><summary>Можно выбрать города?<span aria-hidden="true">+</span></summary><p>Укажите интересующие города. Возможность размещения и объём согласуем в предложении.</p></details><details><summary>Как учитывать отклик?<span aria-hidden="true">+</span></summary><p>Используйте отдельный QR-код или ссылку для этой кампании. Переходы можно учитывать в аналитике вашего сайта.</p></details></div></section>

      <section id="box-request" className="box-section box-request" aria-labelledby="box-request-title"><div><p className="box-kicker"><BoxIcon kind={audience === "printer" ? "print" : "business"} />{audience === "printer" ? "Для типографий" : "Для рекламодателей"}</p><h2 id="box-request-title" tabIndex={-1}>{audience === "printer" ? "Обсудим партию коробок" : "Обсудим вашу кампанию"}</h2><p>{audience === "printer" ? "Расскажите о типографии, городе и потребности в упаковке. Согласуем условия передачи коробок." : "Расскажите, что хотите рекламировать и в каких городах. Обсудим оформление, партию и сроки."}</p><a className="box-contact-link" href={`mailto:${email}`}>{email}</a><a className="box-contact-link" href={phoneHref}>{phone}</a><img className="box-request-photo" src="/box-media/box-1.webp" width={960} height={1280} loading="lazy" alt="Образец рекламного оформления коробки" /></div>
        <form onChange={() => {setLetter("");setCopied(false);}} onSubmit={event => {event.preventDefault();const d = new FormData(event.currentTarget);setLetter(["Здравствуйте!",subject,"Компания — " + d.get("company"),"Контакт — " + d.get("contact"),"Город / география — " + (d.get("city") || "обсуждаем"),"Объём / потребность — " + (d.get("volume") || "обсуждаем"),String(d.get("note") || "")].join("\n"));}}>
          <div className="box-audience" role="group" aria-label="Кто обращается"><button type="button" aria-pressed={audience === "advertiser"} onClick={() => selectAudience("advertiser")}>Рекламодатель</button><button type="button" aria-pressed={audience === "printer"} onClick={() => selectAudience("printer")}>Типография</button></div>
          <label>{audience === "printer" ? "Название типографии" : "Ваша компания"}<input name="company" required maxLength={120} autoComplete="organization" /></label><label>Почта или телефон для связи<input name="contact" required maxLength={120} autoComplete="email" /></label><div className="box-field-row"><label>Город или география<input name="city" maxLength={120} placeholder="Где хотите начать" /></label><label>{audience === "printer" ? "Сколько коробок нужно" : "Планируемый объём"}<input name="volume" maxLength={80} placeholder="Можно обсудить" /></label></div><label>{audience === "printer" ? "Расскажите о потребности" : "Что хотите рекламировать"}<textarea name="note" rows={3} maxLength={800} /></label><button type="submit" className="box-button">Подготовить заявку <BoxIcon kind="arrow" /></button><p className="box-form-note">Вы сможете проверить текст перед отправкой. <Link href="/privacy">Обработка данных</Link>.</p>
          {letter && <div className="box-letter" aria-live="polite"><p>Письмо готово. Отправьте его из своей почты.</p><textarea aria-label="Текст заявки" value={letter} readOnly rows={7} /><a className="box-button" href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(letter)}`}>Открыть почту ↗</a><button type="button" className="box-copy" onClick={async () => {try{await navigator.clipboard.writeText(letter);setCopied(true);}catch{document.querySelector<HTMLTextAreaElement>('.box-letter textarea')?.select();}}}>{copied ? "Скопировано" : "Скопировать текст"}</button></div>}
        </form>
      </section>
    </div>
    <footer className="box-footer box-shell"><div><BoxIcon /><p>Реклама на коробках с визитками<br /><span>Проект типографии Артворк №381</span></p></div><nav aria-label="Ссылки проекта"><Link href="/">Мультибук</Link><Link href="/corporate">Корпоративные блокноты</Link><Link href="/privacy">Конфиденциальность</Link></nav></footer>
    <nav className="box-mobile-actions" aria-label="Быстрые действия"><button type="button" onClick={() => request("advertiser")}>Разместить рекламу</button><a href="#box-printers">Типографиям</a></nav>
    <dialog ref={dialog} className="box-lightbox" aria-label="Фотография рекламной коробки"><button type="button" className="box-lightbox-close" onClick={() => dialog.current?.close()} aria-label="Закрыть фотографию коробки">Закрыть ×</button><img src={photos[photo].src} width={960} height={1280} alt={photos[photo].alt} /></dialog>
  </div>;
}
