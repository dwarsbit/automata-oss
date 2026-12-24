import { t } from "@scholarkit/i18n";
import {
  emptyAutomaton,
  emptyGrammar,
  emptyLSystem,
  type AutomatonDoc,
} from "@scholarkit/automata";
import { ArrowRight, FolderOpen } from "lucide-react";
import { useState } from "react";
import { EXAMPLES } from "@/lib/examples";
import { expressionProblem } from "@/lib/expressions";
import { openExpression, openFile } from "@/lib/open-file";
import { add } from "@/lib/shelf";
import { KindIcon } from "./KindIcon";

const KINDS: Array<{
  kind: AutomatonDoc["kind"] | "grammar" | "lsystem";
  name: string;
  note: string;
}> = [
  {
    kind: "fa",
    name: t("Finite automaton"),
    note: t("A DFA or NFA to test, convert and compare"),
  },
  {
    kind: "pda",
    name: t("Pushdown automaton"),
    note: t("States with a stack"),
  },
  {
    kind: "tm",
    name: t("Turing machine"),
    note: t("One to five tapes to read and write"),
  },
  {
    kind: "grammar",
    name: t("Grammar"),
    note: t("Rules to parse words with, tree by tree"),
  },
  {
    kind: "lsystem",
    name: t("L-system"),
    note: t("Rules that grow plants and curves"),
  },
];

const empty = (kind: (typeof KINDS)[number]["kind"], name: string) =>
  kind === "grammar"
    ? emptyGrammar(name)
    : kind === "lsystem"
      ? emptyLSystem(name)
      : emptyAutomaton(kind, name);

/** The page to start something new, and the first thing a new reader sees. */
export function StartView({ first }: { first: boolean }) {
  return (
    <main className="start">
      <div>
        <h1>{first ? t("Automata, grammars and L-systems") : t("New")}</h1>
        {first && (
          <p className="start-lead">
            {t(
              "Draw an automaton, parse with a grammar or grow a plant from a few rules, and follow every step. Then take the picture to your paper or slides. Your work stays in this browser until you save it to a project.",
            )}
          </p>
        )}
        <div className="start-kinds">
          {KINDS.map(({ kind, name, note }) => (
            <button key={kind} type="button" onClick={() => add(empty(kind, name))}>
              <KindIcon kind={kind} />
              <b>{name}</b>
              <small>{note}</small>
            </button>
          ))}
        </div>
        <FromExpression />
        <h2>{t("Examples")}</h2>
        <div className="start-examples">
          {EXAMPLES.map(({ id, name, kind, make }) => (
            <button key={id} type="button" onClick={() => add(make())}>
              <KindIcon kind={kind} />
              {name}
            </button>
          ))}
        </div>
        <h2>{t("From JFLAP")}</h2>
        <button type="button" className="button" onClick={() => void openFile()}>
          <FolderOpen aria-hidden />
          {t("Open a .jff file…")}
        </button>
      </div>
    </main>
  );
}

function FromExpression() {
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <>
      <h2>{t("From a regular expression")}</h2>
      <form
        className="flex max-w-md gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          try {
            openExpression(text, text.trim());
          } catch (error) {
            setProblem(expressionProblem(error, text));
          }
        }}
      >
        <input
          className="field mono min-w-0 flex-1"
          aria-label={t("Regular expression")}
          placeholder="(0|1)*01"
          value={text}
          maxLength={500}
          spellCheck={false}
          autoCapitalize="none"
          onChange={(event) => {
            setText(event.target.value);
            setProblem(null);
          }}
        />
        <button type="submit" className="button">
          {t("Make an automaton")}
          <ArrowRight aria-hidden />
        </button>
      </form>
      {problem && (
        <p role="alert" className="mt-2 text-[13px] text-destructive">
          {problem}
        </p>
      )}
    </>
  );
}
