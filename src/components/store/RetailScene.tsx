/** Existing editorial photographs. Each cover is the catalogue item for the slide's UID.
 * Sources and masks: docs/design/wallpapers and docs/design/paper-hero. */
const scenes: Record<string, [string, string]> = {
  "city-meeting": ["paper-lifestyle-gallery", "Ежедневник «Важная птица» с золотым тиснением на мраморной подставке"],
  "premium-executive": ["gold-workshop", "Ежедневник «Золотое время» с ручкой на рабочем столе"],
  "premium-coaching": ["botanika-herbarium", "Ежедневник «Ботаника» с зелёными дисками и клапаном"],
  "premium-city-night": ["koni-walnut", "Ежедневник «Красные кони» на столе у лампы"],
  "premium-academy": ["vesna-linen", "Светлая обложка ежедневника «Весна» с рисунком птицы"],
};

export function RetailScene({ scene }: { scene: string }) {
  const [file, alt] = scenes[scene] ?? scenes["city-meeting"];
  const stand = file === "paper-lifestyle-gallery";
  return (
    <div className={stand ? "retail-shot retail-stand" : "retail-shot"}>
      <img
        src={`/hero/${file}-1600.webp`}
        srcSet={`/hero/${file}-1600.webp 1600w, /hero/${file}-${stand ? 2048 : 2560}.webp ${stand ? 2048 : 2560}w`}
        sizes="(max-width: 700px) 170vw, (max-width: 1280px) 100vw, 1200px"
        width={1600} height={900} fetchPriority="high" alt={stand ? "" : alt}
      />
      {stand && <img className="retail-cover" src="/hero/paper-lifestyle-gallery-product.webp" width={936} height={1128} fetchPriority="high" alt={alt} />}
    </div>
  );
}
