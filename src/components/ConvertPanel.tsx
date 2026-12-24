import { t } from "@scholarkit/i18n";
import {
  choiceIn,
  commonStart,
  grammarKind,
  isContextFree,
  leftRecursive,
  newId,
  readsCharacters,
  toDfa,
  toExpression,
  TooLarge,
  type FaConversion,
  type FaDoc,
  type Grammar,
  type GrammarConversion,
  type GrammarDoc,
  type PdaDoc,
} from "@scholarkit/automata";
import { ChevronRight } from "lucide-react";
import { convertGrammar, writeAsGrammar } from "@/lib/convert";
import { add } from "@/lib/shelf";
import { toast } from "@/lib/toast";
import { Section } from "./Panel";

interface Choice {
  label: string;
  note: string;
  start: () => void;
  /** With the note saying why. */
  disabled?: boolean;
}

function Choices({ choices, stays }: { choices: Choice[]; stays: string }) {
  return (
    <Section title={t("Convert step by step")}>
      <div className="choices">
        {choices.map(({ label, note, start, disabled }) => (
          <button key={label} type="button" disabled={disabled} onClick={start}>
            <span>
              <b>{label}</b>
              <small>{note}</small>
            </span>
            {!disabled && <ChevronRight aria-hidden />}
          </button>
        ))}
      </div>
      <p className="mt-3">{stays}</p>
    </Section>
  );
}

/** What an automaton can become; each opens in a tab of its own, step by step. */
export function ConvertPanel({ doc }: { doc: FaDoc | PdaDoc }) {
  if (doc.start === null)
    return (
      <Section>
        <p>
          {t("Select a state and choose Start. Then you can convert the automaton.")}
        </p>
      </Section>
    );
  return (
    <Choices
      stays={t("Each one opens in a new tab. This automaton stays as it is.")}
      choices={[
        ...(doc.kind === "fa" ? faChoices(doc) : []),
        {
          label: t("Write a grammar"),
          note:
            doc.kind === "fa"
              ? t("A variable for every state, and a rule for every transition.")
              : t("A variable for every way to take a symbol off the stack."),
          start: () => writeAsGrammar(doc),
        },
      ]}
    />
  );
}

function faChoices(doc: FaDoc): Choice[] {
  const nondeterministic = choiceIn(doc) !== null;
  const start = (to: FaConversion, name: string) => () => {
    try {
      // What the steps begin with; it also shows whether the result stays readable.
      let source = doc;
      if (to === "minimal" && nondeterministic) source = withoutNotes(toDfa(doc).dfa);
      if (to === "dfa") toDfa(doc);
      if (to === "expression") toExpression(doc);
      add({ kind: "conversion", id: newId(), name, to, source, step: 0 });
    } catch (error) {
      if (!(error instanceof TooLarge)) throw error;
      toast({
        text: t("This automaton gets too large to convert. Try one with fewer states."),
      });
    }
  };
  return [
    {
      label: t("Make it deterministic"),
      note: t("A DFA with a state for every set of states you can be in."),
      start: start("dfa", t("{name}, as a DFA", { name: doc.name })),
    },
    {
      label: t("Make it as small as possible"),
      note: nondeterministic
        ? t("The DFA with the fewest states. This automaton becomes a DFA first.")
        : t("The DFA with the fewest states, by merging those that act the same."),
      start: start("minimal", t("{name}, minimized", { name: doc.name })),
    },
    {
      label: t("Write a regular expression"),
      note: t("Take the states away one by one until an expression is left."),
      start: start("expression", t("{name}, as an expression", { name: doc.name })),
    },
  ];
}

/** What a grammar can become. */
export function GrammarConvertPanel({
  doc,
  grammar,
}: {
  doc: GrammarDoc;
  grammar: Grammar;
}) {
  if (!grammar.rules.length)
    return (
      <Section>
        <p>{t("Write some rules under Grammar. Then you can convert them.")}</p>
      </Section>
    );
  if (!isContextFree(grammar))
    return (
      <Section>
        <p>
          {t(
            "Conversions need one variable on every left side. This grammar has rules with more.",
          )}
        </p>
      </Section>
    );
  const to = (what: GrammarConversion) => () => convertGrammar(doc, what);
  const recursive = [...leftRecursive(grammar)];
  const short = readsCharacters(grammar);
  const tooLong = t(
    "An automaton reads one character at a time, and this grammar has longer symbols.",
  );
  const kind = grammarKind(grammar);
  return (
    <Choices
      stays={t("Each one opens in a new tab. This grammar stays as it is.")}
      choices={[
        {
          label: t("Clean up the rules"),
          note: t("Without empty rules, unit rules and symbols nothing uses."),
          start: to("clean"),
        },
        {
          label: t("Chomsky normal form"),
          note: t("Every right side becomes two variables or one terminal."),
          start: to("normal"),
        },
        {
          label: t("Remove left recursion"),
          note: recursive.length
            ? t("So that no variable can begin with itself, for LL parsing.")
            : t("No variable begins with itself, so there is nothing to do."),
          disabled: !recursive.length,
          start: to("recursion"),
        },
        {
          label: t("Left factoring"),
          note: commonStart(grammar)
            ? t("Rules that begin the same share that part, for LL parsing.")
            : t("No two rules begin the same, so there is nothing to do."),
          disabled: !commonStart(grammar),
          start: to("factor"),
        },
        ...(kind === "right-linear" || kind === "left-linear"
          ? [
              {
                label: t("Finite automaton"),
                note: short
                  ? t("A state for every variable, and a transition for every rule.")
                  : tooLong,
                disabled: !short,
                start: to("fa"),
              },
            ]
          : []),
        {
          label: t("Pushdown automaton, from the top"),
          note: short
            ? t("It replaces variables on the stack, as an LL parser does.")
            : tooLong,
          disabled: !short,
          start: to("pda-ll"),
        },
        {
          label: t("Pushdown automaton, from the bottom"),
          note: short
            ? t("It gathers right sides on the stack, as an LR parser does.")
            : tooLong,
          disabled: !short,
          start: to("pda-lr"),
        },
      ]}
    />
  );
}

const withoutNotes = (doc: FaDoc): FaDoc => ({
  ...doc,
  states: doc.states.map(({ note: _, ...state }) => state),
});
