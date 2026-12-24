import { t } from "@scholarkit/i18n";
import { EPSILON, type Verdict } from "@scholarkit/automata";
import { Check, Infinity as Endless, Hourglass, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { verdictLabel } from "@/lib/run";
import { Section } from "./Panel";

/** Words to test, each with what comes out, and one of them picked to step through. */
export function Words({
  words,
  verdicts,
  picked,
  onPick,
  onChange,
  example,
  children,
}: {
  words: readonly string[];
  verdicts: readonly Verdict[];
  picked: number | null;
  /** Without it there is nothing to step through yet. */
  onPick?: (index: number) => void;
  onChange: (words: string[]) => void;
  example: string;
  children?: ReactNode;
}) {
  return (
    <Section title={t("Words")}>
      {words.length > 0 && (
        <ul className="words">
          {words.map((word, i) => (
            <li key={i} data-picked={i === picked || undefined}>
              <button
                type="button"
                aria-pressed={i === picked}
                title={t("Step through this word")}
                disabled={!onPick}
                onClick={() => onPick?.(i)}
              >
                <code>
                  {word || (
                    <span className="text-muted-foreground">{t("ε (empty word)")}</span>
                  )}
                </code>
                {verdicts[i] && <VerdictMark verdict={verdicts[i]} />}
              </button>
              <button
                type="button"
                className="remove"
                aria-label={t("Remove {word}", { word: word || EPSILON })}
                title={t("Remove")}
                onClick={() => onChange(words.filter((_, j) => j !== i))}
              >
                <X aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <WordField
        example={example}
        onAdd={(added) => {
          const fresh = added.filter((word) => !words.includes(word));
          if (fresh.length) onChange([...words, ...new Set(fresh)]);
        }}
      />
      {children}
    </Section>
  );
}

function VerdictMark({ verdict }: { verdict: Verdict }) {
  const Icon = { accepted: Check, rejected: X, loops: Endless, unknown: Hourglass }[
    verdict
  ];
  return (
    <span className="verdict" data-verdict={verdict}>
      <Icon aria-hidden />
      {verdictLabel(verdict)}
    </span>
  );
}

/** Words to add: one with Enter, or a pasted list with one on each line. */
function WordField({
  example,
  onAdd,
}: {
  example: string;
  onAdd: (words: string[]) => void;
}) {
  const [text, setText] = useState("");
  const read = (lines: string) =>
    lines
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => (line === EPSILON || line === "λ" ? "" : line));
  return (
    <form
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onAdd(text.trim() ? read(text) : [""]);
        setText("");
      }}
    >
      <input
        className="field mono min-w-0 flex-1"
        aria-label={t("Word to add")}
        title={t(
          "Leave it empty to add the empty word. You can paste a list of words.",
        )}
        placeholder={example}
        value={text}
        maxLength={1000}
        spellCheck={false}
        autoCapitalize="none"
        onChange={(event) => setText(event.target.value)}
        onPaste={(event) => {
          const pasted = event.clipboardData.getData("text");
          if (!/\n/.test(pasted.trim())) return;
          event.preventDefault();
          onAdd(read(pasted));
        }}
      />
      <button type="submit" className="button">
        {t("Add word")}
      </button>
    </form>
  );
}
