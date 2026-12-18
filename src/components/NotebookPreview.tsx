"use client";

import { useId, useRef, useState } from "react";
import { shade } from "@/lib/color";

export type Ruling = "grid" | "dot" | "line" | "blank" | "plan";

export type NotebookLook = {
  front?: { hex: string; print?: boolean; artwork?: string };
  back?: { hex: string; artwork?: string };
  discs?: { hex: string; diameter?: number; metal?: boolean };
  sheets?: number;
  paper?: "white" | "cream";
  pages?: [Ruling?, Ruling?];
  /** Размер страницы в единицах превью и число дисков; по умолчанию — А5. */
  shape?: { w: number; h: number; discs: number };
  binding?: "top";
  /** Обложка А5+ шире листа А5; рисунок и клапан не сжимаются до ширины бумаги. */
  coverAspect?: number;
};

const VB_W = 360;
const FLOOR = 420;
const PAPER = { white: "#fbfaf6", cream: "#f3e9d3" };
const A5 = { w: 280, h: 380, discs: 6 };

function discYs(top: number, h: number, n: number, grouped = false) {
  // Match the six cut-outs on the real cover: three above and three below
  // the clear middle section. The same positions are used for the sheets.
  if (grouped && n === 6) return [0.075, 0.195, 0.315, 0.675, 0.795, 0.915].map((p) => top + h * p);
  const pad = h * 0.085;
  return Array.from({ length: n }, (_, i) => top + pad + (i * (h - 2 * pad)) / Math.max(1, n - 1));
}

// Some rectified photographs already include the bases of the top discs.
// Follow those mounting points instead of spacing a second set independently.
const TOP_DISC_X: Record<string, readonly number[]> = {
  "675381731332-front.webp": [0.19, 0.493, 0.795],
  "415892771372-front.webp": [0.216, 0.502, 0.782],
  "415892771372-back.webp": [0.17, 0.465, 0.76],
  "556603302972-back.webp": [0.167, 0.467, 0.77],
  "170390006762-front.webp": [0.236, 0.557, 0.879],
  "366455669952-front.webp": [0.234, 0.529, 0.83],
  "688087953432-front.webp": [0.215, 0.506, 0.797],
  "514198838482-front.webp": [0.209, 0.506, 0.804],
};

function topDiscXs(x: number, w: number, n: number, artwork?: string, mirror = false) {
  if (n !== 3) return discYs(x + 12, w - 24, n);
  const stops = TOP_DISC_X[artwork?.split("/").pop() ?? ""] ?? [0.2, 0.5, 0.8];
  const positions = mirror ? stops.map((p) => 1 - p).reverse() : stops;
  return positions.map((p) => x + w * p);
}

function Discs({ cx, ys, discs, top = false, rear = false }: { cx: number; ys: number[]; discs: NonNullable<NotebookLook["discs"]>; top?: boolean; rear?: boolean }) {
  const id = useId().replace(/:/g, "");
  const r = discs.diameter === 24 ? 15 : discs.diameter === 18 ? 12 : 13.5;
  const c = discs.hex;
  // The disc lies across the edge of the cover. From the front its face is
  // foreshortened into a narrow oval; only its inner rim crosses the cut-out.
  const center = -r * 0.2;
  const ry = r * 0.19;
  const depth = r * 0.18;
  return (
    <g key={`${c}-${discs.diameter}-${cx}-${ys.length}`} data-binding-side={top ? "top" : rear ? "right" : "left"}>
      <defs>
        <linearGradient id={`${id}-disc-face`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(c, discs.metal ? 0.58 : 0.28)} />
          <stop offset=".38" stopColor={c} />
          <stop offset=".72" stopColor={shade(c, -0.16)} />
          <stop offset="1" stopColor={shade(c, discs.metal ? 0.34 : 0.12)} />
        </linearGradient>
        <linearGradient id={`${id}-disc-edge`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(c, -0.12)} />
          <stop offset="1" stopColor={shade(c, -0.48)} />
        </linearGradient>
      </defs>
      {ys.map((y, i) => (
        <g key={i} transform={`translate(${top ? y : cx} ${top ? cx : y})${top ? " rotate(90)" : rear ? " scale(-1 1)" : ""}`}>
        <g className="nb-disc" style={{ animationDelay: `${i * 45}ms` }}>
          <ellipse cx={center + 1} cy={depth + 1} rx={r * 0.94} ry={ry} fill="#000" opacity=".12" />
          <path
            d={`M${center - r} ${-depth / 2}a${r} ${ry} 0 0 0 ${r * 2} 0v${depth}a${r} ${ry} 0 0 1 ${-r * 2} 0z`}
            fill={`url(#${id}-disc-edge)`}
            stroke={shade(c, -0.38)}
            strokeWidth=".6"
          />
          <ellipse cx={center} cy={-depth / 2} rx={r} ry={ry} fill={`url(#${id}-disc-face)`} stroke={shade(c, -0.3)} strokeWidth=".65" />
          <ellipse cx={center} cy={-depth / 2} rx={r * 0.72} ry={ry * 0.68} fill={shade(c, -0.08)} stroke={shade(c, discs.metal ? 0.42 : 0.2)} strokeWidth=".65" />
          <path
            d={`M${center - r * 0.85} ${-depth / 2 - ry * 0.26}q${r * 0.58} ${-ry * 0.9} ${r * 1.15} ${-ry * 0.5}`}
            stroke="#fff"
            strokeWidth={discs.metal ? 1.2 : 0.8}
            fill="none"
            opacity={discs.metal ? 0.8 : 0.45}
            strokeLinecap="round"
          />
        </g>
        </g>
      ))}
    </g>
  );
}

