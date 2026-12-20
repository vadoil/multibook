import type { Metadata } from "next";
import { BoxMediaLanding } from "@/components/box-media/BoxMediaLanding";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Реклама на коробках с визитками для B2B",
  description: "Ваше рекламное сообщение на коробках, в которых компании получают готовые визитки. Размещение для рекламодателей и бесплатные коробки для типографий.",
  alternates: { canonical: "/box-media" },
  openGraph: { images: [{ url: "/box-media/box-3.webp", width: 960, height: 1280, alt: "Реальный образец рекламной коробки для визиток" }] },
};

export default function BoxMediaPage() {
  return <BoxMediaLanding email={SITE.emailCorporate} phone={SITE.phone} phoneHref={SITE.phoneHref} />;
}
