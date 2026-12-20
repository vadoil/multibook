"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { StoreNavIcon } from "./StoreNavIcon";

export function HomeAudience({ corporate, retail }: { corporate: ReactNode; retail: ReactNode }) {
  const [audience, setAudience] = useState<"corporate" | "retail">("corporate");
  const id = useId();
  const tabs = useRef<HTMLDivElement>(null);
  return <section className="home-audience">
    <div className="audience-row">
      <div ref={tabs} className="audience-tabs" role="tablist" aria-label="Выберите направление" onKeyDown={(e) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        const next = e.key === "Home" ? "corporate" : e.key === "End" ? "retail" : audience === "corporate" ? "retail" : "corporate";
        setAudience(next);
        tabs.current?.querySelector<HTMLButtonElement>(`[data-audience="${next}"]`)?.focus();
      }}>
        {([['corporate', 'Для компаний', 'gift'], ['retail', 'Для себя', 'shop']] as const).map(([v, label, icon]) => <button key={v} type="button" data-audience={v} role="tab" id={`${id}-${v}`} aria-selected={audience === v} aria-controls={`${id}-panel`} tabIndex={audience === v ? 0 : -1} onClick={() => setAudience(v)}><StoreNavIcon kind={icon}/>{label}</button>)}
      </div>
      <span>Своя типография. Свой характер.</span>
    </div>
    <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${audience}`} tabIndex={0}>{audience === "corporate" ? corporate : retail}</div>
  </section>;
}
