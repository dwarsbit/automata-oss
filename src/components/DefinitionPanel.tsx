import { t } from "@scholarkit/i18n";
import { Select } from "@scholarkit/editor/components/Select";
import {
  columnsOf,
  EPSILON,
  labelLines,
  STACK_START,
  type AutomatonDoc,
  type FaDoc,
} from "@scholarkit/automata";
import { setTapes } from "@/lib/edit";
import { change } from "@/lib/shelf";
import { Section } from "./Panel";

/** The automaton as textbooks define it: its states, its symbols and its transitions. */
export function DefinitionPanel({ doc }: { doc: AutomatonDoc }) {
  const names = (test: (state: AutomatonDoc["states"][0]) => boolean) =>
    setOf(doc.states.filter(test).map((state) => state.name));
  const start = doc.states.find((state) => state.id === doc.start);
  const symbols = columnsOf(doc).filter(Boolean);
  return (
    <>
      {doc.kind === "pda" && (
        <Section title={t("Accepts a word")}>
          <Select
            aria-label={t("Accepts a word")}
            className="w-full"
            value={doc.acceptBy}
            options={[
              { value: "state", label: t("In an accepting state") },
              { value: "stack", label: t("With an empty stack") },
            ]}
            onChange={(acceptBy) => change({ ...doc, acceptBy })}
          />
          <p className="mt-2">
            {t("The stack starts with {symbol} on it.", { symbol: STACK_START })}
          </p>
        </Section>
      )}
      {doc.kind === "tm" && (
        <Section title={t("Tapes")}>
          <Select
            aria-label={t("Tapes")}
            className="w-full"
            value={String(doc.tapes)}
            options={[1, 2, 3, 4, 5].map((count) => ({
              value: String(count),
              label: String(count),
            }))}
            onChange={(count) => change(setTapes(doc, Number(count)))}
          />
          <p className="mt-2">
            {t(
              "The word starts on the first tape. In a transition, ~ reads or keeps any symbol, and !a reads any symbol but a.",
            )}
          </p>
        </Section>
      )}
      <Section title={t("Definition")}>
        <dl className="definition">
          <dt>{t("States")}</dt>
          <dd>{names(() => true)}</dd>
          <dt>{t("Symbols")}</dt>
          <dd>{setOf(symbols)}</dd>
          <dt>{t("Start state")}</dt>
          <dd>{start?.name ?? t("none")}</dd>
          <dt>{t("Accepting states")}</dt>
          <dd>{names((state) => state.accept === true)}</dd>
        </dl>
      </Section>
      {doc.transitions.length > 0 && (
        <Section title={t("Transitions")}>
          {doc.kind === "fa" ? <FaTable doc={doc} /> : <TransitionList doc={doc} />}
        </Section>
      )}
    </>
  );
}

export const setOf = (items: readonly string[]): string =>
  items.length ? `{${items.join(", ")}}` : "∅";

function FaTable({ doc }: { doc: FaDoc }) {
  const columns = columnsOf(doc);
  const name = new Map(doc.states.map((state) => [state.id, state.name]));
  return (
    <div className="table-scroll">
      <table className="table">
        <thead>
          <tr>
            <th>{t("State")}</th>
            {columns.map((symbol) => (
              <th key={symbol}>
                <code>{symbol || EPSILON}</code>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {doc.states.map((state) => (
            <tr key={state.id}>
              <th scope="row">
                {doc.start === state.id && "→ "}
                {state.accept && "* "}
                {state.name}
              </th>
              {columns.map((symbol) => (
                <td key={symbol}>
                  {doc.transitions
                    .filter(({ from, read }) => from === state.id && read === symbol)
                    .map(({ to }) => name.get(to))
                    .join(", ") || <span className="text-muted-foreground">∅</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TransitionList({ doc }: { doc: Exclude<AutomatonDoc, FaDoc> }) {
  const name = new Map(doc.states.map((state) => [state.id, state.name]));
  return (
    <div className="table-scroll">
      <table className="table">
        <thead>
          <tr>
            <th>{t("From")}</th>
            <th>
              {doc.kind === "pda" ? t("Read, pop → push") : t("Read → write, move")}
            </th>
            <th>{t("To")}</th>
          </tr>
        </thead>
        <tbody>
          {doc.transitions.map((transition, i) => (
            <tr key={i}>
              <td>{name.get(transition.from)}</td>
              <td>
                {labelLines(doc, [transition] as AutomatonDoc["transitions"]).join()}
              </td>
              <td>{name.get(transition.to)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
