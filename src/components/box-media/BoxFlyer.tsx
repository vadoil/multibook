"use client";

import { useEffect, useId, useRef, useState } from "react";
import "./box-flyer.css";

// Five image pixels per CSS unit of the 286 × 170 card stack.
const EXAMPLE = "/box-media/flyer-1430x850.png";
const WIDTH = 1430, HEIGHT = 850;
const SIZE = `${WIDTH} × ${HEIGHT} пикселей`;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

type Upload = { url: string; width: number; height: number };
type Flyer = { src: string; fit: "contain" | "cover" };

export function useBoxFlyer() {
  const [upload, setUpload] = useState<Upload | null>(null);
  const [fill, setFill] = useState(false);

  useEffect(() => {
    if (upload) return () => URL.revokeObjectURL(upload.url);
  }, [upload]);

  const artwork: Flyer = { src: upload?.url ?? EXAMPLE, fit: fill ? "cover" : "contain" };
  return { artwork, upload, setUpload, setFill };
}

export function FlyerEditor({ flyer, onPreview }: {
  flyer: ReturnType<typeof useBoxFlyer>;
  onPreview: () => void;
}) {
  const { artwork, upload, setUpload, setFill } = flyer;
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef(0);
  const help = useId();
  const title = upload ? "Ваша листовка" : "Пример листовки";
  const wrongRatio = upload && upload.width * HEIGHT !== upload.height * WIDTH;

  // A late decode must not replace a more recent selection or a restored example.
  useEffect(() => () => { request.current++; }, []);

  function apply(next: Upload | null) {
    setFill(false);
    setUpload(next);
    setError("");
    onPreview();
  }

  async function load(file: File) {
    const current = ++request.current;
    if (!TYPES.includes(file.type)) return setError("Выберите изображение в формате JPG, PNG или WebP.");
    if (file.size > 10 * 1024 * 1024) return setError("Размер файла превышает 10 МБ. Выберите файл поменьше.");
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      URL.revokeObjectURL(url);
      if (current === request.current) setError("Не удалось открыть изображение. Попробуйте другой файл.");
      return;
    }
    if (current !== request.current) return URL.revokeObjectURL(url);
    apply({ url, width: image.naturalWidth, height: image.naturalHeight });
  }

  return (
    <div className="box-flyer">
      <div className="box-flyer-row">
        <button type="button" className="box-flyer-view" aria-haspopup="dialog"
          aria-label={`${title}. Смотреть крупно`} onClick={() => dialog.current?.showModal()}>
          <span>
            <img src={artwork.src} alt="" style={{ objectFit: artwork.fit }} />
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="10" cy="10" r="6.5" /><path d="m15 15 6 6M10 7v6m-3-3h6" />
            </svg>
          </span>
          <span>{title}<small>Смотреть крупно</small></span>
        </button>
        <input ref={input} hidden type="file" accept={TYPES.join(",")} aria-label="Файл листовки"
          onChange={event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void load(file);
          }} />
        <button type="button" className="box-upload" aria-describedby={help}
          aria-label={upload ? "Заменить листовку" : "Загрузить листовку"} onClick={() => input.current?.click()}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" aria-hidden="true">
            <path d="M12 16V3m-5 5 5-5 5 5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4" />
          </svg>
          {upload ? "Заменить" : "Загрузить"}<span> листовку</span>
        </button>
      </div>
      <p className="box-flyer-help" id={help}>
        Для примерки <strong>{SIZE}</strong> · JPG, PNG или WebP до 10 МБ. Файл остаётся в браузере.
      </p>
      {error && <p className="box-flyer-error" role="alert">{error}</p>}
      {upload && <div className="box-flyer-options">
        <p role="status">Ваш файл — {upload.width} × {upload.height} пикселей.
          {wrongRatio && (artwork.fit === "contain" ? " Останутся белые поля." : " Края изображения обрежутся.")}
        </p>
        {wrongRatio && <div className="box-model-print" role="group" aria-label="Как разместить изображение">
          <button type="button" aria-pressed={artwork.fit === "contain"} onClick={() => setFill(false)}>Целиком</button>
          <button type="button" aria-pressed={artwork.fit === "cover"} onClick={() => setFill(true)}>Заполнить</button>
        </div>}
        <button type="button" className="box-flyer-restore" onClick={() => { request.current++; apply(null); }}>
          Вернуть пример
        </button>
      </div>}
      <dialog ref={dialog} className="box-lightbox box-flyer-dialog" aria-label={title}>
        <div>
          <strong>{title}</strong>
          <button type="button" className="box-lightbox-close" onClick={() => dialog.current?.close()}>Закрыть ×</button>
        </div>
        <figure>
          <img src={artwork.src} alt={upload ? "Загруженное изображение на листовке" : "Блокноты с вашим логотипом. Ежедневник «Красные кони» и QR-код портфолио Multibook."}
            style={{ objectFit: artwork.fit }} />
        </figure>
        <div>
          <span>{SIZE}</span>
          {!upload && <a href={EXAMPLE} download="multibook-1430x850.png">Скачать пример ↓</a>}
        </div>
      </dialog>
    </div>
  );
}
