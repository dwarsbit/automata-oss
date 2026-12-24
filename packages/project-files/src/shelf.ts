import { t } from "@scholarkit/i18n";
import type { PartPlace } from "./places";
import type { OpenedWork } from "./server";

/** What opening work asks of an app's open documents (`createShelf` in `@scholarkit/small-app`). */
export interface WorkShelf<Doc extends { id: string }> {
  shelfNow: () => { docs: readonly Doc[] };
  home: (id: string) => PartPlace | undefined;
  isChanged: (doc: Doc) => boolean;
  show: (id: string) => void;
  add: (doc: Doc) => void;
  replace: (doc: Doc) => void;
  setHome: (doc: Doc, place: PartPlace) => void;
}

/** No file has this hash: saving over work that has it always asks first. */
const CHANGED = "0".repeat(64);

/**
 * Shows work from a project, in its own tab; `doc` is the document in it, with an id of its own.
 * Gives what the person has to know about it, if anything.
 */
export function openOnShelf<Doc extends { id: string }>(
  shelf: WorkShelf<Doc>,
  { project, path, version, name, text, writable }: OpenedWork,
  doc: Doc | null,
  {
    appName,
    partIn,
    codes,
  }: {
    appName: string;
    /** Which of the document's pictures `text` holds. */
    partIn: (doc: Doc, text: string) => string;
    /** The LaTeX code the document can be saved as; null for code that isn't the same each time. */
    codes: (doc: Doc) => Array<string | null>;
  },
): string | null {
  if (!doc)
    return t("“{name}” has no document from {app} in it any more.", {
      name,
      app: appName,
    });
  const old = shelf.shelfNow().docs.find(({ id }) => {
    const at = shelf.home(id);
    return at?.project.id === project.id && at.path === path;
  });
  if (old && (shelf.isChanged(old) || shelf.home(old.id)?.version === version)) {
    shelf.show(old.id);
    return shelf.isChanged(old)
      ? t("This was open already, with changes that aren’t saved yet.")
      : null;
  }
  const own = old ? { ...doc, id: old.id } : doc;
  if (old) {
    shelf.replace(own);
    shelf.show(own.id);
  } else shelf.add(own);
  if (!writable)
    return t("You can read this project. Save your changes to one of your own.");
  // Code that someone changed by hand in the paper isn't what this document makes.
  const byHand =
    path.endsWith(".tex") &&
    !codes(own).some((code) => code === null || text.includes(code));
  const part = partIn(own, text);
  shelf.setHome(own, { project, path, version: byHand ? CHANGED : version, part });
  return byHand
    ? t("Someone changed this code by hand. {app} shows it as it was saved.", {
        app: appName,
      })
    : null;
}
