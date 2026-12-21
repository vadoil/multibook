"use client";
import { useId, useState, type CSSProperties } from "react";
import { projectModelPoint, useModelView } from "../design/useModelView";
import "./box-model.css";

const INITIAL = { pitch: -24, yaw: -32, opening: .58 };
const zones = [
  { title: "На футляре", text: "Ваш бренд и короткое предложение заметны на закрытой коробке.", pitch: -44, yaw: -24, opening: .35 },
  { title: "На наружной стороне", text: "Компания получает свои визитки вместе с вашим рекламным сообщением.", pitch: -14, yaw: -12, opening: .6 },
  { title: "Внутри коробки", text: "После открытия видны подробности предложения и призыв перейти по QR-коду или ссылке.", pitch: -42, yaw: -27, opening: .95 },
];

export function BoxModelViewer({ onShowPhotos }: { onShowPhotos: () => void }) {
  const { view, stage, size, dragging, handlers, update, animateTo, reset } = useModelView(INITIAL);
  const [zone, setZone] = useState(0);
  const id = useId();
  const offset = view.opening * 224;
  const scale = Math.min(1.13, (size.width - 36) / (380 + offset * .85), (size.height - 70) / 290);
  const radians = Math.PI / 180;
  const frontVisible = Math.cos(view.yaw * radians) * Math.cos(view.pitch * radians) > .12;
  const positions = [
    { point: [-90 - offset / 2, -74, -38] as [number, number, number], visible: view.pitch < -8 },
    { point: [20 - offset / 2, 0, 98] as [number, number, number], visible: frontVisible },
    { point: [90 + offset / 2, -34, -85] as [number, number, number], visible: frontVisible && view.pitch < -12 && view.opening > .44 },
  ];
  const selectZone = (index: number) => { setZone(index); const z = zones[index]; animateTo({ pitch: z.pitch, yaw: z.yaw, opening: z.opening }); };
  return <section className="box-model" aria-label="Интерактивная модель рекламной коробки">
    <div className="box-model-heading"><span>Рассмотрите коробку со всех сторон</span><button type="button" onClick={reset} aria-label="Сбросить положение коробки">↺</button></div>
    <div ref={stage} className="box-model-stage" tabIndex={0} role="group" aria-label="Объёмный макет коробки. Перетаскивайте мышью или используйте стрелки. Пробел открывает и закрывает лоток." {...handlers} data-dragging={dragging || undefined} data-opening={view.opening.toFixed(3)} data-yaw={view.yaw.toFixed(1)}>
      <div className="box-model-ground" aria-hidden="true" />
      <div className="box-model-world" aria-hidden="true" style={{ transform: `scale(${scale})` }}>
        <div className="box-model-rotor" style={{ transform: `rotateX(${view.pitch}deg) rotateY(${view.yaw}deg)` }}>
          <div className="box-model-assembly" style={{ transform: `translateX(${-offset / 2}px)` }}>
            <div className="bm-tray" style={{ transform: `translate3d(${offset}px,3px,0)` }}>
              <div className="bm-plane bm-tray-front" /><div className="bm-plane bm-tray-front-inner" />
              <div className="bm-plane bm-tray-back" /><div className="bm-plane bm-tray-message" />
              <div className="bm-plane bm-tray-left" /><div className="bm-plane bm-tray-left-inner" />
              <div className="bm-plane bm-tray-right" /><div className="bm-plane bm-tray-right-inner" />
              <div className="bm-plane bm-tray-bottom" /><div className="bm-plane bm-tray-floor" />
              <div className="bm-card-stack"><span>Визитки<br />вашей компании</span></div>
            </div>
            <div className="bm-sleeve">
              <div className="bm-plane bm-sleeve-top" /><div className="bm-plane bm-sleeve-top-inner" />
              <div className="bm-plane bm-sleeve-front" /><div className="bm-plane bm-sleeve-front-inner" />
              <div className="bm-plane bm-sleeve-back" /><div className="bm-plane bm-sleeve-back-inner" />
              <div className="bm-plane bm-sleeve-bottom" /><div className="bm-plane bm-sleeve-bottom-inner" />
              <div className="bm-plane bm-sleeve-rim bm-sleeve-rim-left" /><div className="bm-plane bm-sleeve-rim bm-sleeve-rim-right" />
            </div>
          </div>
        </div>
      </div>
      {positions.map(({point, visible}, index) => {
        const p = projectModelPoint(point, view.pitch, view.yaw, scale, size.width, size.height);
        if (!visible || p.left < 18 || p.left > size.width - 18 || p.top < 20 || p.top > size.height - 20) return null;
        return <button key={index} type="button" className="box-model-hotspot" style={p as CSSProperties} aria-label={`Зона рекламы: ${zones[index].title}`} aria-pressed={zone === index} onClick={() => setZone(index)}><span>{index + 1}</span></button>;
      })}
      <p className="box-model-hint">Потяните, чтобы повернуть · 360°</p>
    </div>
    <div className="box-model-controls">
      <label className="box-model-range" htmlFor={`${id}-opening`}><span>Выдвинуть лоток</span><output htmlFor={`${id}-opening`}>{Math.round(view.opening * 100)}%</output><input id={`${id}-opening`} type="range" min={0} max={100} value={Math.round(view.opening * 100)} onChange={event => update({ opening: Number(event.target.value) / 100 })} /></label>
      <div className="box-model-presets" role="group" aria-label="Положение лотка">{[[0,"Закрыть"],[.5,"Наполовину"],[1,"Выдвинуть"]].map(([value,label]) => <button key={label} type="button" onClick={() => animateTo({ ...view, opening: Number(value) })} aria-pressed={Math.abs(view.opening - Number(value)) < .02}>{label}</button>)}</div>
      <div className="box-model-zones" role="group" aria-label="Где будет ваша реклама">{zones.map((item,index) => <button key={item.title} type="button" aria-pressed={zone === index} onClick={() => selectZone(index)}><span>{index + 1}</span>{item.title}</button>)}</div>
      <div className="box-model-explanation" aria-live="polite"><strong>{zones[zone].title}</strong><p>{zones[zone].text}</p></div>
      <div className="box-model-foot"><span>Демонстрационный макет по фото образца</span><button type="button" onClick={onShowPhotos}>Фото образца ↗</button></div>
    </div>
  </section>;
}
