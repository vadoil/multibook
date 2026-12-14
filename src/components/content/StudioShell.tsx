import Link from "next/link";
import type { ContentItem } from "@/db/schema";
import { mediaFor } from "@/lib/studio-media";
import { weekKey } from "@/lib/studio";
import { StudioMenu } from "./StudioMenu";

export function stage(c: ContentItem) {
  if (c.data.studio?.pending) return "agent";
  if (c.status === "approved" || c.status === "published") return c.status;
  if (c.data.studio?.mode === "story" && !mediaFor(c)) return "film";
  return c.status;
}

const groups: readonly (readonly [string, ...(readonly [string, string, string])[]])[] = [
  [
    "Редакция",
    ["now", "Сейчас", "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
    ["ideas", "Темы и сюжеты", "M9 18h6M10 21h4M9 15c0-3-4-3-4-7a7 7 0 0 1 14 0c0 4-4 4-4 7z"],
    ["board", "Производство", "M4 4h4v15H4zM10 4h4v9h-4zM16 4h4v12h-4z"],
    ["waiting", "У агента", "M3 5h18v14H3zM7 9l3 3-3 3m6 0h4"],
    ["film", "Нужен монтаж", "M2 5h14v14H2zM16 10l6-4v12l-6-4z"],
    ["review", "На проверке", "M21 12a9 9 0 1 1-4-7M8 11l4 4 9-10"],
  ],
  [
    "Выпуск",
    ["preview", "Предпросмотр", "M2 12Q12-4 22 12Q12 28 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0"],
    ["plan", "План выпуска", "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18"],
    ["approved", "К выпуску", "M3 12l5 5L20 5m-8 12 9-9"],
    ["published", "Опубликовано", "M4 9v12h16V9M2 4h20v5H2zM9 13h6"],
    ["weekly", "Статья недели", "M5 2h10l4 4v16H5zM9 10h6m-6 4h6m-6 4h4"],
  ],
  [
    "База редакции",
    ["reels", "Рилсы и хуки", "M3 8h18v13H3zM3 8 2 4l18-3 1 4M8 3l3 4m4-5 3 4M10 12l5 3-5 3z"],
    ["competitors", "Конкуренты", "M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0m-2 4 7 7"],
    ["formats", "Форматы", "M3 4h9v16H3zM15 4h6v7h-6zM15 14h6v6h-6z"],
    ["rules", "Стиль и правила", "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15"],
    ["stats", "Итоги", "M4 20V9m7 11V3m7 17v-7M2 21h20"],
  ],
] as const;
const entries = groups.flatMap(([, ...links]) => links);
export const titleOf = (key: string) => entries.find(([k]) => k === key)?.[1] ?? "Сейчас";
const root = "/admin/content";

export function StudioShell({ items, view, children }: { items: ContentItem[]; view: string; children: React.ReactNode }) {
  const week = weekKey();
  const weekly = items.find((c) => c.data.studio?.week === week);
  const counts = { waiting: 0, film: 0, review: 0, approved: 0, published: 0 };
  for (const c of items) {
    const key = stage(c);
    if (key === "agent") counts.waiting++;
    else if (key === "film" || key === "review" || key === "approved" || key === "published") counts[key]++;
  }
  return (
    <div className="studio-shell">
      <StudioMenu key={view} title={view === "new" ? "Новая тема" : view === "draft" ? "Черновик" : titleOf(view)}>
        <Link className="studio-brand" href={root}>
          <img src="/editorial/studio.svg" alt="Multibook" />
          <span>Контент-завод</span>
        </Link>
        <Link className="studio-add" aria-current={view === "new" ? "page" : undefined} href={root + "?view=new#new"}>
          ＋ Новая тема
        </Link>
        {groups.map(([group, ...links]) => (
          <div className="studio-group" key={group}>
            <span>{group}</span>
            {links.map(([key, name, path]) => (
              <Link
                key={key}
                aria-current={(view === "draft" ? "board" : view) === key ? "page" : undefined}
                href={
                  key === "weekly"
                    ? weekly
                      ? root + "/" + weekly.id
                      : root + "?kind=article#new"
                    : root + "?view=" + key + "#studio-top"
                }
              >
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                >
                  <path d={path} />
                </svg>
                {name}
                {key === "reels" && <span className="reels-menu-new">★ Новое</span>}
                {key in counts && <b>{counts[key as keyof typeof counts]}</b>}
              </Link>
            ))}
          </div>
        ))}
      </StudioMenu>
      <div className="studio-work" id="studio-top">
        {children}
      </div>
    </div>
  );
}
