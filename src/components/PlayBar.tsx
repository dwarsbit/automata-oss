import { t } from "@scholarkit/i18n";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Playable } from "@/lib/run";

/** Steps through a run: the word, the stack or the tapes, and what happens. */
export function PlayBar({
  run,
  step,
  onStep,
}: {
  run: Playable;
  step: number;
  onStep: (step: number) => void;
}) {
  const [playing, setPlaying] = useState(false);
  const done = step >= run.length;
  const next = useRef(() => {});
  useEffect(() => {
    next.current = () => {
      if (step + 1 >= run.length) setPlaying(false);
      onStep(Math.min(run.length, step + 1));
    };
  });
  useEffect(() => {
    if (!playing) return;
    // A long run goes faster: nobody waits an hour for a Turing machine.
    const pause = Math.max(60, Math.min(600, 20_000 / Math.max(1, run.length)));
    const timer = window.setInterval(() => next.current(), pause);
    return () => window.clearInterval(timer);
  }, [playing, run.length]);

  // The symbol at work stays in sight in a long word, a deep stack or a far part of a tape.
  const cells = useRef<HTMLDivElement>(null);
  useEffect(() => {
    for (const row of cells.current?.children ?? []) {
      const now = row.querySelector<HTMLElement>("[data-look=now]");
      if (now)
        row.scrollLeft = now.offsetLeft - (row.clientWidth - now.offsetWidth) / 2;
    }
  }, [step, run]);

  const { rows, text } = run.at(Math.min(step, run.length));
  const look =
    done && run.verdict === "accepted"
      ? "is-good"
      : done && run.verdict === "rejected"
        ? "is-bad"
        : "";
  return (
    <div className="play">
      <div className="flex flex-none gap-2">
        <button
          type="button"
          className="button"
          disabled={step === 0}
          onClick={() => onStep(step - 1)}
        >
          <ChevronLeft aria-hidden />
          {t("Back")}
        </button>
        <button
          type="button"
          className="button"
          disabled={done}
          onClick={() => onStep(step + 1)}
        >
          {t("Step")}
          <ChevronRight aria-hidden />
        </button>
        <button
          type="button"
          className="button is-quiet"
          disabled={!run.length}
          onClick={() => {
            if (!playing && done) onStep(0);
            setPlaying(!playing);
          }}
        >
          {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
          {playing ? t("Pause") : t("Run")}
        </button>
      </div>
      {rows.length > 0 && (
        <div className="rows" ref={cells}>
          {rows.map(({ label, cells }, i) => (
            <div key={i} className="cells">
              {label && <span>{label}</span>}
              {cells.map(({ symbol, look: own }, j) => (
                <i key={j} data-look={own}>
                  {symbol}
                </i>
              ))}
              {!cells.length && label && <span>{t("empty")}</span>}
            </div>
          ))}
        </div>
      )}
      <p className={look} role="status">
        {text}
      </p>
    </div>
  );
}
