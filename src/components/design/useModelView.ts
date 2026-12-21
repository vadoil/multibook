"use client";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

export type ModelView = { pitch: number; yaw: number; opening: number };
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/** Presentation state only. It never writes a selection, URL, cart or catalogue value. */
export function useModelView(initial: ModelView) {
  const [view, setView] = useState(initial);
  const [dragging, setDragging] = useState(false);
  const [size, setSize] = useState({ width: 560, height: 380 });
  const stage = useRef<HTMLDivElement>(null);
  const latest = useRef(view); latest.current = view;
  const frame = useRef(0);
  const pointer = useRef<{ id: number; x: number; y: number; pitch: number; yaw: number } | null>(null);
  const stop = () => { cancelAnimationFrame(frame.current); frame.current = 0; };
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const resize = () => { const r = el.getBoundingClientRect();setSize({ width: r.width, height: r.height }); };
    resize(); const observer = new ResizeObserver(resize); observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const animateTo = (target: ModelView) => {
    stop(); const from = latest.current;
    const to = { pitch: clamp(target.pitch, -78, 68), yaw: from.yaw + ((target.yaw - from.yaw + 540) % 360 + 360) % 360 - 180, opening: clamp(target.opening, 0, 1) };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setView(to); return; }
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 420), t = 1 - (1 - p) ** 3;
      setView({ pitch: from.pitch + (to.pitch - from.pitch) * t, yaw: from.yaw + (to.yaw - from.yaw) * t, opening: from.opening + (to.opening - from.opening) * t });
      if (p < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };
  const update = (patch: Partial<ModelView>) => { stop();setView(old => ({ ...old, ...patch })); };
  const finish = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current?.id !== event.pointerId) return;
    pointer.current = null;setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const handlers = {
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if ((event.pointerType === "mouse" && event.button !== 0) || (event.target as Element).closest("button,input,a,label")) return;
      stop(); pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, pitch: latest.current.pitch, yaw: latest.current.yaw };
      event.currentTarget.setPointerCapture(event.pointerId);event.currentTarget.focus({ preventScroll: true });setDragging(true);
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      const p = pointer.current;if (!p || p.id !== event.pointerId) return;
      setView(old => ({ ...old, yaw: p.yaw + (event.clientX - p.x) * .55, pitch: clamp(p.pitch - (event.clientY - p.y) * .38, -78, 68) }));
    },
    onPointerUp: finish, onPointerCancel: finish,
    onLostPointerCapture: () => {pointer.current = null;setDragging(false);},
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
      const v = latest.current;
      if (event.key === "ArrowLeft") update({ yaw: v.yaw - 12 });
      else if (event.key === "ArrowRight") update({ yaw: v.yaw + 12 });
      else if (event.key === "ArrowUp") update({ pitch: clamp(v.pitch - 8, -78, 68) });
      else if (event.key === "ArrowDown") update({ pitch: clamp(v.pitch + 8, -78, 68) });
      else if (event.key === "Home") animateTo(initial);
      else if (event.key === " ") animateTo({ ...v, opening: v.opening > .1 ? 0 : .65 });
      else return;
      event.preventDefault();
    },
  };
  return { view, stage, size, dragging, handlers, update, animateTo, reset: () => animateTo(initial) };
}

/** Mirrors CSS rotateX/rotateY and perspective; labels keep a 44px screen-space hit target. */
export function projectModelPoint(point: [number, number, number], pitch: number, yaw: number, scale: number, width: number, height: number, perspective = 900) {
  const rx = pitch * Math.PI / 180, ry = yaw * Math.PI / 180;
  const x = point[0] * Math.cos(ry) + point[2] * Math.sin(ry);
  const z = -point[0] * Math.sin(ry) + point[2] * Math.cos(ry);
  const y = point[1] * Math.cos(rx) - z * Math.sin(rx);
  const depth = point[1] * Math.sin(rx) + z * Math.cos(rx);
  const p = perspective / (perspective - depth * scale);
  return { left: width / 2 + x * scale * p, top: height / 2 + y * scale * p };
}
