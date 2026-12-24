import { t } from "@scholarkit/i18n";
import { Select } from "@scholarkit/editor/components/Select";
import {
  EPSILON,
  isContextFree,
  setsOf,
  withoutRules,
  type Grammar,
  type GrammarDoc,
  type Problem,
} from "@scholarkit/automata";
import { useMemo } from "react";
import { verdictsOf } from "@/lib/parsing";
import { change } from "@/lib/shelf";
import { listed } from "@/lib/words";
import { Compare } from "./CompareDialog";
import { Section } from "./Panel";
import { RulesField } from "./RulesField";
import { Words } from "./Words";

export function GrammarPanel({
  doc,
  grammar,
  rule,
  onPick,
}: {
  doc: GrammarDoc;
  grammar: Grammar;
  /** The rule a step uses. */
  rule: number | null;
  onPick: (index: number) => void;
}) {
  const verdicts = useMemo(() => verdictsOf(grammar, doc.words), [grammar, doc.words]);
  const free = isContextFree(grammar);
  const setWords = (words: string[]) => {
    const word = doc.picked === null ? undefined : doc.words[doc.picked];
    const at = word === undefined ? -1 : words.indexOf(word);
    change({ ...doc, words, picked: at < 0 ? null : at });
  };
  return (
    <>
      <Rules doc={doc} grammar={grammar} rule={rule} />
      <Words
        words={doc.words}
        verdicts={verdicts}
        picked={doc.picked}
        onPick={grammar.rules.length ? onPick : undefined}
        onChange={setWords}
        example={grammar.spaced ? "a a b b" : "aabb"}
      />
      {free && grammar.rules.length > 0 && (
        <>
          {(doc.parser === "ll" || doc.parser === "slr") && <Sets grammar={grammar} />}
          <Compare
            doc={doc}
            onAdd={(word) => {
              if (!doc.words.includes(word)) setWords([...doc.words, word]);
            }}
          />
        </>
      )}
    </>
  );
}

function Rules({
  doc,
  grammar,
  rule,
}: {
  doc: GrammarDoc;
  grammar: Grammar;
  rule: number | null;
}) {
  /** For each line the numbers of its rules, as the parsers call them. */
  const numbers = doc.text.split("\n").map((_, line) => {
    const first = grammar.lines.indexOf(line);
    const last = grammar.lines.lastIndexOf(line);
    if (first < 0) return "";
    return first === last ? String(first + 1) : `${first + 1}–${last + 1}`;
  });
  const missing = withoutRules(grammar);

  return (
    <Section title={t("Rules")}>
      <RulesField
        doc={doc}
        text={doc.text}
        onChange={(text, key) => change({ ...doc, text }, key)}
        numbers={numbers}
        hot={rule === null ? null : grammar.lines[rule]}
        bad={new Set(grammar.problems.map(({ line }) => line))}
        placeholder={`S → a S b | ${EPSILON}`}
        inserts={[
          { text: " → ", label: t("Insert an arrow") },
          { text: " | ", label: t("Insert “or”") },
          { text: EPSILON, label: t("Insert the empty word") },
        ]}
      >
        <Select
          className="ml-auto min-w-0"
          aria-label={t("Symbols")}
          title={t("How the rules are cut into symbols")}
          value={doc.split}
          options={[
            { value: "auto", label: t("Symbols: automatic") },
            { value: "characters", label: t("Each character is a symbol") },
            { value: "spaces", label: t("Spaces between symbols") },
          ]}
          onChange={(split) => change({ ...doc, split })}
        />
      </RulesField>
      {grammar.problems.length > 0 ? (
        <p role="alert" className="outcome mt-3">
          {problemText(grammar.problems[0])}
        </p>
      ) : (
        missing.length > 0 && (
          <p className="mt-3">
            {t("There is no rule for {variables}, so nothing comes from it.", {
              variables: listed(missing),
            })}
          </p>
        )
      )}
    </Section>
  );
}

function problemText({ line, why }: Problem): string {
  const values = { line: line + 1 };
  switch (why) {
    case "arrow":
      return t("Line {line} has no arrow. Write a rule as S → a S b.", values);
    case "left":
      return t(
        "Line {line} has nothing before the arrow. Write a variable there.",
        values,
      );
    case "variable":
      return t(
        "Line {line} has no variable before the arrow. A variable starts with a capital letter.",
        values,
      );
  }
}

function Sets({ grammar }: { grammar: Grammar }) {
  const { nullable, first, follow } = useMemo(() => setsOf(grammar), [grammar]);
  return (
    <Section title={t("First and follow")}>
      <div className="table-scroll">
        <table className="table is-tight">
          <thead>
            <tr>
              <th aria-label={t("Variable")} />
              <th>{t("First")}</th>
              <th>{t("Follow")}</th>
            </tr>
          </thead>
          <tbody>
            {[...grammar.variables].map((variable) => (
              <tr key={variable}>
                <th scope="row">{variable}</th>
                <td>
                  {[
                    ...(first.get(variable) ?? []),
                    ...(nullable.has(variable) ? [EPSILON] : []),
                  ].join(" ")}
                </td>
                <td>{[...(follow.get(variable) ?? [])].join(" ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
