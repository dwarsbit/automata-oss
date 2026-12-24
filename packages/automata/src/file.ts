import { fromLink, toLink } from "./link";
import type { Doc } from "./model";
import { toSvg, type Picture } from "./picture";

// A saved picture or LaTeX code holds the document it was made from, packed as in a link, so it
// opens again.

const MADE = "% Made in Automata: ";

/** A picture as a file that opens again. It is on white, so it shows on a dark page too. */
export const toPictureFile = (picture: Picture, doc: Doc): string =>
  toSvg(picture, { paper: "#ffffff" }).replace(
    "<svg ",
    `<svg data-automata="${toLink(doc)}" `,
  );

/** LaTeX code as a file that opens again, from the link in its second line. */
export const toCodeFile = (
  code: string,
  doc: Doc,
  linkTo: (packed: string) => string,
): string =>
  `${MADE}${doc.name.replace(/\s+/g, " ")}\n% Open it again: ${linkTo(toLink(doc))}\n${code}\n`;

/** The document in a saved picture or in saved code, or null when there is none. */
export function fromFile(text: string): Doc | null {
  const packed = text.startsWith(MADE)
    ? /^% .*#doc=([\w-]+)\s*$/m.exec(text)?.[1]
    : /<svg\b[^>]*\sdata-automata="([\w-]+)"/.exec(text)?.[1];
  return packed ? fromLink(packed) : null;
}
