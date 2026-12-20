import type { Metadata } from "next";
import Link from "next/link";
import { CorporateHero, GiftBrief } from "@/components/corporate/GiftShowcase";
import { CorporateGallery } from "@/components/corporate/CorporateGallery";
import photos from "@/components/corporate/photos.json";
import { CategoryTabIcon } from "@/components/store/StoreTab";
import { ServiceIcon } from "@/components/store/ServiceIcon";
import { SITE } from "@/lib/site";
import "./corporate.css";

export const metadata: Metadata = {
  title: "Корпоративным клиентам · Блокноты с вашим брендом",
  description: "Корпоративные блокноты Multibook: реальные работы, варианты обложек, фирменные страницы и подарочная упаковка. Печать и сборка в своей типографии.",
  alternates: { canonical: "/corporate" },
};

const featured = [1, 0, 3, 14, 17, 18];
const options = [
  { id: 20, title: "Обложка", copy: "Логотип, фирменный цвет или свой сюжет. Подберём материал и способ нанесения.", type: "Обложки" },
  { id: 2, title: "Страницы", copy: "Планер, программа встречи, рабочие бланки и разделители. Наполнение под вашу задачу.", type: "Блоки" },
  { id: 14, title: "Подарочная подача", copy: "Упаковка и сборка комплекта. Обсудим, каким его получит ваша команда или партнёры.", type: "Аксессуары" },
];

export default async function CorporatePage({ searchParams }: { searchParams: Promise<{ occasion?: string }> }) {
  const { occasion } = await searchParams;
  const portfolio = featured.map(id => photos.find(photo => photo.id === id)!);
  const details = photos.filter(photo => !featured.includes(photo.id));
  return (
    <div className="corporate-page page-shell edition">
      <nav className="breadcrumbs" aria-label="Хлебные крошки"><ol><li><Link href="/">Главная</Link></li><li aria-current="page">Корпоративным клиентам</li></ol></nav>
      <CorporateHero />

      <section id="portfolio" className="corporate-section" aria-labelledby="corporate-works-title">
        <header className="corporate-section-heading"><div><h2 id="corporate-works-title">У каждого бренда<br />свой блокнот</h2><p>Наши работы: от фирменных страниц до необычных обложек. Нажмите на фото, чтобы рассмотреть детали.</p></div><a className="corporate-text-link" href="#brief">Обсудить похожий <span aria-hidden="true">↗</span></a></header>
        <CorporateGallery photos={portfolio} label="Наши корпоративные работы" variant="portfolio" />
      </section>

      <section className="corporate-section corporate-possibilities" aria-labelledby="corporate-options-title">
        <header className="corporate-section-heading"><div><h2 id="corporate-options-title">Фирменный — до последнего листа</h2><p>Можно оформить обложку, напечатать свои страницы и собрать подарочный комплект.</p></div></header>
        <div className="corporate-options">
          {options.map(item => <article key={item.id}>
            <img src={photos.find(photo => photo.id === item.id)!.src} alt={photos.find(photo => photo.id === item.id)!.title} width={600} height={400} loading="lazy" />
            <h3><CategoryTabIcon type={item.type} />{item.title}</h3><p>{item.copy}</p>
          </article>)}
        </div>
      </section>

      <section id="details" className="corporate-section" aria-labelledby="corporate-details-title">
        <header className="corporate-section-heading"><div><h2 id="corporate-details-title">Ещё идеи для вашего тиража</h2><p>Материалы, форматы, линовка и отделка — листайте настоящие работы типографии.</p></div></header>
        <CorporateGallery photos={details} label="Варианты оформления Multibook" variant="details" />
      </section>

      <GiftBrief key={occasion} initial={occasion} email={SITE.emailCorporate} />
      <section id="corporate-contact" className="corporate-contact" aria-labelledby="corporate-contact-title">
        <div><h2 id="corporate-contact-title">Обсудим вашу идею</h2><p>Пришлите примерный тираж, сроки и пожелания. Если макета пока нет, начнём с задачи и подберём оформление.</p></div>
        <div className="corporate-contact-card"><a href={`mailto:${SITE.emailCorporate}`} className="corporate-email"><ServiceIcon kind="corporate" />{SITE.emailCorporate}</a><a href={SITE.phoneHref} className="corporate-phone">{SITE.phone}</a><p>{SITE.hours}</p><p>Для организаций — счёт и безналичная оплата.</p></div>
      </section>
    </div>
  );
}
