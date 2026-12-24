import { useSyncExternalStore } from "react";
import { fromLink, readDoc, type Doc } from "@scholarkit/automata";
import type { Place } from "@scholarkit/project-files";

/** Where a document is in a project, for someone who saved it there or opened it from there. */
export interface Home extends Place {
  /** Which of the document's pictures was saved, such as the parse tree or the rules. */
  part: number;
  /** What the document was then, to see whether it changed since. */
  mark: string;
}

/**
 * The open documents, kept in this browser. Closing the page and coming back shows them as they
 * were. The ones saved to a project are here too, with their place in it.
 */
export interface Shelf {
  docs: Doc[];
  /** The one on screen; null is the page to start something new. */
  open: string | null;
  homes: Readonly<Record<string, Home>>;
}

interface History {
  past: Doc[];
  future: Doc[];
  /** Changes with the same key are one step back, such as a drag or typing in a field. */
  key: string | undefined;
}

const STORAGE_KEY = "automata.documents";
const MOST_STEPS = 200;

const listeners = new Set<() => void>();
const histories = new Map<string, History>();
let shelf: Shelf = readShelf(kept());
let unsaved: number | undefined;
let onSaveFailed: () => void = () => {};

function kept(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage is off in this browser: it works until the page closes.
    return null;
  }
}

function readShelf(text: string | null): Shelf {
  let value: unknown;
  try {
    value = JSON.parse(text ?? "null");
  } catch {
    value = null;
  }
  const { docs, open, homes } = (value ?? {}) as Record<string, unknown>;
  const found = (Array.isArray(docs) ? docs : []).map(readDoc);
  const shown = typeof open === "number" ? found[open] : null;
  const kept: Record<string, Home> = {};
  found.forEach((doc, i) => {
    const at = Array.isArray(homes) ? readHome(homes[i]) : null;
    if (doc && at) kept[doc.id] = at;
  });
  return {
    docs: found.filter((doc) => doc !== null),
    open: shown?.id ?? null,
    homes: kept,
  };
}

function readHome(value: unknown): Home | null {
  const { project, path, version, part, mark } = (value ?? {}) as Partial<Home>;
  const texts = [project?.id, project?.name, project?.app, path, version, mark];
  if (!project || !texts.every((text) => typeof text === "string")) return null;
  if (!/^(?:cursive|polemic|binder)$/.test(project.app)) return null;
  return { ...(value as Home), part: typeof part === "number" ? part : 0 };
}

/** A short mark of what a document is, apart from its id. */
function markOf(doc: Doc): string {
  // FNV-1a: only a change has to show, nobody has to be kept from faking one.
  let hash = 0x811c9dc5;
  // Read as it will be after a reload, which can put its fields in another order.
  const text = JSON.stringify({ ...readDoc(doc), id: "" });
  for (let i = 0; i < text.length; i++)
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return `${text.length}-${(hash >>> 0).toString(36)}`;
}

function save() {
  window.clearTimeout(unsaved);
  unsaved = undefined;
  const open = shelf.docs.findIndex((doc) => doc.id === shelf.open);
  try {
    const homes = shelf.docs.map(({ id }) => shelf.homes[id] ?? null);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ docs: shelf.docs, open, homes }),
    );
  } catch {
    onSaveFailed();
  }
}

function set(next: Shelf) {
  shelf = next;
  unsaved ??= window.setTimeout(save, 400);
  for (const listener of listeners) listener();
}

/** Keeps the documents, and calls back when the browser refuses to. */
export function startSaving(failed: () => void): () => void {
  onSaveFailed = failed;
  const now = () => {
    if (unsaved !== undefined) save();
  };
  // Another tab of the browser changed them: take those over, unless this one is in use.
  const other = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY || document.visibilityState === "visible") return;
    shelf = readShelf(event.newValue);
    histories.clear();
    for (const listener of listeners) listener();
  };
  window.addEventListener("pagehide", now);
  document.addEventListener("visibilitychange", now);
  window.addEventListener("storage", other);
  return () => {
    window.removeEventListener("pagehide", now);
    document.removeEventListener("visibilitychange", now);
    window.removeEventListener("storage", other);
  };
}

