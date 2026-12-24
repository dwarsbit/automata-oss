import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import type { Box, Point } from "@scholarkit/automata";

/** How the drawing sits in its window: moved by x and y pixels, then k pixels to a unit. */
export interface View {
  x: number;
  y: number;
  k: number;
}

const LEAST = 0.2;
const MOST = 4;
/** A small drawing isn't blown up past this to fill the window. */
const FIT_MOST = 1.35;

const clamp = (k: number) => Math.min(MOST, Math.max(LEAST, k));

export function fitted(box: Box, width: number, height: number): View {
  if (!width || !height) return { x: 0, y: 0, k: 1 };
  if (!box.width || !box.height) return { x: width / 2, y: height / 2, k: 1 };
  const room = 40;
  const k = clamp(
    Math.min(
      FIT_MOST,
      (width - 2 * room) / box.width,
      (height - 2 * room) / box.height,
    ),
  );
  return {
    k,
    x: width / 2 - (box.x + box.width / 2) * k,
    y: height / 2 - (box.y + box.height / 2) * k,
  };
}

export interface Viewport {
  ref: RefObject<SVGSVGElement | null>;
  view: View;
  size: { width: number; height: number };
  /** The place in the drawing under a point of the window. */
  at: (event: { clientX: number; clientY: number }) => Point;
  /** Fits the drawing in the window again. */
  fit: (box?: Box) => void;
  zoom: (by: number) => void;
  /** Starts moving the drawing with this pointer; a second finger zooms. */
  pan: (event: ReactPointerEvent) => void;
}

/**
 * Moving and zooming a drawing: the wheel and two fingers, or dragging the background. Until
 * someone does, the drawing stays fitted to its box. With `keep`, it only fits when it opens,
 * so a drawing that is being changed doesn't slide away under the pointer.
 */
export function useViewport(box: Box, keep = false): Viewport {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [moved, setMoved] = useState<View | null>(null);
  const [first, setFirst] = useState<{ box: Box; set: boolean }>({ box, set: false });
  const view = moved ?? fitted(keep ? first.box : box, size.width, size.height);
  if (keep && !first.set && size.width) setFirst({ box, set: true });

  const latest = useRef(view);
  useEffect(() => {
    latest.current = view;
  });

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const measure = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    measure.observe(svg);
    // React's own wheel listener can't stop the page from scrolling.
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const { x, y, k } = latest.current;
      const lines = event.deltaMode === 1 ? 16 : 1;
      if (event.ctrlKey || event.metaKey) {
        const rect = svg.getBoundingClientRect();
        setMoved(
          zoomed(
            latest.current,
            Math.exp(-event.deltaY * lines * 0.01),
            event.clientX - rect.left,
            event.clientY - rect.top,
          ),
        );
      } else setMoved({ x: x - event.deltaX * lines, y: y - event.deltaY * lines, k });
    };
    svg.addEventListener("wheel", wheel, { passive: false });
    return () => {
      measure.disconnect();
      svg.removeEventListener("wheel", wheel);
    };
  }, []);

  const at = useCallback((event: { clientX: number; clientY: number }): Point => {
    const rect = ref.current?.getBoundingClientRect();
    const { x, y, k } = latest.current;
    return {
      x: (event.clientX - (rect?.left ?? 0) - x) / k,
      y: (event.clientY - (rect?.top ?? 0) - y) / k,
    };
  }, []);

  const pointers = useRef(new Map<number, Point>());
  const pan = useCallback((event: ReactPointerEvent) => {
    const svg = ref.current;
    if (!svg) return;
    const all = pointers.current;
    all.set(event.pointerId, { x: event.clientX, y: event.clientY });
    // The first pointer moves for every one that joins it.
    if (all.size > 1) return;
    const spread = () => {
      const [a, b] = [...all.values()];
      return b
        ? {
            x: (a.x + b.x) / 2,
            y: (a.y + b.y) / 2,
            apart: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          }
        : { x: a.x, y: a.y, apart: 0 };
    };
    let count = 1;
    let before = spread();
    const move = (e: PointerEvent) => {
      if (!all.has(e.pointerId)) return;
      all.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const now = spread();
      if (all.size === count) {
        const rect = svg.getBoundingClientRect();
        const { x, y, k } = latest.current;
        let next: View = { x: x + now.x - before.x, y: y + now.y - before.y, k };
        if (now.apart && before.apart)
          next = zoomed(
            next,
            now.apart / before.apart,
            now.x - rect.left,
            now.y - rect.top,
          );
        latest.current = next;
        setMoved(next);
      }
      count = all.size;
      before = now;
    };
    const up = (e: PointerEvent) => {
      all.delete(e.pointerId);
      if (all.size) {
        count = all.size;
        before = spread();
        return;
      }
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }, []);

  return {
    ref,
    view,
    size,
    at,
    pan,
    fit: (next = box) => {
      setFirst({ box: next, set: true });
      setMoved(null);
    },
    zoom: (by) => setMoved(zoomed(view, by, size.width / 2, size.height / 2)),
  };
}

function zoomed({ x, y, k }: View, by: number, px: number, py: number): View {
  const next = clamp(k * by);
  const change = next / k;
  return { k: next, x: px - (px - x) * change, y: py - (py - y) * change };
}
