import { projectPage } from "@scholarkit/account-menu/addresses";
import type { SaveAnswer, WorkApp } from "./server";

/** The same in every language. */
export const APP_NAMES: Record<WorkApp, string> = {
  cursive: "Cursive",
  polemic: "Polemic",
  binder: "Binder",
};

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
