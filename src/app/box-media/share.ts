import type { Metadata } from "next";

const title = "Реклама на коробках для визиток";
const description = "Компании получают визитки в коробке с вашей рекламой. Поверните 3D-модель и примерьте свой макет.";
const image = {
  url: "/box-media/preview-poster-v2.jpg",
  type: "image/jpeg",
  width: 1200,
  height: 630,
  alt: "Вместе. Реклама на коробках для визиток. Раскрытая коробка с красным лотком.",
};

export function boxShare(url: string): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      type: "website",
      locale: "ru_RU",
      siteName: "Вместе с визитками",
      title,
      description,
      url,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
