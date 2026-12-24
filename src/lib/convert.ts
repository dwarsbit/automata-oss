import { msg, t } from "@scholarkit/i18n";
import {
  newId,
  TooLarge,
  type ConversionDoc,
  type FaDoc,
  type GrammarConversion,
  type GrammarDoc,
  type PdaDoc,
} from "@scholarkit/automata";
import { planOf } from "./conversion";
import { add } from "./shelf";
import { toast } from "./toast";

/** Opens a conversion in a new tab, or says why there can't be one. */
function open(doc: ConversionDoc) {
  try {
    if (!planOf(doc).length)
      return toast({
        text: t("There is nothing to change: the rules are already so."),
      });
    add(doc);
  } catch (error) {
    if (!(error instanceof TooLarge)) throw error;
    toast({
      text: t(
        "This one gets too large to convert. Try one with fewer rules or states.",
      ),
    });
  }
}

export function convertGrammar(source: GrammarDoc, to: GrammarConversion) {
  const names: Record<GrammarConversion, string> = {
    clean: msg("{name}, cleaned up"),
    normal: msg("{name}, in normal form"),
    recursion: msg("{name}, without left recursion"),
    factor: msg("{name}, left factored"),
    "pda-ll": msg("{name}, as a pushdown automaton"),
    "pda-lr": msg("{name}, as a pushdown automaton"),
    fa: msg("{name}, as an automaton"),
  };
  const name = t(names[to], { name: source.name });
  open({ kind: "conversion", id: newId(), name, to, source, step: 0 });
}

export const writeAsGrammar = (source: FaDoc | PdaDoc) =>
  open({
    kind: "conversion",
    id: newId(),
    name: t("{name}, as a grammar", { name: source.name }),
    to: "grammar",
    source,
    step: 0,
  });
