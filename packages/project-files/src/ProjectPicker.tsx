import { AppIcon } from "@scholarkit/account-menu";
import { formatDate, t } from "@scholarkit/i18n";
import { Check, Search } from "lucide-react";
import { useState } from "react";
import { APP_NAMES } from "./places";
import type { WorkApp } from "./server";

export interface Row {
  key: string;
  app: WorkApp;
  name: string;
  /** Before the date, under the name. */
  detail: string;
  updatedAt: string;
}

const APPS: WorkApp[] = ["cursive", "polemic", "binder"];

/** "today", "yesterday", else the day. */
function dayOf(iso: string): string {
  const date = new Date(iso);
  const day = (at: Date) => new Date(at.getFullYear(), at.getMonth(), at.getDate());
  const days = Math.round(
    (day(new Date()).getTime() - day(date).getTime()) / 86_400_000,
  );
  if (days <= 0) return t("today");
  if (days === 1) return t("yesterday");
  return formatDate(date, {
    day: "numeric",
    month: "long",
    ...(date.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }),
  });
}

/** A list to search and to narrow down to one app, with a check on the picked row. */
export function ProjectPicker<R extends Row>({
  rows,
  picked,
  onPick,
  label,
}: {
  rows: readonly R[];
  /** The picked row's key; without it a click is the whole choice. */
  picked?: string;
  onPick: (row: R) => void;
  /** What is searched, such as "Search your projects". */
  label: string;
}) {
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState<WorkApp | null>(null);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = rows.filter(
    ({ app, name, detail }) =>
      (!only || app === only) &&
      words.every((word) => `${name} ${detail}`.toLowerCase().includes(word)),
  );
  const apps = APPS.filter((app) => rows.some((row) => row.app === app));
  return (
    <div className="work-picker">
      <label className="work-search">
        <Search aria-hidden />
        <input
          type="search"
          placeholder={label}
          aria-label={label}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {apps.length > 1 && (
        <div className="work-apps" role="group" aria-label={t("App")}>
          {[null, ...apps].map((app) => (
            <button
              key={app ?? "all"}
              type="button"
              aria-pressed={only === app}
              onClick={() => setOnly(app)}
            >
              {app ? APP_NAMES[app] : t("All")}
            </button>
          ))}
        </div>
      )}
      <ul>
        {shown.map((row) => (
          <li key={row.key}>
            <button
              type="button"
              aria-pressed={picked === undefined ? undefined : row.key === picked}
              onClick={() => onPick(row)}
            >
              <AppIcon app={row.app} />
              <span>
                <b>{row.name}</b>
                <small>
                  {row.detail} · {dayOf(row.updatedAt)}
                </small>
              </span>
              {row.key === picked && <Check aria-hidden />}
            </button>
          </li>
        ))}
        {!shown.length && (
          <li className="work-none">
            {query
              ? t("Nothing matches “{query}”.", { query })
              : t("Nothing here yet.")}
          </li>
        )}
      </ul>
    </div>
  );
}
