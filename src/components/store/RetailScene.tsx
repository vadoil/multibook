const scenes: Record<string, { background: string; product: string; pose: string; alt: string }> = {
  "city-meeting": { background: "meeting-v1", product: "/hero/usage/bird-open-original.jpg", pose: "open", alt: "Раскрытый ежедневник «Важная птица» с настоящими страницами и дисками" },
  "premium-executive": { background: "morning-v1", product: "/hero/paper-lifestyle-desk-product.webp", pose: "lying", alt: "Ежедневник «Золотое время» с ручкой на рабочем столе" },
  "premium-coaching": { background: "workshop-v1", product: "/hero/paper-premium-coaching-product.webp", pose: "flat", alt: "Ежедневник «Ботаника» для рабочих заметок" },
  "premium-city-night": { background: "meeting-v1", product: "/hero/paper-premium-city-night-product.webp", pose: "flat", alt: "Ежедневник «Красные кони» на столе для встречи" },
  "premium-academy": { background: "workshop-v1", product: "/hero/paper-premium-academy-product.webp", pose: "flat", alt: "Ежедневник «Весна» в пространстве для обучения" },
};

/** Generated surroundings and authentic catalogue RGB remain separate, inspectable layers. */
export function RetailScene({ scene }: { scene: string }) {
  const item = scenes[scene] ?? scenes["city-meeting"];
  return <>
    <img className="usage-environment" src={`/hero/usage/${item.background}.webp`} width={1536} height={1024} fetchPriority="high" alt="" />
    <div className={`usage-product usage-product-${item.pose}`}>
      <img src={item.product} alt={item.alt} fetchPriority="high" width={item.pose === "open" ? 1500 : 1100} height={item.pose === "open" ? 2000 : 1100} />
    </div>
  </>;
}
