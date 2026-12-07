"use client";
import { useState } from "react";

export function SheetPreview({ base, count, v, title }: { base: string; count: number; v: number; title: string }) {
  const [n, set] = useState(0);
  return (
    <div className="mb-sheet">
      <a href={base}>
        <img loading="lazy" src={base + "/frame/" + n + "?w=720&v=" + v} alt={title + " · лист " + (n + 1)} />
      </a>
      {count > 1 && (
        <div>
          <button aria-label="Предыдущий лист" disabled={!n} onClick={() => set(n - 1)}>
            ←
          </button>
          <span aria-live="polite">
            {n + 1} / {count}
          </span>
          <button aria-label="Следующий лист" disabled={n + 1 >= count} onClick={() => set(n + 1)}>
            →
          </button>
        </div>
      )}
    </div>
  );
}
