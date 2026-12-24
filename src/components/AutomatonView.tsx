import { t } from "@scholarkit/i18n";
import type { AutomatonDoc, Verdict } from "@scholarkit/automata";
import { useMemo, useRef, useState } from "react";
import { runOf, verdictOf } from "@/lib/run";
import { change } from "@/lib/shelf";
import { ConvertPanel } from "./ConvertPanel";
import { DefinitionPanel } from "./DefinitionPanel";
import { Editor } from "./Editor";
import { Panel } from "./Panel";
import { PlayBar } from "./PlayBar";
import { TestPanel } from "./TestPanel";

type Tab = "test" | "convert" | "definition";

export function AutomatonView({ doc }: { doc: AutomatonDoc }) {
  const [tab, setTab] = useState<Tab>("test");
  /** The word to step through, by its place in the list. */
  const [picked, setPicked] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const word = picked === null ? undefined : doc.words[picked];

  // What a run depends on: moving a state doesn't run every word again.
  const accepting = doc.states
    .map(({ id, accept }) => `${id}${accept ? "!" : ""}`)
    .join();
  const names = doc.states.map(({ name }) => name).join("\n");
  const by = doc.kind === "pda" ? doc.acceptBy : "";
  /* eslint-disable react-hooks/exhaustive-deps */
  const verdicts = useMemo<Verdict[]>(
    () => (doc.start === null ? [] : doc.words.map((own) => verdictOf(doc, own))),
    [doc.transitions, doc.start, doc.words, accepting, by],
  );
  const run = useMemo(
    () => (word === undefined || doc.start === null ? null : runOf(doc, word)),
    [doc.transitions, doc.start, accepting, names, by, word],
  );
  /* eslint-enable react-hooks/exhaustive-deps */
  const now = run?.at(Math.min(step, run.length));

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: "test", label: t("Test") },
    ...(doc.kind !== "tm" ? [{ id: "convert" as const, label: t("Convert") }] : []),
    { id: "definition", label: t("Definition") },
  ];

  return (
    <div className="view">
      <div className="stage" ref={stage}>
        <Editor
          doc={doc}
          onChange={change}
          looks={now && { on: now.states, hot: now.edges }}
          label={t("Drawing of {name}", { name: doc.name })}
        />
        {run && (
          <PlayBar
            key={`${picked} ${word}`}
            run={run}
            step={Math.min(step, run.length)}
            onStep={setStep}
          />
        )}
      </div>
      <Panel tabs={tabs} tab={tab} onTab={setTab}>
        {tab === "test" && (
          <TestPanel
            doc={doc}
            verdicts={verdicts}
            picked={run ? picked : null}
            onPick={(index) => {
              setPicked(index === picked ? null : index);
              setStep(0);
              // In a narrow window the drawing is above the words, maybe out of sight.
              stage.current?.scrollIntoView({ block: "start", behavior: "smooth" });
            }}
          />
        )}
        {tab === "convert" && doc.kind !== "tm" && <ConvertPanel doc={doc} />}
        {tab === "definition" && <DefinitionPanel doc={doc} />}
      </Panel>
    </div>
  );
}
