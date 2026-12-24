import { fromLink, readDoc, type Doc } from "@scholarkit/automata";
import { readPartPlace, type PartPlace } from "@scholarkit/project-files";
import { createShelf } from "@scholarkit/small-app";

/** The open documents, kept in this browser, with the place of those that are in a project. */
export const shelf = createShelf<Doc, PartPlace>({
  storageKey: "automata.documents",
  read: readDoc,
  fromLink,
  readPlace: readPartPlace,
});

export const {
  useShelf,
  shelfNow,
  startSaving,
  keepNow,
  home,
  isChanged,
  setHome,
  show,
  add,
  close,
  change,
  replace,
  canUndo,
  canRedo,
  undo,
  redo,
  openLinked,
} = shelf;
