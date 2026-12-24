import { t } from "@scholarkit/i18n";
import type { Doc } from "@scholarkit/automata";
import { useRef, type ReactNode } from "react";
import { historyKey } from "@/lib/keys";
import { redo, undo } from "@/lib/shelf";

/** Rules as text, one on a line, with what the app calls each of them in front. */
export function RulesField({
  doc,
  text,
  onChange,
  numbers,
  hot = null,
  bad,
  placeholder,
  inserts,
  children,
}: {
  doc: Doc;
  text: string;
  /** Changes with the same key are one step to undo. */
  onChange: (text: string, key: string) => void;
  numbers: readonly string[];
  /** The line of the rule at work. */
  hot?: number | null;
  /** Lines that can't be read. */
  bad: ReadonlySet<number>;
  placeholder: string;
  /** What is hard to type, as buttons under the field. */
  inserts: ReadonlyArray<{ text: string; label: string }>;
  /** Next to those. */
  children?: ReactNode;
}) {
  const field = useRef<HTMLTextAreaElement>(null);
  const write = (own: HTMLTextAreaElement) => {
    // An arrow is easier to type than to find; the caret stays where it is.
    for (let at; (at = own.value.indexOf("->")) >= 0;) {
      const caret = own.selectionStart;
      own.setRangeText("→", at, at + 2);
      const place = caret >= at + 2 ? caret - 1 : caret;
      own.setSelectionRange(place, place);
    }
    const line = own.value.slice(0, own.selectionStart).split("\n").length;
    onChange(own.value, `text ${line}`);
  };
  const insert = (added: string) => {
    const own = field.current!;
    own.focus();
    own.setRangeText(added, own.selectionStart, own.selectionEnd, "end");
    write(own);
  };
  return (
    <>
      <div className="rules">
        <div className="rules-gutter" aria-hidden>
          {numbers.map((number, line) => (
            <span
              key={line}
              data-hot={line === hot || undefined}
              data-bad={bad.has(line) || undefined}
            >
              {bad.has(line) ? "!" : number}
            </span>
          ))}
        </div>
        <textarea
          ref={field}
          aria-label={t("Rules")}
          placeholder={placeholder}
          value={text}
          rows={Math.max(4, numbers.length)}
          maxLength={20_000}
          wrap="off"
          spellCheck={false}
          autoCapitalize="none"
          autoComplete="off"
          onChange={(event) => write(event.target)}
          onKeyDown={(event) => {
            const what = historyKey(event.nativeEvent, true);
            if (!what) return;
            event.preventDefault();
            event.stopPropagation();
            (what === "undo" ? undo : redo)(doc.id);
          }}
        />
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        {inserts.map(({ text: own, label }) => (
          <button
            key={own}
            type="button"
            className="button mono is-small"
            aria-label={label}
            title={label}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => insert(own)}
          >
            {own.trim()}
          </button>
        ))}
        {children}
      </div>
    </>
  );
}