function Patterns({ id }: { id: string }) {
  return (
    <defs>
      <filter id={`${id}-noise`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves={2} seed={4} />
        <feColorMatrix type="saturate" values="0" />
        <feComponentTransfer>
          <feFuncA type="table" tableValues="0 .55" />
        </feComponentTransfer>
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
      <linearGradient id={`${id}-light`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity=".22" />
        <stop offset=".5" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity=".2" />
      </linearGradient>
      <pattern id={`${id}-edge`} width="4" height="2.2" patternUnits="userSpaceOnUse">
        <rect width="4" height="1" fill="#000" opacity=".08" />
      </pattern>
      <pattern id={`${id}-grid`} width="9" height="9" patternUnits="userSpaceOnUse">
        <path d="M9 0H0V9" fill="none" stroke="#c9d1d8" strokeWidth=".6" />
      </pattern>
      <pattern id={`${id}-dot`} width="9" height="9" patternUnits="userSpaceOnUse">
        <circle cx="4.5" cy="4.5" r=".8" fill="#9ea7b0" />
      </pattern>
      <pattern id={`${id}-line`} width="9" height="11" patternUnits="userSpaceOnUse">
        <path d="M0 10.5H9" stroke="#c9d1d8" strokeWidth=".6" />
      </pattern>
      <pattern id={`${id}-plan`} width="140" height="44" patternUnits="userSpaceOnUse">
        <rect width="140" height="9" fill="#e7dfd1" />
        <path d="M0 43.5H140M0 22H140M42 0V44" stroke="#d6cfc2" strokeWidth=".6" />
      </pattern>
      <pattern id={`${id}-blank`} width="10" height="10" patternUnits="userSpaceOnUse" />
    </defs>
  );
}

/** Real cover photographs, rectified into textures; sheets and binding follow the selected parts. */
export function NotebookPreview({
  look,
  view = "closed",
  className = "",
  label = "Превью блокнота",
}: {
  look: NotebookLook;
  view?: "closed" | "open" | "back";
  className?: string;
  label?: string;
}) {
  const id = useId().replace(/:/g, "");
  const stage = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState("");
  const fc = look.front?.hex ?? "#e9e3d8";
  const bc = look.back?.hex ?? look.front?.hex ?? "#e2dbcf";
  const paper = PAPER[look.paper ?? "white"];
  const t = look.sheets ? Math.min(18, 3 + look.sheets / 8) : 2;
  const shape = look.shape ?? A5;
  const { h } = shape;
  const topBinding = look.binding === "top";
  // Older saved A5 previews carry eight discs; resolve their visual geometry
  // here as well, so existing cart thumbnails match the actual cover.
  const nDiscs = !topBinding && shape.w === A5.w && h === A5.h ? A5.discs : shape.discs;
  const w = view !== "open" && look.coverAspect ? Math.min(316, h * look.coverAspect) : shape.w;

  // Закрытый блокнот: по центру, корешок с дисками слева.
  const x = (VB_W - w) / 2 + 5 - (view === "open" ? 0 : t / 2);
  const y = FLOOR - 20 - h;
  const rear = view === "back";
  const face = rear ? look.back : look.front;
  const faceColor = (rear ? bc : fc);
  const ys = topBinding
    ? topDiscXs(x, w, nDiscs, face?.artwork ?? look.front?.artwork, rear && !face?.artwork)
    : discYs(y, h, nDiscs, nDiscs === 6);
  const binding = topBinding ? y + 1 : rear ? x + w - 1 : x + 1;

  // Одна страница в пропорциях выбранного формата: разметка видна крупно.
  const pw = w - 12;
  const ph = h - 12;
  const ox = x + 6;
  const oy = y + 6;

  return (
    <div
      ref={stage}
      className={`grid place-items-center [perspective:1100px] ${className}`}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const r = stage.current!.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        setTilt(`rotateY(${(px * 16).toFixed(1)}deg) rotateX(${(-py * 10).toFixed(1)}deg)`);
      }}
      onPointerLeave={() => setTilt("")}
    >
      <svg viewBox={`0 0 ${VB_W} 440`} role="img" aria-label={label} className={`nb-svg h-auto w-full max-w-[380px] ${view === "open" ? "nb-page" : ""}`} style={{ transform: tilt }}>
        <Patterns id={id} />
        <defs><clipPath id={`${id}-cover`}><rect x={x} y={y} width={w} height={h} rx="6" /></clipPath></defs>
        {view === "open" ? (
          <>
            <ellipse cx={x + w / 2 + 5} cy={FLOOR} rx={w / 2 + 10} ry="9" fill="#000" opacity=".1" />
            <rect className="nb-t" x={x} y={y} width={w} height={h} rx="10" style={{ fill: fc, stroke: shade(fc, -0.25) }} />
            <rect className="nb-t" x={ox} y={oy} width={pw} height={ph} rx="4" style={{ fill: paper }} />
            <rect x={ox + 19} y={oy + 15} width={pw - 31} height={ph - 30} fill={`url(#${id}-${look.pages?.[0] ?? "blank"})`} />
            {look.discs ? <Discs cx={topBinding ? y + 1 : x + 1} ys={ys} discs={look.discs} top={topBinding} /> : !topBinding && ys.map((dy) => <rect key={dy} x={ox} y={dy - 3} width="8" height="6" rx="3" fill={shade(paper, -0.25)} />)}
          </>
        ) : (
          <>
            <ellipse cx={x + w / 2 + 5} cy={FLOOR} rx={w / 2 + 10} ry="9" fill="#000" opacity=".12" />
            <rect className="nb-t" x={x} y={y} width={w} height={h} rx="10" style={{ fill: shade(bc, -0.15), transform: `translate(${t}px, ${t * 0.5}px)` }} />
            <g className="nb-t" style={{ transform: `translate(${t * 0.55}px, ${t * 0.28}px)` }}>
              <rect x={x + 3} y={y + 4} width={w - 7} height={h - 7} rx="3" fill={paper} />
              <rect x={x + 3} y={y + 4} width={w - 7} height={h - 7} rx="3" fill={`url(#${id}-edge)`} />
            </g>
            <g key={`${view}-${face?.artwork ?? faceColor}`} className={face ? "nb-bump" : ""}>
              <rect className="nb-t" x={x} y={y} width={w} height={h} rx="6" style={{ fill: face?.artwork ? faceColor : "#e9e3d8", stroke: shade(faceColor, -0.25) }} />
              {face?.artwork ? <image data-cover-artwork href={face.artwork} x={x} y={y} width={w} height={h} preserveAspectRatio="none" clipPath={`url(#${id}-cover)`} /> : <>
                <path d={`M${x + w * .4} ${y + h * .4}h${w * .2}m-${w * .2} 12h${w * .2}m-${w * .2} 12h${w * .14}`} stroke="#796b5c" strokeWidth="2" />
                <text x={x + w / 2} y={y + h * .6} textAnchor="middle" fontSize="12" fill="#534a40">{!face ? "Выберите обложку" : rear ? "Задняя обложка" : "Обложка"}</text>
                {face && <text x={x + w / 2} y={y + h * .6 + 18} textAnchor="middle" fontSize="10" fill="#534a40">Фото этой стороны не добавлено</text>}
              </>}
              {!look.discs && !topBinding && ys.map((dy) => <rect key={dy} x={rear ? x + w - 11 : x} y={dy - 3} width="11" height="6" rx="3" fill={shade(faceColor, -0.35)} opacity=".55" />)}
            </g>
            {look.discs && <Discs cx={binding} ys={ys} discs={look.discs} top={topBinding} rear={rear} />}
          </>
        )}
      </svg>
      <style>{`
        .nb-svg{transition:transform .35s ease-out;animation:nb-float 6s ease-in-out infinite}
        .nb-page{animation:none}
        .nb-t{transition:fill .45s ease,stroke .45s ease,transform .45s cubic-bezier(.3,1.3,.5,1)}
        .nb-disc{transform-box:fill-box;transform-origin:center;animation:nb-pop .5s cubic-bezier(.3,1.7,.5,1) both}
        .nb-bump{transform-box:fill-box;transform-origin:center;animation:nb-bump .5s cubic-bezier(.3,1.5,.5,1)}
        @keyframes nb-pop{from{transform:scale(0)}to{transform:scale(1)}}
        @keyframes nb-bump{40%{transform:scale(1.025)}}
        @keyframes nb-float{50%{translate:0 -4px}}
        @media (prefers-reduced-motion: reduce){.nb-svg,.nb-disc,.nb-bump{animation:none;transition:none}.nb-t{transition:none}}
      `}</style>
    </div>
  );
}
