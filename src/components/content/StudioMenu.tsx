"use client";

import { useRef, useState } from "react";

export function StudioMenu({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <aside
      className="studio-rail"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <button
        ref={toggle}
        type="button"
        className="studio-toggle"
        aria-controls="studio-sections"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span aria-hidden>{open ? "×" : "☰"}</span> Меню студии <small>{title}</small>
      </button>
      <nav
        aria-label="Разделы редакции"
        id="studio-sections"
        data-open={open}
        onClick={(e) => {
          if ((e.target as Element).closest("a")) setOpen(false);
        }}
      >
        {children}
      </nav>
    </aside>
  );
}
