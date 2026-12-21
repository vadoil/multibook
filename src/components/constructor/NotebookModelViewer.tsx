"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import type { NotebookLook, Ruling } from "../NotebookPreview";
import { DiscSwatch, PageSwatch } from "../Swatches";
import { useModelView } from "../design/useModelView";
import "./notebook-model.css";

type Block = { id: number; title: string; ruling: Ruling; paper: "white" | "cream"; qty: number };
type Face = "closed" | "open" | "back";
const INITIAL = { pitch: -9, yaw: -22, opening: 0 };
const GROUPED = [.075, .195, .315, .675, .795, .915];
// Match the existing rectified mini-cover photographs, including their mounting points.
const TOP_STOPS: Record<string, number[]> = {
  "675381731332-front.webp": [.19, .493, .795],
  "415892771372-front.webp": [.216, .502, .782],
  "170390006762-front.webp": [.236, .557, .879],
  "366455669952-front.webp": [.234, .529, .83],
  "688087953432-front.webp": [.215, .506, .797],
  "514198838482-front.webp": [.209, .506, .804],
};
const RULING: Record<Ruling, string> = { grid: "Клетка", dot: "Точка", line: "Линейка", blank: "Без линовки", plan: "Планер" };

/** A disc's axis runs along the spine. Its face must turn edge-on with the book. */
function BindingDisc({ x, y, top, disc }: { x: number; y: number; top: boolean; disc: NonNullable<NotebookLook["discs"]> }) {
  const diameter = disc.diameter === 24 ? 24 : 18;
  const r = diameter === 24 ? 15 : 12;
  const variables = { "--disc-color": disc.hex, "--disc-r": `${r}px`, "--disc-facet": `${2 * r * Math.tan(Math.PI / 12) + .4}px` } as CSSProperties;
  return <div className="nm-disc" data-model-disc style={{ ...variables, transform: `translate3d(${x}px,${y}px,0) ${top ? "rotateZ(90deg)" : ""}` }}>
    {[-1, 1].map(side => <div key={side} className="nm-disc-cap" style={{ transform: `translateY(${side * 2.2}px) rotateX(${side * -90}deg)` }}><DiscSwatch hex={disc.hex} kind={disc.metal ? "metal" : "gloss"} metal={disc.metal} diameter={diameter} size={r * 2 / (diameter === 18 ? .78 : 1)} /></div>)}
    {Array.from({ length: 12 }, (_, i) => <div key={i} className="nm-disc-facet" style={{ transform: `rotateY(${i * 30}deg) translateZ(${r * .96}px)` }} />)}
  </div>;
}

/** Cut-outs share one set of anchors with the binding, on covers AND paper. */
function cutoutPath(width: number, height: number, anchors: number[], top: boolean, rear = false) {
  const w = top ? height : width, h = top ? width : height;
  let path = `M0 0H${w}V${h}H0`;
  for (const p of [...anchors].reverse()) {
    path += `V${p + 2}H6C14 ${p + 8} 14 ${p - 8} 6 ${p - 2}H0`;
  }
  path += "V0Z";
  // For a top binding, draw in swapped coordinates then transpose via SVG path commands below.
  if (!top && !rear) return `path('${path}')`;
  if (!top) {
    let rightPath = `M0 0V${height}H${width}`;
    for (const p of [...anchors].reverse()) rightPath += `V${p + 2}H${width - 6}C${width - 14} ${p + 8} ${width - 14} ${p - 8} ${width - 6} ${p - 2}H${width}`;
    return `path('${rightPath}V0H0Z')`;
  }
  let topPath = `M0 0V${height}H${width}V0`;
  const topAnchors = rear ? anchors.map(p => width - p).reverse() : anchors;
  for (const p of [...topAnchors].reverse()) topPath += `H${p + 2}V6C${p + 8} 14 ${p - 8} 14 ${p - 2} 6V0`;
  return `path('${topPath}H0Z')`;
}

