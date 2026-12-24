import { projectPage } from "@scholarkit/account-menu/addresses";
import type { Place, SaveAnswer, WorkApp } from "./server";

/** The same in every language. */
export const APP_NAMES: Record<WorkApp, string> = {
  cursive: "Cursive",
  polemic: "Polemic",
  binder: "Binder",
};

/** Makes a place of what was kept in the browser; null when that is none. */
export function readPlace(value: unknown): Place | null {
  const { project, path, version } = (value ?? {}) as Partial<Place>;
  if (!project || !(project.app in APP_NAMES)) return null;
  const { id, name, app } = project;
  if (![id, name, path, version].every((text) => typeof text === "string")) return null;
  return { project: { id, name, app }, path: path!, version: version! };
}

/** The place of a document that has more pictures than one. */
export interface PartPlace extends Place {
  /** Which of them was saved, such as the parse tree or the rules. */
  part: string;
}

export function readPartPlace(value: unknown): PartPlace | null {
  const place = readPlace(value);
  const { part } = (value ?? {}) as { part?: unknown };
  return place && { ...place, part: String(part ?? "") };
}

/** Where saved work shows in its project: the page or the item, else the project itself. */
export function addressOf({ project, page, item }: SaveAnswer): string {
  const address = projectPage(project.app, project.id);
  if (page) return `${address}?page=${encodeURIComponent(page.path)}`;
  if (item) return `${address}?item=${encodeURIComponent(item.path)}`;
  return address;
}

/** `ends-in-01`: how the server names a figure (`slugOf` in apps/api/src/project-files.ts). */
export function slugOf(name: string, fallback: string): string {
  return (
    name
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60)
      .replace(/-+$/, "") || fallback
  );
}

const LAST = "project-files.last";

/** The project saved to last, so the dialog opens on it. */
export function lastProject(): string | null {
  try {
    return localStorage.getItem(LAST);
  } catch {
    return null;
  }
}

export function keepLastProject(id: string) {
  try {
    localStorage.setItem(LAST, id);
  } catch {
    // Storage is off in this browser: the dialog opens on the newest project.
  }
}