export function useShelf(): Shelf {
  return useSyncExternalStore(subscribe, () => shelf);
}

export const shelfNow = () => shelf;

export const home = (id: string): Home | undefined => shelf.homes[id];

/** Whether a document changed after it was saved to its project. */
export const isChanged = (doc: Doc): boolean => {
  const at = home(doc.id);
  return at !== undefined && at.mark !== markOf(doc);
};

export const setHome = (doc: Doc, at: Omit<Home, "mark">) =>
  set({ ...shelf, homes: { ...shelf.homes, [doc.id]: { ...at, mark: markOf(doc) } } });

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const show = (id: string | null) => set({ ...shelf, open: id });

/** Adds a document after the one on screen, and shows it. */
export function add(doc: Doc) {
  const at = shelf.docs.findIndex(({ id }) => id === shelf.open);
  const docs = [...shelf.docs];
  docs.splice(at < 0 ? docs.length : at + 1, 0, doc);
  set({ ...shelf, docs, open: doc.id });
}

/** Closes a document, which is also where it was kept. Returns how to get it back. */
export function close(id: string): () => void {
  const before = shelf;
  const at = shelf.docs.findIndex((doc) => doc.id === id);
  const closed = shelf.docs[at];
  const docs = shelf.docs.filter((doc) => doc.id !== id);
  const next = docs[Math.min(at, docs.length - 1)]?.id ?? null;
  // Its place in a project stays known, for when it comes back.
  set({ ...shelf, docs, open: shelf.open === id ? next : shelf.open });
  return () => {
    const back = [...shelf.docs];
    back.splice(Math.min(at, back.length), 0, closed);
    set({ ...shelf, docs: back, open: before.open });
  };
}

export function change(doc: Doc, key?: string) {
  const before = shelf.docs.find(({ id }) => id === doc.id);
  if (!before || before === doc) return;
  const history = histories.get(doc.id) ?? { past: [], future: [], key: undefined };
  const merged = key !== undefined && history.key === key;
  histories.set(doc.id, {
    past: merged ? history.past : [...history.past, before].slice(-MOST_STEPS),
    future: [],
    key,
  });
  replace(doc);
}

/** Changes a document without a step to undo: for what it shows rather than what it is. */
export const replace = (doc: Doc) =>
  set({ ...shelf, docs: shelf.docs.map((old) => (old.id === doc.id ? doc : old)) });

export const canUndo = (id: string) => (histories.get(id)?.past.length ?? 0) > 0;
export const canRedo = (id: string) => (histories.get(id)?.future.length ?? 0) > 0;

export function undo(id: string) {
  const history = histories.get(id);
  const now = shelf.docs.find((doc) => doc.id === id);
  const back = history?.past.at(-1);
  if (!history || !now || !back) return;
  histories.set(id, {
    past: history.past.slice(0, -1),
    future: [now, ...history.future],
    key: undefined,
  });
  replace(back);
}

export function redo(id: string) {
  const history = histories.get(id);
  const now = shelf.docs.find((doc) => doc.id === id);
  const [next, ...future] = history?.future ?? [];
  if (!history || !now || !next) return;
  histories.set(id, { past: [...history.past, now], future, key: undefined });
  replace(next);
}

const LINK = "#doc=";

export const linkTo = (packed: string) =>
  `${window.location.origin}${window.location.pathname}${LINK}${packed}`;

/** Keeps the documents right away, before the page is left. */
export const keepNow = () => save();

/** Opens the document in the page's address, if there is one. False when the link is broken. */
export function openLinked(): boolean {
  const { hash, pathname, search } = window.location;
  if (!hash.startsWith(LINK)) return true;
  const doc = fromLink(hash.slice(LINK.length));
  // The address goes back to normal: the document is in the browser now, and can change.
  window.history.replaceState(null, "", pathname + search);
  if (!doc) return false;
  const same = (a: Doc, b: Doc) =>
    JSON.stringify({ ...a, id: "" }) === JSON.stringify({ ...b, id: "" });
  const old = shelf.docs.find((other) => same(other, doc));
  if (old) show(old.id);
  else add(doc);
  return true;
}
