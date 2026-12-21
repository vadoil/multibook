import type { Metadata } from "next";
import { BoxMediaLanding } from "@/components/box-media/BoxMediaLanding";
import { SITE } from "@/lib/site";
import { boxShare } from "../share";
import "@/components/box-media/box-poster.css";

export const metadata: Metadata = {
  title: "Реклама на коробках для визиток — Вместе",
  description: "Компании заказывают визитки и получают их в коробке с вашей рекламой. Посмотрите образец и примерьте свою визитку.",
  alternates: { canonical: "/box-media" },
  robots: { index: false },
  ...boxShare("/box-media/2"),
};

export default function BoxPosterPage() {
  return <BoxMediaLanding poster email={SITE.emailCorporate} phone={SITE.phone} phoneHref={SITE.phoneHref} />;
}
