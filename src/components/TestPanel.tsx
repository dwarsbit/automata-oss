import { t } from "@scholarkit/i18n";
import { rich } from "@scholarkit/i18n/react";
import type { AutomatonDoc, Verdict } from "@scholarkit/automata";
import { useMemo } from "react";
import { change } from "@/lib/shelf";
import { aboutChoice, expressionOf } from "@/lib/words";
import { Compare } from "./CompareDialog";
import { Section } from "./Panel";
import { Words } from "./Words";

export function TestPanel({
  doc,
  verdicts,
  picked,
  onPick,
}: {
  doc: AutomatonDoc;
  verdicts: readonly Verdict[];
  picked: number | null;
  onPick: (index: number) => void;
}) {
  const setWords = (words: string[]) => change({ ...doc, words });
  return (
    <>
      <Words
        words={doc.words}
        verdicts={verdicts}
        picked={picked}
        onPick={doc.start === null ? undefined : onPick}
        onChange={setWords}
        example="10101"
      >
        {doc.states.length > 0 && doc.start === null && (
          <p className="mt-2">
            {t("Select a state and choose Start to test words with it.")}
          </p>
        )}
      </Words>
      {doc.transitions.length > 0 && <About doc={doc} />}
      {doc.kind !== "tm" && doc.start !== null && (
        <Compare
          doc={doc}
          onAdd={(word) => {
            if (!doc.words.includes(word)) setWords([...doc.words, word]);
          }}
        />
      )}
    </>
  );
}

function About({ doc }: { doc: AutomatonDoc }) {
  const expression = useMemo(() => expressionOf(doc), [doc]);
  return (
    <Section title={t("About this automaton")}>
      <p>{aboutChoice(doc)}</p>
      {expression === "∅" ? (
        <p>{t("It accepts no words.")}</p>
      ) : (
        expression && (
          <p>
            {rich(
              "Regular expression: <0>{expression}</0>",
              [(c) => <code className="select-text text-foreground">{c}</code>],
              { expression },
            )}
          </p>
        )
      )}
    </Section>
  );
}
