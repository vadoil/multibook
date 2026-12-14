"use client";

import Link from "next/link";
import { useState } from "react";
import { hookGroups, matchesHook, matchesReel, reels, groupOf, reelAssignment, OPENING_LABELS,
  type Reel, type Opening, type ReelFilter } from "@/lib/reel-library";

function NewBadge() { return <span className="reels-new">★ Новое</span>; }

function ReelCard({ reel, selected, onSelect }: { reel: Reel; selected: Opening; onSelect: (v: Opening) => void }) {
  const [notice, setNotice] = useState("");
  const assignment = reelAssignment(reel, selected);
  return (
    <article className="reels-card" id={reel.id} aria-labelledby={reel.id + "-title"}>
      <header>
        <div className="reels-meta"><NewBadge /><span>{reel.id} · № {groupOf(reel)}</span><span>{reel.track}</span></div>
        <h2 id={reel.id + "-title"}>{reel.title}</h2>
        <p className="reels-profession">{reel.topic}</p>
        <p className="reels-method">{reel.method}</p>
      </header>
      <fieldset className="reels-openings">
        <legend>Выберите начало · первые 2 секунды</legend>
        {reel.starts.map((start, i) => (
          <label key={i} className="reels-opening" data-selected={selected === i}>
            <input type="radio" name={reel.id + "-opening"} value={OPENING_LABELS[i]} checked={selected === i}
              onChange={() => { setNotice(""); onSelect(i as Opening); }} />
            <span className="reels-opening-head"><b>{OPENING_LABELS[i]}</b><NewBadge /><span aria-hidden="true">{selected === i ? "●" : "○"}</span></span>
            <span className="reels-frame"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 8h18v13H3zM3 8l-1-4 18-3 1 4zM7 3l3 4m4-5 3 4M8 13h8" /></svg><small>Первый кадр · план съёмки</small><span>{start.frame}</span></span>
            <span className="reels-line"><small>Реплика</small>«{start.line}»</span>
          </label>
        ))}
      </fieldset>
      <div className="reels-script">
        <div><span className="reels-time">2–10 с</span><h3>Действие</h3><p>{reel.middle}</p></div>
        <div><span className="reels-time">10–16 с</span><h3>Развязка</h3><p>{reel.end}</p></div>
      </div>
      <div className="reels-shoot"><h3>Что снять</h3><p>{reel.check}</p><small>{reel.track === "Витрина" ? "Одна настоящая модель во всех планах. Состав и наличие сверяем после выбора." : "Демо или согласованный образец. Тираж, сроки и стоимость — после расчёта."}</small></div>
      <div className="reels-caption"><h3>Призыв в подпись</h3><p>{reel.cta}</p><small>{reel.track === "Витрина" ? "Переход в карточку выбранной модели" : "Переход к расчёту тиража"}</small></div>
      <details className="reels-presets"><summary>Приёмы и пресеты Artlist ({reel.presets.length})</summary>
        <p>Ориентиры для монтажа. Открытие ссылки не запускает сервис.</p>
        {reel.presets.map((p) => <a key={p.url + p.name} href={p.url} target="_blank" rel="noopener noreferrer">{p.name}{p.category ? " · раздел" : ""} ↗</a>)}
      </details>
      <footer>
        <Link className="cf-primary" href={`?view=new&kind=story&reel=${reel.id}&opening=${OPENING_LABELS[selected]}#new`}>Взять в работу</Link>
        <button type="button" className="cf-ghost" onClick={async () => {
          try { await navigator.clipboard.writeText(assignment.copy); setNotice(`Задание ${reel.id}, вариант ${OPENING_LABELS[selected]} скопировано`); }
          catch { setNotice("Не удалось скопировать. Откройте текст задания ниже и выделите его."); }
        }}>Скопировать задание</button>
        <span className="reels-notice" role="status">{notice}</span>
      </footer>
      <details className="reels-assignment"><summary>Текст задания · {OPENING_LABELS[selected]}</summary><pre>{assignment.copy}</pre></details>
    </article>
  );
}

export function ReelLibrary() {
  const [filter, setFilter] = useState<ReelFilter>("new");
  const [query, setQuery] = useState("");
  const [choices, setChoices] = useState<Record<string, Opening>>({});
  const found = reels.filter((r) => matchesReel(r, filter, query));
  const old = filter === "all" ? hookGroups.filter(([id]) => Number(id) <= 63).filter((row) => matchesHook(row, query)) : [];
  return (
    <section className="reels-library" aria-label="Рилсы и хуки">
      <div className="reels-intro"><div><NewBadge /><p>15 сюжетов для Мультибука. Три начала, один поворот и живая реплика — как в выпуске № 11.</p><small>Это задания на съёмку. Выберите начало, затем модель блокнота в форме.</small></div><div className="reels-format" aria-label="Формат съёмки"><svg viewBox="0 0 36 52" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="4" y="2" width="28" height="48" rx="5"/><path d="m14 19 11 7-11 7zM14 7h8M15 45h6"/></svg><span>9:16<small>16–25 секунд</small></span></div></div>
      <div className="reels-tools">
        <div className="reels-filters" role="group" aria-label="Подборка сюжетов">
          {([["new", "★ Новое"], ["all", "Все"], ["retail", "Витрина"], ["business", "Тираж"]] as const).map(([v, label]) =>
            <button type="button" key={v} aria-pressed={filter === v} onClick={() => setFilter(v)}>{label}</button>)}
        </div>
        <label className="reels-search"><span>Найти сюжет</span><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Фраза, профессия или приём…" /></label>
      </div>
      <p className="reels-count" role="status">{found.length} сюжетов · {found.length * 3} начал{filter === "all" ? ` · ${old.length} прежних групп` : ""}</p>
      <div className="reels-list">{found.map((r) => <ReelCard key={r.id} reel={r} selected={choices[r.id] ?? 0} onSelect={(v) => setChoices((c) => ({ ...c, [r.id]: v }))} />)}</div>
      {old.length > 0 && <section className="reels-originals" aria-label="Исходные группы хуков"><h2>База хуков · № 1–63</h2><p>Общие приёмы. Сохранили исходные номера; истории для них пишет редактор.</p>{old.map(([id, title, instruction, condition]) => <details key={id} data-hook-group={id}><summary>№ {id} · {title}</summary><p>{instruction}</p>{condition !== "—" && <p>{condition}</p>}<Link className="cf-ghost" href={`?view=new&kind=story&idea=${encodeURIComponent(`Группа № ${id} · ${title}. ${instruction} ${condition === "—" ? "" : condition}`)}#new`}>Открыть форму story</Link></details>)}</section>}
      {!found.length && !old.length && <div className="reels-empty"><h2>Такой сюжет пока не нашли</h2><p>Попробуйте «архитектор», «лист» или «перемотка».</p><button className="cf-ghost" type="button" onClick={() => { setQuery(""); setFilter("new"); }}>Сбросить поиск</button></div>}
    </section>
  );
}
