import { msg, t } from "@scholarkit/i18n";
import {
  choiceIn,
  compareFa,
  emptyAutomaton,
  newId,
  readExpression,
  toNfa,
  TooLarge,
  type ConversionDoc,
  type Doc,
  type FaDoc,
} from "@scholarkit/automata";
import { ChevronLeft, Copy } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { planOf, type Listing, type Rows, type Sight } from "@/lib/conversion";
import { expressionProblem } from "@/lib/expressions";
import { add, change } from "@/lib/shelf";
import { toast } from "@/lib/toast";
import { named } from "@/lib/words";
import { Editor } from "./Editor";
import { Section } from "./Panel";
import { Viewer } from "./Viewer";

/** A conversion: what it starts from, what it makes, and each step in words. */
export function ConversionView({ doc }: { doc: ConversionDoc }) {
  const plan = useMemo(() => planOf(doc), [doc]);
  const step = Math.min(doc.step, plan.length);
  const page = useMemo(() => plan.at(step), [plan, step]);
  const go = (to: number) => change({ ...doc, step: to }, "step");
  /** Writing the expression yourself is not kept: it is one line. */
  const [writing, setWriting] = useState(false);
  const { practice } = doc;

  if (practice || writing)
    return (
      <div className="view">
        <div className="stage is-split">
          {typeof doc.source === "string" ? (
            <div className="pane is-expression">
              <h2>{t("The expression")}</h2>
              <code>{doc.source}</code>
            </div>
          ) : (
            <Pane sight={plan.at(plan.length).left} title={t("The automaton")} />
          )}
          {practice && (
            <div className="pane">
              <h2>{t("Yours")}</h2>
              <Editor
                doc={practice}
                label={t("Your automaton")}
                onChange={(next, key) =>
                  change(
                    { ...doc, practice: next as FaDoc } as Doc,
                    key && `practice-${key}`,
                  )
                }
              />
            </div>
          )}
        </div>
        <aside className="panel">
          <div className="panel-body">
            {practice ? (
              <Practice
                doc={doc}
                practice={practice}
                target={plan.result as FaDoc}
                onStop={() => change({ ...doc, practice: undefined } as Doc)}
              />
            ) : (
              <WriteIt source={doc.source as FaDoc} onStop={() => setWriting(false)} />
            )}
          </div>
        </aside>
      </div>
    );

  const finished = step === plan.length;
  const practiceNote = practiceText(doc);
  return (
    <div className="view">
      <div className="stage is-split">
        <Pane sight={page.left} />
        {page.right && <Pane sight={page.right} />}
      </div>
      <aside className="panel">
        <div className="panel-body">
          <Section
            title={
              finished
                ? t("Finished")
                : t("Step {step} of {count}", { step: step + 1, count: plan.length })
            }
          >
            <p className="step-text" role="status">
              {page.text}
            </p>
            {finished && typeof plan.result === "string" && (
              <Expression text={plan.result} />
            )}
            <div className="mt-3.5 flex flex-wrap gap-2">
              <button
                type="button"
                className="button"
                disabled={step === 0}
                onClick={() => go(step - 1)}
              >
                <ChevronLeft aria-hidden />
                {t("Back")}
              </button>
              {finished ? (
                typeof plan.result !== "string" && (
                  <OpenResult name={doc.name} result={plan.result} />
                )
              ) : (
                <>
                  <button
                    type="button"
                    className="button is-primary"
                    onClick={() => go(step + 1)}
                  >
                    {page.next}
                  </button>
                  <button
                    type="button"
                    className="button is-quiet"
                    onClick={() => go(plan.length)}
                  >
                    {t("Finish")}
                  </button>
                </>
              )}
            </div>
          </Section>
          {page.rows && (
            <Section>
              <Table {...page.rows} />
            </Section>
          )}
          {practiceNote && (
            <Section title={t("Try it yourself")}>
              <p className="mb-2.5">{practiceNote}</p>
              <button
                type="button"
                className="button"
                onClick={() =>
                  doc.to === "expression"
                    ? setWriting(true)
                    : change({
                        ...doc,
                        practice: emptyAutomaton("fa", doc.name),
                      } as Doc)
                }
              >
                {t("Practice this conversion")}
              </button>
            </Section>
          )}
        </div>
      </aside>
    </div>
  );
}

/** What practicing asks for; null for the conversions that only have steps. */
function practiceText(doc: ConversionDoc): string | null {
  switch (doc.to) {
    case "dfa":
      return t("Hide the steps, draw the DFA yourself and check it.");
    case "minimal":
      return t("Hide the steps, draw the smallest DFA yourself and check it.");
    case "expression":
      return t("Hide the steps, write an expression yourself and check it.");
    case "nfa":
      return t("Hide the steps, draw an automaton yourself and check it.");
    default:
      return null;
  }
}

function Pane({
  sight,
  title = sight.title,
}: {
  sight: Sight | Listing;
  title?: string;
}) {
  if ("rules" in sight) return <RulePane {...sight} />;
  return (
    <div className="pane">
      {title && <h2>{title}</h2>}
      <Viewer
        states={sight.states}
        edges={sight.edges}
        start={sight.start}
        looks={sight.looks}
        box={sight.box}
        label={title ?? t("The automaton")}
      />
    </div>
  );
}

const LOOKS = { new: msg("new"), gone: msg("goes away"), hot: msg("this step") };

function RulePane({ title, rules }: Listing) {
  const ref = useRef<HTMLOListElement>(null);
  // The rules this step is about are in sight, also in a long list.
  useEffect(() => {
    ref.current
      ?.querySelector("[data-look]")
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [rules]);
  return (
    <div className="pane is-rules">
      <h2>{title}</h2>
      <ol ref={ref}>
        {rules.map(({ text, look }, i) => (
          <li key={i} data-look={look}>
            <code>{text}</code>
            {look && <span className="sr-only">{t(LOOKS[look])}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Expression({ text }: { text: string }) {
  return (
    <div className="expression">
      <code>{text}</code>
      <button
        type="button"
        className="button"
        onClick={() =>
          void navigator.clipboard
            .writeText(text)
            .then(() => toast({ text: t("Copied the expression") }))
        }
      >
        <Copy aria-hidden />
        {t("Copy")}
      </button>
    </div>
  );
}

function OpenResult({
  name,
  result,
}: {
  name: string;
  result: Exclude<Doc, ConversionDoc>;
}) {
  return (
    <button
      type="button"
      className="button is-primary"
      onClick={() => add({ ...result, id: newId(), name })}
    >
      {result.kind === "grammar" ? t("Open as a grammar") : t("Open as an automaton")}
    </button>
  );
}

function Table({ head, rows }: Rows) {
  return (
    <div className="table-scroll">
      <table className="table">
        <thead>
          <tr>
            {head.map((cell) => (
              <th key={cell}>{cell}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ cells, hot, quiet, hotCell }, i) => (
            <tr key={i} data-hot={hot || undefined} data-quiet={quiet || undefined}>
              {cells.map((cell, j) => (
                <td key={j}>{j === hotCell ? <mark>{cell}</mark> : cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface Outcome {
  good: boolean;
  text: string;
}

const differs = (word: string, yours: boolean): Outcome => ({
  good: false,
  text: yours
    ? t("Not yet: yours accepts {word}, and it should reject it.", {
        word: named(word),
      })
    : t("Not yet: yours rejects {word}, and it should accept it.", {
        word: named(word),
      }),
});

/** Checks the reader's automaton, and says one thing to look at. */
function checkPractice(doc: ConversionDoc, yours: FaDoc, target: FaDoc): Outcome {
  if (yours.start === null)
    return { good: false, text: t("Not yet: choose a start state first.") };
  const choice = doc.to === "nfa" ? null : choiceIn(yours);
  if (choice) {
    const state = yours.states.find(({ id }) => id === choice.state)?.name ?? "";
    return {
      good: false,
      text:
        choice.why === "empty"
          ? t("Not yet: a DFA has no transitions on ε, and {state} does.", { state })
          : t("Not yet: {state} has more than one transition on {symbol}.", {
              state,
              symbol: choice.symbol,
            }),
    };
  }
  const result = compareFa(yours, target);
  if (!result.same) return differs(result.word, result.by === "first");
  if (doc.to === "minimal" && yours.states.length > target.states.length)
    return {
      good: false,
      text: t(
        "Almost: it accepts the right words, but {count} states are enough. Yours has {own}.",
        { count: target.states.length, own: yours.states.length },
      ),
    };
  return { good: true, text: t("Right: it accepts exactly the same words.") };
}

function Practice({
  doc,
  practice,
  target,
  onStop,
}: {
  doc: ConversionDoc;
  practice: FaDoc;
  target: FaDoc;
  onStop: () => void;
}) {
  /** About the automaton as it was checked: a change makes it out of date. */
  const [checked, setChecked] = useState<{ of: FaDoc; outcome: Outcome } | null>(null);
  const outcome = checked?.of === practice ? checked.outcome : null;
  return (
    <Section title={t("Practice")}>
      <p>
        {doc.to === "minimal"
          ? t("Draw the smallest DFA that accepts the same words.")
          : doc.to === "dfa"
            ? t("Draw a DFA that accepts the same words.")
            : t("Draw an automaton that accepts the words of the expression.")}
      </p>
      {outcome && <OutcomeLine {...outcome} />}
      <div className="mt-3.5 flex flex-wrap gap-2">
        <button
          type="button"
          className="button is-primary"
          disabled={!practice.states.length}
          onClick={() =>
            setChecked({ of: practice, outcome: checkPractice(doc, practice, target) })
          }
        >
          {t("Check")}
        </button>
        <button type="button" className="button" onClick={onStop}>
          {t("Show the steps")}
        </button>
      </div>
    </Section>
  );
}

function WriteIt({ source, onStop }: { source: FaDoc; onStop: () => void }) {
  const [text, setText] = useState("");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const check = () => {
    try {
      const result = compareFa(toNfa(readExpression(text)).nfa, source);
      setOutcome(
        result.same
          ? { good: true, text: t("Right: it accepts exactly the same words.") }
          : differs(result.word, result.by === "first"),
      );
    } catch (error) {
      setOutcome({
        good: false,
        text:
          error instanceof TooLarge
            ? t("This expression is too large to check.")
            : expressionProblem(error, text),
      });
    }
  };
  return (
    <Section title={t("Practice")}>
      <p>{t("Write an expression for the words this automaton accepts.")}</p>
      <form
        className="mt-3"
        onSubmit={(event) => {
          event.preventDefault();
          check();
        }}
      >
        <input
          autoFocus
          className="field mono w-full"
          aria-label={t("Regular expression")}
          placeholder="(0|1)*01"
          value={text}
          maxLength={500}
          spellCheck={false}
          autoCapitalize="none"
          onChange={(event) => {
            setText(event.target.value);
            setOutcome(null);
          }}
        />
        {outcome && <OutcomeLine {...outcome} />}
        <div className="mt-3.5 flex flex-wrap gap-2">
          <button type="submit" className="button is-primary" disabled={!text.trim()}>
            {t("Check")}
          </button>
          <button type="button" className="button" onClick={onStop}>
            {t("Show the steps")}
          </button>
        </div>
      </form>
    </Section>
  );
}

const OutcomeLine = ({ good, text }: Outcome) => (
  <p role="status" className="outcome mt-3" data-good={good || undefined}>
    {text}
  </p>
);
