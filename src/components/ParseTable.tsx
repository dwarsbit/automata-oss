import { t } from "@scholarkit/i18n";
import {
  readWord,
  writeRule,
  writeSide,
  type Form,
  type Grammar,
  type LlTable,
  type LrAction,
  type LrTable,
  type ParseMoment,
  type Rules,
} from "@scholarkit/automata";
import { useEffect, useRef, useState } from "react";
import type { Prepared } from "@/lib/parsing";

type Tabled = Exclude<Prepared, { parser: "none" | "search" }>;

/** The table a parser looks things up in, or fills in, with the place it is at. */
export function ParseTable({
  grammar,
  prepared,
  moments,
  step,
  word,
}: {
  grammar: Grammar;
  prepared: Tabled;
  moments: ParseMoment[] | null;
  step: number;
  word: string | undefined;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // The cell at work stays in sight in a large table.
  useEffect(() => {
    ref.current
      ?.querySelector("mark")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [step, moments]);
  const moment = moments?.[step];
  return (
    <div className="under" ref={ref}>
      {prepared.parser === "ll" ? (
        <Ll grammar={grammar} table={prepared.table} moment={moment} />
      ) : prepared.parser === "slr" ? (
        <Slr grammar={grammar} table={prepared.table} moment={moment} />
      ) : (
        <Cyk
          normal={prepared.normal}
          changed={prepared.changed}
          spaced={grammar.spaced}
          word={word === undefined ? null : readWord(word, grammar)}
          moments={moments}
          step={step}
        />
      )}
    </div>
  );
}

function Ll({
  grammar,
  table,
  moment,
}: {
  grammar: Grammar;
  table: LlTable;
  moment: ParseMoment | undefined;
}) {
  const act = moment?.act;
  const symbols = [...grammar.terminals, table.end];
  return (
    <table className="table">
      <thead>
        <tr>
          <th aria-label={t("Variable")} />
          {symbols.map((symbol) => (
            <th key={symbol} className="mono">
              {symbol}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {[...table.cells].map(([variable, cells]) => (
          <tr key={variable}>
            <th scope="row">{variable}</th>
            {symbols.map((symbol) => {
              const rules = cells.get(symbol) ?? [];
              const now =
                act?.do === "expand" &&
                act.on === symbol &&
                grammar.rules[act.rule].left[0] === variable;
              return (
                <td key={symbol} data-conflict={rules.length > 1 || undefined}>
                  {rules.map((rule) => {
                    const side = writeSide(
                      grammar.rules[rule].right,
                      grammar.variables,
                      grammar.spaced,
                    );
                    return (
                      <div key={rule} className="whitespace-nowrap">
                        {now ? <mark>{side}</mark> : side}
                      </div>
                    );
                  })}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const actionText = (action: LrAction) =>
  action.do === "shift"
    ? `s${action.state}`
    : action.do === "reduce"
      ? `r${action.rule + 1}`
      : "acc";

function Slr({
  grammar,
  table,
  moment,
}: {
  grammar: Grammar;
  table: LrTable;
  moment: ParseMoment | undefined;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const act = moment?.act;
  const top = moment ? Number(moment.stack.at(-1)) : null;
  const shown = Math.min(top ?? picked ?? 0, table.states.length - 1);
  const symbols = [...grammar.terminals, table.end];
  const variables = [...grammar.variables];
  const on = act && "on" in act ? act.on : act?.do === "accept" ? table.end : null;
  return (
    <div className="under-split">
      <div>
        <table className="table is-tight">
          <thead>
            <tr>
              <th>{t("State")}</th>
              {[...symbols, ...variables].map((symbol, i) => (
                <th
                  key={i}
                  className="mono"
                  data-first={i === symbols.length || undefined}
                >
                  {symbol}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.states.map(({ actions, goto }, state) => (
              <tr key={state} data-hot={state === shown || undefined}>
                <th scope="row">
                  <button
                    type="button"
                    disabled={top !== null}
                    title={top === null ? t("Show its items") : undefined}
                    onClick={() => setPicked(state)}
                  >
                    {state}
                  </button>
                </th>
                {symbols.map((symbol) => {
                  const own = (actions.get(symbol) ?? []).map(actionText).join(" / ");
                  const now = state === top && symbol === on;
                  return (
                    <td
                      key={symbol}
                      className="whitespace-nowrap"
                      data-conflict={own.includes("/") || undefined}
                    >
                      {now && own ? <mark>{own}</mark> : own}
                    </td>
                  );
                })}
                {variables.map((variable, i) => (
                  <td key={variable} data-first={i === 0 || undefined}>
                    {goto.get(variable)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <aside>
        <h2>{t("Items in state {state}", { state: shown })}</h2>
        <ul>
          {table.states[shown].items.map(({ rule, dot }) => (
            <li key={`${rule} ${dot}`}>
              <code>{itemText(grammar, rule, dot)}</code>
            </li>
          ))}
        </ul>
        <p>
          {t(
            "s4 reads the symbol and goes to state 4. r2 uses rule 2. The columns of the variables say where to go after that.",
          )}
        </p>
      </aside>
    </div>
  );
}

/** A rule with a dot where the parser is in it. */
function itemText(grammar: Grammar, rule: number, dot: number): string {
  const { left, right } =
    rule < 0
      ? { left: [`${grammar.start}′`], right: [grammar.start] }
      : grammar.rules[rule];
  const side = (symbols: string[]) =>
    symbols.length ? writeSide(symbols, grammar.variables, grammar.spaced) : "";
  const parts = [side(right.slice(0, dot)), "•", side(right.slice(dot))];
  return `${left[0]} → ${parts.filter(Boolean).join(grammar.spaced ? " " : "")}`;
}

function Cyk({
  normal,
  changed,
  spaced,
  word,
  moments,
  step,
}: {
  normal: Rules;
  changed: boolean;
  spaced: boolean;
  word: string[] | null;
  moments: ParseMoment[] | null;
  step: number;
}) {
  const cells = new Map<string, string[]>();
  let now = "";
  moments?.slice(0, step + 1).forEach(({ act }, i) => {
    if (act.do !== "cell") return;
    const key = `${act.size} ${act.from}`;
    cells.set(
      key,
      act.found.map(({ variable }) => variable),
    );
    if (i === step) now = key;
  });
  const sizes = Array.from(word ?? [], (_, i) => word!.length - i);
  return (
    <div className="under-split">
      <div>
        {word?.length ? (
          <table className="table is-tight is-triangle">
            <tbody>
              {sizes.map((size) => (
                <tr key={size}>
                  <th scope="row">{size}</th>
                  {word.slice(0, word.length - size + 1).map((_, from) => {
                    const key = `${size} ${from}`;
                    const own = cells.get(key);
                    const text = own && (own.length ? own.join(", ") : "∅");
                    return (
                      <td key={from} data-quiet={own?.length === 0 || undefined}>
                        {key === now ? <mark>{text}</mark> : text}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <th aria-label={t("The word")} />
                {word.map((symbol, i) => (
                  <th key={i} scope="col">
                    {symbol}
                  </th>
                ))}
              </tr>
            </tbody>
          </table>
        ) : (
          <p>
            {t(
              "The table has a cell for every part of the word: short parts at the bottom, the whole word at the top. Each cell gets the variables that can become that part.",
            )}
          </p>
        )}
      </div>
      <aside>
        <h2>{changed ? t("The rules in Chomsky normal form") : t("The rules")}</h2>
        <ul>
          {normal.rules.map((rule, i) => (
            <li key={i}>
              <code>{writeRule(rule, normal, spaced)}</code>
            </li>
          ))}
        </ul>
        {changed && (
          <p>{t("CYK needs this form. Convert shows how your rules get there.")}</p>
        )}
      </aside>
    </div>
  );
}

/** The lines from the start to the word, each with the symbols the next rule replaces. */
export function Derivation({
  grammar,
  forms,
  step,
  large,
}: {
  grammar: Grammar;
  forms: Form[];
  step: number;
  /** As the main thing on screen, where there is no tree. */
  large?: boolean;
}) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    ref.current?.lastElementChild?.scrollIntoView({ block: "nearest" });
  }, [step]);
  const side = (symbols: string[]) =>
    writeSide(symbols, grammar.variables, grammar.spaced);
  return (
    <ol className={large ? "derivation is-large" : "derivation"} ref={ref}>
      {forms.slice(0, step + 1).map(({ symbols, use }, i) => {
        const size = use ? grammar.rules[use.rule].left.length : 0;
        const gap = grammar.spaced ? " " : "";
        return (
          <li key={i}>
            <span>{i ? "⇒" : ""}</span>
            <code>
              {use ? (
                <>
                  {use.at > 0 && side(symbols.slice(0, use.at)) + gap}
                  <u data-now={i === step || undefined}>
                    {side(symbols.slice(use.at, use.at + size))}
                  </u>
                  {use.at + size < symbols.length &&
                    gap + side(symbols.slice(use.at + size))}
                </>
              ) : (
                side(symbols)
              )}
            </code>
            {use && (
              <small>
                {t("Rule {number}: {rule}", {
                  number: use.rule + 1,
                  rule: writeRule(grammar.rules[use.rule], grammar, grammar.spaced),
                })}
              </small>
            )}
          </li>
        );
      })}
    </ol>
  );
}
