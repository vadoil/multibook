import Link from "next/link";
import { BindingVideo } from "./BindingVideo";

export function BindingFeature({ corporate = false }: { corporate?: boolean }) {
  return (
    <section className="binding-feature" id="how-it-works" aria-labelledby="binding-title">
      <div className="binding-copy">
        <p className="gift-label">Переплёт на дисках</p>
        <h2 id="binding-title">Как снять и вернуть лист</h2>
        <ol>
          <li>Возьмите лист у верхнего диска. Аккуратно потяните за край и снимите лист сверху вниз.</li>
          <li>Положите лист на новое место. Совместите прорези с дисками и прижмите по очереди.</li>
        </ol>
        <Link href={corporate ? "/corporate?occasion=На%20конференцию#brief" : "/video"}>
          {corporate ? "Заказать блокнот для конференции" : "Посмотреть форматы и схемы"} <span aria-hidden>→</span>
        </Link>
      </div>
      <BindingVideo inline />
    </section>
  );
}
