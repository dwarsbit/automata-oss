import { useSyncExternalStore } from "react";

export interface Toast {
  text: string;
  action?: { label: string; run: () => void };
}

let current: Toast | null = null;
let timer: number | undefined;
const listeners = new Set<() => void>();

const tell = () => {
  for (const listener of listeners) listener();
};

/** A line at the bottom of the window that goes away by itself. */
export function toast(next: Toast | null) {
  current = next;
  window.clearTimeout(timer);
  if (next) timer = window.setTimeout(() => toast(null), next.action ? 8_000 : 4_000);
  tell();
}

export const useToast = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );
