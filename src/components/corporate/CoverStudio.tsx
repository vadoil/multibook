"use client";

import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import { StoreNavIcon } from "../store/StoreNavIcon";
import "./cover-studio.css";

type Placement = { fit: "cover" | "contain"; zoom: number; x: number; y: number };
type Design = Placement & { id: string; name: string; url: string; w: number; h: number };
type Cover = { id: string; name: string; note: string; src: string; dark?: boolean; zone: readonly [number, number, number, number] };
const covers: Cover[] = [
  { id: "jasmin", name: "Жасмин", note: "Экокожа · светлая поверхность", src: "/constructor-assets/covers/725412101973-front.webp", zone: [.15, .06, .77, .88] },
  { id: "black", name: "Чёрная", note: "Экокожа · гладкая сторона", src: "/constructor-assets/covers/258162974583-back.webp", dark: true, zone: [.15, .06, .77, .88] },
  { id: "persimmon", name: "Хурма", note: "Экозамша · свободная левая панель", src: "/constructor-assets/covers/651437072333-back.webp", zone: [.14, .06, .43, .88] },
];
const SAMPLE: Design = { id: "sample", name: "Пример: название компании", url: "/cover-studio/company-sample.svg", w: 1000, h: 600, fit: "contain", zoom: .9, x: 0, y: 0 };
const clamp = (n: number) => Math.min(1, Math.max(-1, n));
const imageFrom = (url: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image(); image.decoding = "async"; image.onload = () => resolve(image); image.onerror = () => reject(Error("Не удалось прочитать изображение. Попробуйте другой файл.")); image.src = url;
});

// The same physical image rectangle drives the preview, dragging and PNG export.
function geometry(cover: Cover, design: Design) {
  const w = 840 * cover.zone[2], h = 1140 * cover.zone[3];
  const fit = design.fit === "cover" ? Math.max(w / design.w, h / design.h) : Math.min(w / design.w, h / design.h);
  const iw = design.w * fit * design.zoom, ih = design.h * fit * design.zoom;
  const dx = Math.abs(iw - w) / 2, dy = Math.abs(ih - h) / 2;
  return { w, h, iw, ih, dx, dy, cx: w / 2 + design.x * dx, cy: h / 2 + design.y * dy };
}

