"use client";
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useModelView } from "../design/useModelView";
import { FlyerEditor, useBoxFlyer } from "./BoxFlyer";
import { BoxParts } from "./BoxPoster";
import { boxCamera } from "./boxCamera";
import "./box-model.css";

const INITIAL = { pitch: -30, yaw: -40, opening: .68 };
const FLYER_VIEW = { pitch: -64, yaw: -9, opening: 1 };
const zones = [
  { title: "На футляре", text: "Логотип и графику видно ещё до того, как клиент откроет коробку.", pitch: -52, yaw: -19, opening: .2 },
  { title: "Сбоку", text: "Короткую надпись можно прочитать, даже когда коробки стоят в ряд.", pitch: -14, yaw: -8, opening: .5 },
  { title: "Внутри", text: "Здесь можно напечатать предложение, ссылку или QR-код для перехода на сайт.", pitch: -50, yaw: -24, opening: 1 },
];
const presets = [[0, "Закрыть"], [.5, "Наполовину"], [1, "Выдвинуть"]] as const;

// Example print artwork only. The sample mode uses the original photographic textures.
function PrintMark() {
  return (
    <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="5" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map(i => <rect key={i} x="10" y="23" width="80" height="54" rx="8" transform={`rotate(${i * 13 - 32} 50 50)`} />)}
    </svg>
  );
}

