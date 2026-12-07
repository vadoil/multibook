import { RetailHero } from "@/components/store/RetailHero";
import "./design-preview/concepts.css";
import "./design-preview/identity.css";
import "./design-preview/storefront.css";
import { DesignConcept } from "@/components/design/DesignConcept";
import { HomeStorefront } from "@/components/store/HomeStorefront";
import { JsonLd } from "@/components/JsonLd";
import { listProducts } from "@/lib/catalog";
import { organizationJsonLd } from "@/lib/seo";

export const metadata = {title:"Ежедневники и блокноты на дисках Multibook",description:"Выберите ежедневник на сайте или на Ozon. Соберите блокнот со сменными страницами для себя или закажите бизнес-подарки с логотипом."};
export const dynamic = "force-dynamic";

export default function Home() {
  const all = listProducts();
  const notebooks = all.filter((p) => p.type === "Блокноты" && p.images.length > 0);
  // «Готовая коллекция»: товары с галочкой «на главной» в админке; если их нет — первые блокноты по сортировке.
  const marked = all.filter((p) => p.featured && p.images.length > 0).slice(0, 4);
  const featured = marked.length ? marked : notebooks.slice(0, 4);

  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <RetailHero book={all.find(p=>p.tildaUid==="937894370012")} />
      <DesignConcept concept="journal" products={featured} embedded hero={<></>} shop={<HomeStorefront products={all} />} categories={null} />
    </>
  );
}
