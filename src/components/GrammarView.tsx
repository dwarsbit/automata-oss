import { t } from "@scholarkit/i18n";
import {
  commonStart,
  isContextFree,
  leftRecursive,
  readGrammar,
  type Grammar,
  type GrammarConversion,
  type GrammarDoc,
  type Parser,
} from "@scholarkit/automata";
import { Check } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { convertGrammar } from "@/lib/convert";
import { conflictIn, parseWord, prepare, type Prepared } from "@/lib/parsing";
import { replace } from "@/lib/shelf";
import { Derivation, ParseTable } from "./ParseTable";
import { ParseTree } from "./ParseTree";
import { GrammarPanel } from "./GrammarPanel";
import { GrammarConvertPanel } from "./ConvertPanel";
import { Panel } from "./Panel";
import { PlayBar } from "./PlayBar";

type Tab = "grammar" | "convert";

const PARSER_NAMES: Record<Parser, string> = {
  ll: "LL(1)",
  slr: "SLR(1)",
  cyk: "CYK",
  search: t("Brute force"),
};

/** A grammar: its rules and words at the left, a parser at work at the right. */
export function GrammarView({ doc }: { doc: GrammarDoc }) {
  const [tab, setTab] = useState<Tab>("grammar");
  const [at, setStep] = useState(0);
  /** For an ambiguous word: the second tree instead of the first. */
  const [other, setOther] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const { text, split, parser } = doc;
  const word = doc.picked === null ? undefined : doc.words[doc.picked];

  const grammar = useMemo(() => readGrammar(text, split), [text, split]);
  const free = isContextFree(grammar);
  const prepared = useMemo(
    () => (grammar.rules.length ? prepare(grammar, parser) : null),
    [grammar, parser],
  );
  const conflict = prepared && conflictIn(prepared);
  const found = useMemo(
    () =>
      word === undefined || !prepared || conflict
        ? null
        : parseWord(grammar, prepared, word, other),
    [grammar, prepared, conflict, word, other],
  );
  const run = typeof found === "string" ? null : found;
  const step = run ? Math.min(at, run.length) : 0;
  const act = run?.acts[step];
  const rule =
    act && (act.do === "expand" || act.do === "reduce") && parser !== "cyk"
      ? act.rule
      : null;

  return (
    <div className="view is-grammar">
      <Panel
        tabs={[
          { id: "grammar", label: t("Grammar") },
          { id: "convert", label: t("Convert") },
        ]}
        tab={tab}
        onTab={setTab}
      >
        {tab === "grammar" ? (
          <GrammarPanel
            doc={doc}
            grammar={grammar}
            rule={rule}
            onPick={(index) => {
              // What is on screen is not a change to the grammar, so not one to undo either.
              replace({ ...doc, picked: index === doc.picked ? null : index });
              setStep(0);
              setOther(false);
              stage.current?.scrollIntoView({ block: "start", behavior: "smooth" });
            }}
          />
        ) : (
          <GrammarConvertPanel doc={doc} grammar={grammar} />
        )}
      </Panel>
      <div className="stage" ref={stage}>
        <div className="stage-bar">
          <div className="segments" role="group" aria-label={t("Parser")}>
            {(Object.keys(PARSER_NAMES) as Parser[]).map((own) => (
              <button
                key={own}
                type="button"
                aria-pressed={own === parser}
                onClick={() => {
                  replace({ ...doc, parser: own });
                  setStep(0);
                  setOther(false);
                }}
              >
                {PARSER_NAMES[own]}
              </button>
            ))}
          </div>
          {(parser === "ll" || parser === "slr") &&
            prepared?.parser === parser &&
            !conflict && (
              <span className="verdict" data-verdict="accepted">
                <Check aria-hidden />
                {t("This grammar is {parser}", { parser: PARSER_NAMES[parser] })}
              </span>
            )}
          {run?.ambiguous && (
            <button
              type="button"
              className="button"
              onClick={() => {
                setOther(!other);
                setStep(run.length);
              }}
            >
              {other ? t("Show the first tree") : t("Show the second tree")}
            </button>
          )}
        </div>
        <div className="stage-main">
          {!prepared ? (
            <Message>{t("Write a rule, such as S → a S b.")}</Message>
          ) : prepared.parser === "none" ? (
            <Message>{prepared.why}</Message>
          ) : conflict ? (
            <Conflict
              doc={doc}
              grammar={grammar}
              name={PARSER_NAMES[parser]}
              conflict={conflict}
            />
          ) : typeof found === "string" ? (
            <Message>{found}</Message>
          ) : !run ? (
            <Message>
              {free
                ? t("Pick a word to see its parse tree grow step by step.")
                : t("Pick a word to see how the rules lead to it.")}
            </Message>
          ) : run.parse ? (
            <ParseTree
              parse={run.parse}
              step={step}
              label={t("Parse tree of {word}", { word: word || "ε" })}
            />
          ) : (
            <Derivation grammar={grammar} forms={run.forms!} step={step} large />
          )}
        </div>
        {prepared && <Under {...{ grammar, prepared, run, step, word }} />}
        {run && (
          <PlayBar
            key={`${parser} ${other} ${word}`}
            run={run}
            step={step}
            onStep={setStep}
          />
        )}
      </div>
    </div>
  );
}

function Under({
  grammar,
  prepared,
  run,
  step,
  word,
}: {
  grammar: Grammar;
  prepared: Prepared;
  run: Exclude<ReturnType<typeof parseWord>, string> | null;
  step: number;
  word: string | undefined;
}) {
  if (prepared.parser === "none") return null;
  if (prepared.parser !== "search")
    return (
      <ParseTable
        grammar={grammar}
        prepared={prepared}
        moments={run?.parse?.moments ?? null}
        step={step}
        word={word}
      />
    );
  // Without a tree, the derivation is what the stage itself shows.
  return run?.parse ? (
    <div className="under">
      <Derivation grammar={grammar} forms={run.forms!} step={step} />
    </div>
  ) : null;
}

const Message = ({ children }: { children: React.ReactNode }) => (
  <p className="stage-message">{children}</p>
);

/** Why a parser can't work with the grammar, and what could help. */
function Conflict({
  doc,
  grammar,
  name,
  conflict,
}: {
  doc: GrammarDoc;
  grammar: Grammar;
  name: string;
  conflict: string;
}) {
  const recursive = doc.parser === "ll" ? [...leftRecursive(grammar)] : [];
  const shared = doc.parser === "ll" && !recursive.length ? commonStart(grammar) : null;
  const to: GrammarConversion | null = recursive.length
    ? "recursion"
    : shared
      ? "factor"
      : null;
  return (
    <div className="stage-message">
      <b>{t("This grammar isn’t {parser}", { parser: name })}</b>
      <p>{conflict}</p>
      <p>
        {recursive.length
          ? t("{variable} can begin with itself, which this parser can’t handle.", {
              variable: recursive[0],
            })
          : shared
            ? t("Rules of {variable} begin with the same symbol.", {
                variable: shared.variable,
              })
            : t("CYK and Brute force work with every grammar like this one.")}
      </p>
      <div className="mt-4 flex justify-center gap-2">
        {to && (
          <button
            type="button"
            className="button is-primary"
            onClick={() => convertGrammar(doc, to)}
          >
            {to === "recursion"
              ? t("Remove left recursion")
              : t("Factor out the shared start")}
          </button>
        )}
        <button
          type="button"
          className="button"
          onClick={() => replace({ ...doc, parser: "cyk" })}
        >
          {t("Use CYK")}
        </button>
      </div>
    </div>
  );
}