export function BoxModelViewer({ onShowPhotos, children, poster }: {
  onShowPhotos: () => void;
  children: ReactNode;
  poster?: boolean;
}) {
  const panel = useRef<HTMLElement>(null);
  const [sample, setSample] = useState(true);
  const [zone, setZone] = useState(0);
  const { view, stage, size, dragging, handlers, animateTo, update, reset } = useModelView(sample ? INITIAL : FLYER_VIEW);
  const flyer = useBoxFlyer();
  const id = useId();

  // On short phones the file picker can leave the artwork behind the fixed action bar.
  useLayoutEffect(() => {
    const model = stage.current;
    if (sample || !model || !window.matchMedia("(max-width: 760px)").matches) return;
    model.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [sample, flyer.artwork.src, stage]);

  function selectMode(nextSample: boolean) {
    if (sample === nextSample) return;
    setSample(nextSample);
    setZone(nextSample ? 0 : 2);
    animateTo(nextSample ? INITIAL : FLYER_VIEW);
  }

  // Extend the tray further for the leaflet so that the sleeve clears the artwork.
  const offset = view.opening * (sample ? 224 : 288);
  const camera = boxCamera(view, size.width, size.height, offset);
  const radians = Math.PI / 180;
  const frontVisible = Math.cos(view.yaw * radians) * Math.cos(view.pitch * radians) > .12;
  const positions = [
    { point: [-83 - offset / 2, -70, -44] as [number, number, number], visible: view.pitch < -8 },
    { point: [98 - offset / 2, 0, 95] as [number, number, number], visible: frontVisible },
    { point: [112 + offset / 2, -40, -87] as [number, number, number], visible: Math.abs(Math.sin(view.yaw * radians)) < .83 && frontVisible && view.pitch < -24 && view.opening > .44 },
  ];
  const zoneText = (index: number) => !sample && index === 2
    ? "Так будет выглядеть ваша визитка в открытом лотке."
    : zones[index].text;
  const selectZone = (index: number) => {
    setZone(index);
    const { pitch, yaw, opening } = !sample && index === 2 ? FLYER_VIEW : zones[index];
    animateTo({ pitch, yaw, opening });
  };
  function inspect(part: "sleeve" | "tray" | "card") {
    const target = part === "sleeve" ? 0 : 2;
    setSample(part !== "card");
    setZone(target);
    animateTo(part === "card" ? FLYER_VIEW : zones[target]);
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "start" });
    });
  }

  return <>
    {poster && <BoxParts onInspect={inspect} />}
    {children}
    <section ref={panel} tabIndex={-1} className="box-model" aria-label="Интерактивная модель рекламной коробки" data-print={sample ? "sample" : "concept"}>
      <div className="box-model-heading">
        <div className="box-model-print" role="group" aria-label="Оформление коробки">
          <button type="button" aria-pressed={sample} onClick={() => selectMode(true)}>Образец</button>
          <button type="button" aria-pressed={!sample} onClick={() => selectMode(false)}>Макет</button>
        </div>
        <button type="button" className="box-show-photos" onClick={onShowPhotos}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m5 20 9-9 7 7"/>
          </svg>
          Фото образца
        </button>
        <button type="button" className="box-reset" onClick={() => { setZone(sample ? 0 : 2); reset(); }} aria-label="Сбросить положение коробки">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 10a8 8 0 1 1 1 6M4 4v6h6" />
          </svg>
        </button>
      </div>
      {!sample && <FlyerEditor flyer={flyer} onPreview={() => selectZone(2)} />}
      <div ref={stage} className="box-model-stage" tabIndex={0} role="group"
        aria-label="Объёмный макет коробки. Перетаскивайте мышью или используйте стрелки. Пробел открывает и закрывает лоток."
        {...handlers} data-dragging={dragging || undefined} data-opening={view.opening.toFixed(3)} data-yaw={view.yaw.toFixed(1)}
        onKeyDown={event => {
          handlers.onKeyDown(event);
          if (event.key === "Home" && event.defaultPrevented) setZone(sample ? 0 : 2);
        }}>
        <div className="box-model-ground" aria-hidden="true" style={{ top: camera.shadowTop }} />
        <div className="box-camera" aria-hidden="true" style={{ transform: `translate(${camera.x}px,${camera.y}px)` }}>
          <div className="box-model-world" style={{ transform: `scale3d(${camera.scale},${camera.scale},${camera.scale})` }}>
            <div className="box-model-rotor" style={{ transform: `rotateX(${view.pitch}deg) rotateY(${view.yaw}deg)` }}>
              <div className="box-model-assembly" style={{ transform: `translateX(${-offset / 2}px)` }}>
                <div className="bm-tray" style={{ transform: `translate3d(${offset}px,3px,0)` }}>
                  <div className="bm-plane bm-tray-front">{!sample && <PrintMark />}</div><div className="bm-plane bm-tray-front-inner" />
                  <div className="bm-plane bm-tray-back" /><div className="bm-plane bm-tray-message" />
                  <div className="bm-plane bm-tray-left" /><div className="bm-plane bm-tray-left-inner" />
                  <div className="bm-plane bm-tray-right" /><div className="bm-plane bm-tray-right-inner" />
                  <div className="bm-plane bm-tray-bottom" /><div className="bm-plane bm-tray-floor" />
                  <div className="bm-card-stack">
                    {sample ? <><span>Визитки<br />вашей компании</span><PrintMark /></> : (
                      <img className="bm-flyer" src={flyer.artwork.src} alt="" style={{ objectFit: flyer.artwork.fit }} />
                    )}
                  </div>
                </div>
                <div className="bm-sleeve">
                  <div className="bm-plane bm-sleeve-top">{!sample && <PrintMark />}</div><div className="bm-plane bm-sleeve-top-inner" />
                  <div className="bm-plane bm-sleeve-front">{!sample && <span>Ваш<br />бренд</span>}</div><div className="bm-plane bm-sleeve-front-inner" />
                  <div className="bm-plane bm-sleeve-back" /><div className="bm-plane bm-sleeve-back-inner" />
                  <div className="bm-plane bm-sleeve-bottom" /><div className="bm-plane bm-sleeve-bottom-inner" />
                  <div className="bm-plane bm-sleeve-rim bm-sleeve-rim-left" /><div className="bm-plane bm-sleeve-rim bm-sleeve-rim-right" />
                </div>
              </div>
            </div>
          </div>
        </div>
        {positions.map(({ point, visible }, index) => {
          const p = camera.marker(point);
          if (!visible || p.left < 22 || p.left > size.width - 22 || p.top < 22 || p.top > size.height - 22) return null;
          return (
            <button key={index} type="button" className="box-model-hotspot" style={p}
              aria-label={`Зона рекламы: ${zones[index].title}`} aria-pressed={zone === index} onClick={() => selectZone(index)}>
              <span>{index + 1}</span>
            </button>
          );
        })}
      </div>
      <div className="box-model-controls">
        <div className="box-model-caption">
          <span>
            <svg viewBox="0 0 28 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M17 15c7-.6 10-2.6 10-5s-6-5-13-5S1 7 1 10s5 5 11 5m-3-3 3 3-3 3"/>
            </svg>
            Потяните, чтобы повернуть
          </span>
          <label htmlFor={id}>Лоток <output htmlFor={id}>{Math.round(view.opening * 100)}%</output></label>
        </div>
        <input id={id} type="range" min={0} max={100} aria-label="Выдвинуть лоток"
          value={Math.round(view.opening * 100)} onChange={event => update({ opening: Number(event.target.value) / 100 })} />
        <div className="box-model-presets" role="group" aria-label="Положение лотка">
          {presets.map(([value, label]) => (
            <button key={label} type="button" onClick={() => animateTo({ ...view, opening: value })}
              aria-pressed={Math.abs(view.opening - value) < .02}>{label}</button>
          ))}
        </div>
      </div>
    </section>
    <div className="box-zone-strip">
      <div className="box-model-zones" role="group" aria-label="Где будет ваша реклама">
        {zones.map((item, index) => (
          <button key={item.title} type="button" aria-pressed={zone === index}
            aria-label={`${index + 1} ${item.title}`} onClick={() => selectZone(index)}>
            <span className="box-zone-number">{index + 1}</span>
            <span className="box-zone-label">{item.title}</span>
            <span className="box-zone-text">{zoneText(index)}</span>
          </button>
        ))}
      </div>
      <p className="box-model-explanation" aria-live="polite">{zoneText(zone)}</p>
    </div>
  </>;
}
