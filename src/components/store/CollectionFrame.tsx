"use client";
import { useRef, type ReactNode } from "react";
import Link from "next/link";

export function CollectionFrame({
  index,
  count,
  change,
  caption,
  href,
  children,
}: {
  index: number;
  count: number;
  change: (i: number) => void;
  caption: string;
  href?: string;
  children: ReactNode;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const move = (delta: number) => change((index + delta + count) % count);
  const number = (n: number) => String(n).padStart(2, "0");
  const item = href ? "модель" : "работа";
  return (
    <div
      className="gift-photo"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          move(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
      onTouchStart={(e) => {
        const t = e.touches[0];
        start.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
      }}
      onTouchEnd={(e) => {
        if (!start.current) return;
        const t = e.changedTouches[0],
          dx = t.clientX - start.current.x,
          dy = t.clientY - start.current.y;
        start.current = null;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) move(dx < 0 ? 1 : -1);
      }}
    >
      {children}
      <div className="gift-controls">
        <div aria-live="polite" aria-atomic="true">
          <small>
            {number(index + 1)} / {number(count)}
          </small>
          {href ? (
            <Link href={href}>
              {caption} <span aria-hidden>↗</span>
            </Link>
          ) : (
            <strong>{caption}</strong>
          )}
        </div>
        {count > 1 && (
          <>
            {([-1, 1] as const).map((delta) => (
              <button
                key={delta}
                type="button"
                aria-label={(delta === 1 ? "Следующая " : "Предыдущая ") + item}
                onClick={() => move(delta)}
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  aria-hidden
                  style={{ transform: delta < 0 ? "rotate(180deg)" : undefined }}
                >
                  <path d="M3 12h17m-7-7 7 7-7 7" />
                </svg>
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