export function CoverStudio() {
  const router = useRouter(), id = useId();
  const [coverIndex, setCover] = useState(0);
  const [designs, setDesigns] = useState<Design[]>([SAMPLE]);
  const [active, setActive] = useState("sample");
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState("");
  const urls = useRef(new Set<string>()), mounted = useRef(true);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number; x: number; y: number; panX: number; panY: number } | null>(null);
  const cover = covers[coverIndex], design = designs.find((d) => d.id === active) ?? designs[0];
  const g = geometry(cover, design);
  useEffect(() => {
    mounted.current = true;
    const objects = urls.current;
    return () => { mounted.current = false; objects.forEach((url) => URL.revokeObjectURL(url)); objects.clear(); };
  }, []);
  const edit = (values: Partial<Placement>) => setDesigns((items) => items.map((item) => item.id === design.id ? { ...item, ...values } : item));

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    const selectedFiles = Array.from(files);
    const existing = designs.filter((d) => d.id !== "sample"), space = 4 - existing.length;
    if (!space) { setNotice("Уже добавлены четыре варианта. Удалите один, чтобы загрузить новый."); return; }
    setBusy(true); setNotice("");
    const added: Design[] = [], failures: string[] = [];
    try {
      for (const file of selectedFiles.slice(0, space)) {
        let original = "";
        try {
          if (file.size > 8 * 1024 * 1024) throw Error(`${file.name}: размер больше 8 МБ.`);
          const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
          const png = bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71;
          const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
          const webp = String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
          if (!png && !jpeg && !webp) throw Error(`${file.name}: нужен PNG, JPG или WebP.`);
          original = URL.createObjectURL(file);
          const image = await imageFrom(original);
          if (image.naturalWidth * image.naturalHeight > 50_000_000) throw Error(`${file.name}: слишком большое разрешение. Сохраните уменьшенную копию.`);
          const k = Math.min(1, 2048 / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(image.naturalWidth * k)); canvas.height = Math.max(1, Math.round(image.naturalHeight * k));
          const context = canvas.getContext("2d"); if (!context) throw Error("Браузер не смог открыть редактор изображений.");
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, png ? "image/png" : "image/webp", .92));
          if (!blob) throw Error("Не удалось подготовить изображение.");
          if (!mounted.current) return;
          const url = URL.createObjectURL(blob); urls.current.add(url);
          added.push({ id: crypto.randomUUID(), name: file.name, url, w: canvas.width, h: canvas.height, fit: png ? "contain" : "cover", zoom: 1, x: 0, y: 0 });
        } catch (error) { failures.push(error instanceof Error ? error.message : "Не удалось прочитать файл."); }
        finally { if (original) URL.revokeObjectURL(original); }
      }
      if (!mounted.current) return;
      if (added.length) { setDesigns((items) => [...items.filter((d) => d.id !== "sample"), ...added].slice(0, 4)); setActive(added[0].id); }
      if (selectedFiles.length > space) failures.push("Можно примерить до четырёх изображений за раз.");
      setNotice(failures.join(" ") || `Добавлено вариантов: ${added.length}. Выберите изображение и расположите его на обложке.`);
    } finally { if (mounted.current) setBusy(false); }
  }

  function removeDesign() {
    const remaining = designs.filter((d) => d.id !== design.id);
    if (urls.current.has(design.url)) { URL.revokeObjectURL(design.url); urls.current.delete(design.url); }
    setDesigns(remaining.length ? remaining : [SAMPLE]); setActive(remaining[0]?.id ?? "sample"); setNotice("Вариант удалён.");
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.pointer !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    edit({ x: g.dx ? clamp(start.panX + (event.clientX - start.x) / rect.width * g.w / g.dx) : 0, y: g.dy ? clamp(start.panY + (event.clientY - start.y) / rect.height * g.h / g.dy) : 0 });
  }

  async function download() {
    const [base, image] = await Promise.all([imageFrom(cover.src), imageFrom(design.url)]);
    if (!mounted.current || !stage.current) return false;
    const canvas = document.createElement("canvas"); canvas.width = 840; canvas.height = 1260;
    const context = canvas.getContext("2d"); if (!context) throw Error("Не удалось сохранить примерку.");
    const palette = getComputedStyle(stage.current);
    context.fillStyle = palette.getPropertyValue("--color-stock").trim(); context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(base, 0, 0, 840, 1140);
    context.save(); context.beginPath(); context.rect(840 * cover.zone[0], 1140 * cover.zone[1], g.w, g.h); context.clip();
    if (design.id === "sample" && cover.dark) context.filter = "invert(1)";
    context.drawImage(image, 840 * cover.zone[0] + g.cx - g.iw / 2, 1140 * cover.zone[1] + g.cy - g.ih / 2, g.iw, g.ih); context.restore();
    context.fillStyle = palette.getPropertyValue("--color-press").trim(); context.font = "600 24px sans-serif"; context.fillText("Multibook · визуальная примерка", 30, 1182);
    context.font = "18px sans-serif"; context.fillText(`${cover.name}. Способ нанесения и цвет согласуем перед печатью.`, 30, 1216);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png")); if (!blob) throw Error("Не удалось сохранить PNG.");
    if (!mounted.current) return false;
    const url = URL.createObjectURL(blob), link = document.createElement("a"); link.href = url; link.download = `multibook-${cover.id}-примерка.png`; link.hidden = true; document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }

  async function save(quote: boolean) {
    setBusy(true); setNotice("");
    try {
      if (!await download() || !mounted.current) return;
      if (quote) {
        const summary = `Примерка обложки: ${cover.name} (${cover.note}). Макет: ${design.name.slice(0, 100)}. Размещение: ${design.fit === "cover" ? "заполнение области" : "целиком"}, масштаб ${Math.round(design.zoom * 100)}%. PNG с примеркой приложу к письму.`;
        try { sessionStorage.setItem("mb-cover-brief", summary); window.dispatchEvent(new Event("mb-cover-brief")); } catch { /* The PNG can be attached to a manually prepared letter. */ }
        router.push("/corporate#brief");
      } else setNotice("Примерка сохранена в PNG. Её можно приложить к письму о тираже.");
    } catch (error) { if (mounted.current) setNotice(error instanceof Error ? error.message : "Не удалось сохранить. Попробуйте ещё раз."); }
    finally { if (mounted.current) setBusy(false); }
  }

  return <section id="cover-studio" className="cover-studio" aria-labelledby={`${id}-heading`}>
    <header className="cover-studio-heading"><div><p className="gift-label">Ваш дизайн на реальной обложке</p><h2 id={`${id}-heading`}>Примерьте свой бренд</h2><p>Загрузите фото или логотип. Сравните варианты, выберите поверхность и сохраните примерку для расчёта тиража.</p></div><span className="cover-local-note"><StoreNavIcon kind="constructor"/>Файлы остаются в вашем браузере</span></header>
    <div className="cover-workbench">
      <div className="cover-visual" ref={stage}>
        <div className="cover-material-label"><span>Образец обложки</span><strong>{cover.name}</strong></div>
        <div className="cover-photo">
          <img className="cover-base" src={cover.src} alt={`${cover.name}: настоящая фотография обложки`} width={840} height={1140}/>
          <div className="cover-print-zone" data-cover-zone role="group" tabIndex={0} aria-label="Расположение макета. Используйте стрелки для перемещения" style={{left:`${cover.zone[0]*100}%`,top:`${cover.zone[1]*100}%`,width:`${cover.zone[2]*100}%`,height:`${cover.zone[3]*100}%`}}
            onPointerDown={(e) => {if(e.button !== 0)return;e.preventDefault();e.currentTarget.focus({preventScroll:true});e.currentTarget.setPointerCapture(e.pointerId);drag.current={pointer:e.pointerId,x:e.clientX,y:e.clientY,panX:design.x,panY:design.y};}}
            onPointerMove={move} onPointerUp={() => {drag.current=null;}} onPointerCancel={() => {drag.current=null;}}
            onKeyDown={(e) => {const step=e.shiftKey ? .15 : .05;if(e.key.startsWith("Arrow")){e.preventDefault();edit({x:clamp(design.x+(e.key==="ArrowRight"?step:e.key==="ArrowLeft"?-step:0)),y:clamp(design.y+(e.key==="ArrowDown"?step:e.key==="ArrowUp"?-step:0))});}else if(e.key==="Home"){e.preventDefault();edit({x:0,y:0});}}}>
            <img className="cover-art" draggable={false} src={design.url} alt={design.name} style={{width:`${g.iw/g.w*100}%`,height:`${g.ih/g.h*100}%`,left:`${g.cx/g.w*100}%`,top:`${g.cy/g.h*100}%`,filter:design.id==="sample"&&cover.dark?"invert(1)":undefined}}/>
          </div>
        </div>
        <p className="cover-move-hint">Перетаскивайте макет пальцем или мышью</p>
        <p className="cover-surface-note">{cover.note}. Дизайн помещается только на свободной поверхности, вдали от швов и клапана.</p>
      </div>
      <div className="cover-tools">
        <fieldset className="cover-materials"><legend>Выберите основу</legend>{covers.map((item,i)=><label key={item.id}><input type="radio" name={`${id}-material`} checked={coverIndex===i} onChange={()=>{setCover(i);setNotice("");}}/><img src={item.src} alt="" width={44} height={56}/><span><b>{item.name}</b><small>{item.note}</small></span><span aria-hidden="true">{coverIndex===i?"●":"○"}</span></label>)}</fieldset>
        <div className="cover-upload"><label className="cover-upload-button" htmlFor={`${id}-file`} aria-disabled={busy}><StoreNavIcon kind="constructor"/>{busy?"Готовим примерку…":"Загрузить фото или логотип"}</label><input id={`${id}-file`} className="cover-file" type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={busy} onChange={(e)=>{void addFiles(e.target.files);e.target.value="";}}/><p>До 4 вариантов · PNG, JPG, WebP · до 8 МБ каждый. Для логотипа подойдёт PNG с прозрачным фоном.</p></div>
        <fieldset className="cover-variants"><legend>Варианты макета</legend>{designs.map((item,i)=><label key={item.id}><input type="radio" name={`${id}-design`} checked={design.id===item.id} onChange={()=>{setActive(item.id);setNotice("");}}/><img src={item.url} alt="" width={44} height={44}/><span>{item.id==="sample"?"Пример с названием":`Вариант ${i+1}`}<small title={item.name}>{item.name}</small></span><span aria-hidden="true">{design.id===item.id?"●":"○"}</span></label>)}</fieldset>
        <fieldset className="cover-fit"><legend>Как разместить</legend>{([["cover","Заполнить область"],["contain","Целиком / логотип"]] as const).map(([v,label])=><label key={v}><input type="radio" name={`${id}-fit`} checked={design.fit===v} onChange={()=>edit({fit:v,zoom:1,x:0,y:0})}/>{label}</label>)}</fieldset>
        <div className="cover-sliders"><label htmlFor={`${id}-zoom`}>Масштаб <output htmlFor={`${id}-zoom`}>{Math.round(design.zoom*100)}%</output><input id={`${id}-zoom`} type="range" min={design.fit==="cover"?1:.25} max={3} step={.05} value={design.zoom} onChange={(e)=>edit({zoom:Number(e.target.value)})}/></label><label>По горизонтали<input type="range" min={-1} max={1} step={.02} value={design.x} onChange={(e)=>edit({x:Number(e.target.value)})}/></label><label>По вертикали<input type="range" min={-1} max={1} step={.02} value={design.y} onChange={(e)=>edit({y:Number(e.target.value)})}/></label></div>
        <div className="cover-edit-actions"><button type="button" onClick={()=>edit({x:0,y:0})}>По центру</button><button type="button" onClick={()=>edit({zoom:1,x:0,y:0})}>Сбросить размер</button>{design.id!=="sample"&&<button type="button" disabled={busy} onClick={removeDesign}>Удалить вариант</button>}</div>
        <p role="status" className="cover-notice">{notice}</p>
        <div className="cover-final-actions"><button type="button" className="gift-action" disabled={busy} onClick={()=>void save(true)}>Скачать и рассчитать тираж <span aria-hidden="true">→</span></button><button type="button" className="cover-download" disabled={busy} onClick={()=>void save(false)}>Только скачать PNG</button></div>
        <p className="cover-approval">Это визуальная примерка. Материал, способ нанесения и цветопробу согласуем перед печатью. В письмо перейдут параметры; скачанный PNG приложите отдельно.</p>
      </div>
    </div>
  </section>;
}
