import { t } from "@scholarkit/i18n";
import {
  emptyAutomaton,
  emptyGrammar,
  emptyLSystem,
  type AutomatonDoc,
  type Doc,
} from "@scholarkit/automata";
import { OpenWork, useAccount } from "@scholarkit/project-files";
import { PreviewCard } from "@scholarkit/small-app";
import { ArrowRight, FolderOpen, X } from "lucide-react";
import { useState } from "react";
import { EXAMPLES } from "@/lib/examples";
import { expressionProblem } from "@/lib/expressions";
import { openExpression, openFile } from "@/lib/open-file";
import { openWork, server } from "@/lib/projects";
import { add, show } from "@/lib/shelf";
import { shut } from "./Header";
import { KindIcon } from "./KindIcon";
import { Preview } from "./Preview";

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
export function StartView({ docs }: { docs: readonly Doc[] }) {
  const first = !docs.length;
  const { account } = useAccount(server);
  const [opening, setOpening] = useState(false);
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
        {!first && (
          <>
            <h2>{t("Your work")}</h2>
            <div className="start-examples">
              {docs.map((doc) => (
                <span key={doc.id} className="start-own">
                  <button type="button" onClick={() => show(doc.id)}>
                    <KindIcon kind={doc.kind} />
                    <span>{doc.name || t("Untitled")}</span>
                  </button>
                  <button
                    type="button"
                    className="start-close"
                    aria-label={t("Close “{name}”", { name: doc.name })}
                    title={t("Close")}
                    onClick={() => {
                      shut(doc);
                      show(null);
                    }}
                  >
                    <X aria-hidden />
                  </button>
                </span>
              ))}
            </div>
          </>
        )}
        <FromExpression />
        <h2>{t("Examples")}</h2>
        <div className="start-examples">
          {EXAMPLES.map(({ id, name, kind, make }) => (
            <PreviewCard key={id} preview={() => <Preview doc={make()} />}>
              <button type="button" onClick={() => add(make())}>
                <KindIcon kind={kind} />
                {name}
              </button>
            </PreviewCard>
          ))}
        </div>
        {account && (
          <>
            <h2>{t("From a project")}</h2>
            <button type="button" className="button" onClick={() => setOpening(true)}>
              <FolderOpen aria-hidden />
              {t("Open from a project…")}
            </button>
            {opening && (
              <OpenWork
                server={server}
                kind="automata"
                onOpen={openWork}
                onClose={() => setOpening(false)}
              />
            )}
          </>
        )}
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
          className="field math min-w-0 flex-1"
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