/** This is only a viewer: product choice, quantities, prices and cart remain in Constructor. */
export function NotebookModelViewer({ look, face, onFaceChange, blocks, spareBlocks = false, label }: {
  look: NotebookLook; face: Face; onFaceChange: (face: Face) => void; blocks: Block[]; spareBlocks?: boolean; label: string;
}) {
  const model = useModelView(INITIAL);
  const { view, stage, size, dragging, handlers, animateTo, update } = model;
  const [paperId, setPaperId] = useState<number>();
  const previous = useRef(face);
  const artworkKey = `${look.front?.artwork ?? look.front?.hex}|${look.back?.artwork ?? look.back?.hex}`;
  const previousArtwork = useRef(artworkKey);
  const id = useId();
  const shape = look.shape ?? { w: 280, h: 380, discs: 6 };
  const h = shape.h, w = look.coverAspect ? Math.min(316, h * look.coverAspect) : shape.w;
  const top = look.binding === "top";
  const count = !top && shape.w === 280 && h === 380 ? 6 : shape.discs;
  const stops = top && count === 3 ? TOP_STOPS[look.front?.artwork?.split("/").pop() ?? ""] ?? [.2, .5, .8]
    : count === 6 && !top ? GROUPED : Array.from({ length: count }, (_, i) => .085 + i * .83 / Math.max(1, count - 1));
  const anchors = stops.map(p => p * (top ? w : h));
  const t = Math.min(18, 3 + (look.sheets ?? 0) / 8);
  const paperChoices: Block[] = spareBlocks ? [{ id: 0, title: "Блок из комплекта", ruling: look.pages?.[0] ?? "blank", paper: look.paper ?? "white", qty: 1 }, ...blocks] : blocks;
  const paper = paperChoices.find(b => b.id === paperId) ?? paperChoices[0];
  const ruling = paper?.ruling ?? look.pages?.[0] ?? "blank";
  const paperColor = paper?.paper ?? look.paper ?? "white";

  // External front/back choices still reveal the selected face; dragging never changes the selection.
  useEffect(() => {
    if (previous.current === face && previousArtwork.current === artworkKey) return;
    previous.current = face; previousArtwork.current = artworkKey;
    animateTo(face === "back" ? { pitch: -9, yaw: 158, opening: 0 } : face === "open" ? { pitch: -22, yaw: -12, opening: 1 } : INITIAL);
    // animateTo intentionally reads the latest camera; only the requested face is a trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [face, artworkKey]);

  const pose = (opening: number, rear = false) => {
    const nextFace = rear ? "back" : opening === 0 ? "closed" : "open";
    previous.current = nextFace; onFaceChange(nextFace);
    animateTo({ pitch: opening ? -22 : -9, yaw: rear ? 158 : opening ? -12 : -22, opening });
  };
  const angle = view.opening * 174;
  const radians = angle * Math.PI / 180;
  // Fit actual transformed corners, including the cover moving towards the camera.
  // A width-only fit clips the half-open cover at the bottom, especially on a phone.
  const points: number[][] = [];
  for (const x of [-w / 2 - (top ? 0 : 18), w / 2]) for (const y of [-h / 2 - (top ? 18 : 0), h / 2]) for (const z of [-18, 18]) points.push([x, y, z]);
  for (const u of [0, w]) for (const v of [0, h]) points.push(top
    ? [-w / 2 + u, -h / 2 + v * Math.cos(radians), t / 2 + 1 + v * Math.sin(radians)]
    : [-w / 2 + u * Math.cos(radians), -h / 2 + v, t / 2 + 1 + u * Math.sin(radians)]);
  const rx = view.pitch * Math.PI / 180, ry = view.yaw * Math.PI / 180;
  const rotated = points.map(([x, y, z]) => {
    const x1 = x * Math.cos(ry) + z * Math.sin(ry), z1 = -x * Math.sin(ry) + z * Math.cos(ry);
    return [x1, y * Math.cos(rx) - z1 * Math.sin(rx), y * Math.sin(rx) + z1 * Math.cos(rx)];
  });
  const center = [0, 1, 2].map(axis => (Math.min(...rotated.map(p => p[axis])) + Math.max(...rotated.map(p => p[axis]))) / 2);
  let low = .1, high = 1.05;
  for (let i = 0; i < 12; i++) {
    const candidate = (low + high) / 2;
    const fits = rotated.every(p => {
      const perspective = 1100 / (1100 - (p[2] - center[2]) * candidate);
      return Math.abs(p[0] - center[0]) * candidate * perspective < (size.width - 36) / 2 && Math.abs(p[1] - center[1]) * candidate * perspective < (size.height - 64) / 2;
    });
    if (fits) low = candidate; else high = candidate;
  }
  const scale = low;
  const vars = {
    "--book-w": `${w}px`, "--book-h": `${h}px`, "--book-t": `${t}px`,
    "--front-color": look.front?.hex ?? "var(--color-line)", "--back-color": look.back?.hex ?? "var(--color-line)",
  } as CSSProperties;
  const coverClip = cutoutPath(w, h, anchors, top);
  const pageW = Math.min(shape.w, w - 12), pageH = h - 12;
  // Paper and cover meet the very same binding edge. Extra cover width stays at the fore-edge.
  const paperX = -w / 2 + (top ? (w - pageW) / 2 : 0);
  const paperY = -h / 2 + (top ? 0 : 6);
  const pageAnchors = anchors.map(p => p - (top ? paperX + w / 2 : 6));

  return <section className="notebook-model" style={vars} aria-label={`Объёмный просмотр: ${label}`}>
    <div className="notebook-model-top"><span>Ваша сборка со всех сторон</span><button type="button" aria-label="Сбросить положение блокнота" onClick={() => pose(0)}>↺</button></div>
    <div ref={stage} className="notebook-model-stage" role="group" tabIndex={0} aria-label="Объёмный блокнот. Перетаскивайте мышью или используйте стрелки. Пробел открывает обложку." {...handlers} data-dragging={dragging || undefined} data-opening={view.opening.toFixed(3)} data-yaw={view.yaw.toFixed(1)} data-binding={top ? "top" : "left"}>
      <div className="notebook-model-shadow" aria-hidden="true" />
      <div className="nm-world" aria-hidden="true" style={{ transform: `scale(${scale})` }}>
        <div className="nm-camera-center" style={{ transform: `translate3d(${-center[0]}px,${-center[1]}px,${-center[2]}px)` }}>
        <div className="nm-rotor" style={{ transform: `rotateX(${view.pitch}deg) rotateY(${view.yaw}deg)` }}>
          <div className="nm-book">
            <div className="nm-cover nm-back" style={{ transform: `translate3d(${-w / 2}px,${-h / 2}px,${-t / 2 - 1}px) rotateY(180deg)`, transformOrigin: "50% 50%", clipPath: cutoutPath(w, h, anchors, top, true) }}>
              {look.back?.artwork ? <img draggable={false} src={look.back.artwork} alt="" data-model-artwork="back" /> : <span className="nm-placeholder">{look.back ? "Задняя обложка · без фото" : "Выберите заднюю обложку"}</span>}
            </div>
            <div className="nm-cover nm-back-inner" style={{ transform: `translate3d(${-w / 2}px,${-h / 2}px,${-t / 2}px)`, clipPath: coverClip }} />
            <div className="nm-paper-edge nm-edge-right" style={{ width: t, height: pageH, transform: `translate3d(${paperX + pageW}px,${paperY}px,${t / 2}px) rotateY(90deg)` }} />
            <div className="nm-paper-edge nm-edge-bottom" style={{ width: pageW, height: t, transform: `translate3d(${paperX}px,${paperY + pageH}px,${-t / 2}px) rotateX(90deg)` }} />
            <div className="nm-paper-edge nm-edge-top" style={{ width: pageW, height: t, transform: `translate3d(${paperX}px,${paperY}px,${-t / 2}px) rotateX(90deg)` }} />
            <div className="nm-page" data-preview-ruling={ruling} data-preview-paper={paperColor} style={{ width: pageW, height: pageH, transform: `translate3d(${paperX}px,${paperY}px,${t / 2 - .8}px)`, clipPath: cutoutPath(pageW, pageH, pageAnchors, top) }}>
              <PageSwatch ruling="blank" paper={paperColor} className="nm-paper-base" /><PageSwatch ruling={ruling} paper={paperColor} className="nm-paper-ruling" />
            </div>
            <div className="nm-hinge" style={{ transform: top ? `translate3d(${-w / 2}px,${-h / 2}px,${t / 2 + 1}px) rotateX(${angle}deg)` : `translate3d(${-w / 2}px,${-h / 2}px,${t / 2 + 1}px) rotateY(${-angle}deg)` }}>
              <div className="nm-cover nm-front" style={{ clipPath: coverClip }}>{look.front?.artwork ? <img draggable={false} src={look.front.artwork} alt="" data-model-artwork="front" /> : <span className="nm-placeholder">{look.front ? "Обложка · без фото" : "Выберите обложку"}</span>}</div>
              <div className="nm-cover nm-front-inner" style={{ transform: "translateZ(-1px) rotateY(180deg)", transformOrigin: "50% 50%", clipPath: cutoutPath(w, h, anchors, top, true) }} />
            </div>
            {look.discs && anchors.map((p, index) => <BindingDisc key={index} disc={look.discs!} top={top} x={top ? p - w / 2 : -w / 2 - 2} y={top ? -h / 2 - 2 : p - h / 2} />)}
          </div>
        </div>
        </div>
      </div>
      <p className="notebook-model-hint">Потяните, чтобы повернуть · 360°</p>
    </div>
    <div className="notebook-model-poses" role="group" aria-label="Раскрытие блокнота">
      <button type="button" onClick={() => pose(0)} aria-pressed={view.opening < .02 && Math.cos(view.yaw * Math.PI / 180) > 0}>Закрыть</button>
      <button type="button" onClick={() => pose(.5)} aria-pressed={Math.abs(view.opening - .5) < .02}>Наполовину</button>
      <button type="button" onClick={() => pose(1)} aria-pressed={view.opening > .98}>Открыть</button>
      <button type="button" onClick={() => pose(0, true)} aria-pressed={view.opening < .02 && Math.cos(view.yaw * Math.PI / 180) < 0}>Сзади</button>
    </div>
    <label className="notebook-model-range" htmlFor={`${id}-open`}><span>Раскрытие обложки</span><output>{Math.round(view.opening * 100)}%</output><input id={`${id}-open`} type="range" min={0} max={100} value={Math.round(view.opening * 100)} onChange={event => update({ opening: Number(event.target.value) / 100 })} /></label>
    {paperChoices.length > 0 && <div className="notebook-model-papers"><p>{spareBlocks ? "Блок в комплекте и выбранные запасные" : "Посмотреть выбранные блоки"}</p><div role="group" aria-label="Разметка в превью">{paperChoices.map(b => <button key={b.id} type="button" aria-pressed={paper?.id === b.id} onClick={() => { setPaperId(b.id); pose(.5); }}><PageSwatch ruling={b.ruling} paper={b.paper} /><span>{b.title}<small>{RULING[b.ruling]} · {b.qty} {b.qty === 1 ? "блок" : b.qty < 5 ? "блока" : "блоков"}{spareBlocks && b.id !== 0 ? " · запасной" : ""}</small></span></button>)}</div></div>}
    <p className="notebook-model-note">Рисунок обложек — с фото. Линовка показана схематично{paper && spareBlocks && paper.id !== 0 ? "; запасной блок приобретается отдельно" : ""}.{!paper && !spareBlocks ? " Добавьте блок листов, чтобы увидеть его разметку." : ""}</p>
  </section>;
}
