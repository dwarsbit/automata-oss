import {
  fromFile,
  newId,
  partOf,
  toCodeFile,
  toPdf,
  toPictureFile,
  type Doc,
} from "@scholarkit/automata";
import { exportsOf, type Latex } from "@scholarkit/automata-editor";
import { t } from "@scholarkit/i18n";
import {
  openOnShelf,
  ProjectFilesServer,
  type OpenedWork,
  type SaveAnswer,
  type Work,
  type WorkUpload,
} from "@scholarkit/project-files";
import { linkTo, toast } from "@scholarkit/small-app";
import { setHome, shelf } from "./shelf";

/** Projects are on the Scholarkit server. Only someone who signs in uses it. */
export const server = new ProjectFilesServer();

const STEM = "{{stem}}";

function codeFile(doc: Doc, latex: Latex): string {
  const code = latex.file ? latex.code.replace(latex.file, `${STEM}.pdf`) : latex.code;
  return toCodeFile(code, doc, linkTo);
}

function filesOf(doc: Doc, latex: Latex, app: string): WorkUpload[] {
  if (app !== "polemic")
    return [
      {
        ending: ".automata.svg",
        bytes: new TextEncoder().encode(toPictureFile(latex.picture, doc, latex.id)),
        type: "image/svg+xml",
      },
    ];
  return [
    { ending: ".tex", text: codeFile(doc, latex) },
    ...(latex.file
      ? [{ ending: ".pdf", bytes: toPdf(latex.picture), type: "application/pdf" }]
      : []),
  ];
}

/** What a paper needs to show a saved file: a figure, or the rules in a line of their own. */
export function figureOf(latex: Latex, name: string, stem: string): string {
  if (!latex.code.includes("tikzpicture") && !latex.file) return `\\input{${stem}}`;
  const caption = name.replace(/[\\{}$&%#_^~]/g, (c) =>
    c === "\\" ? "\\textbackslash{}" : /[\^~]/.test(c) ? `\\${c}{}` : `\\${c}`,
  );
  return [
    "\\begin{figure}[htbp]",
    "  \\centering",
    `  \\input{${stem}}`,
    `  \\caption{${caption}}`,
    `  \\label{fig:${stem.slice(stem.lastIndexOf("/") + 1)}}`,
    "\\end{figure}",
  ].join("\n");
}

/** The picture with this id. A place that an earlier version kept has its number instead. */
export const partWith = (latex: readonly Latex[], id: string): Latex | undefined =>
  latex.find((made) => made.id === id) ?? latex[Number(id) || 0];

/** A document as `SaveWork` takes it; null when there is nothing in it to save yet. */
export function workOf(doc: Doc, part: string): Work | null {
  const made = partWith(exportsOf(doc).latex, part);
  if (!made) return null;
  return {
    kind: "automata",
    appName: "Automata",
    name: doc.name || t("Untitled"),
    files: (app) => filesOf(doc, made, app),
    figure: (stem) => ({
      code: figureOf(made, doc.name, stem),
      preamble: made.preamble,
    }),
  };
}

/** Keeps where a document was saved, so the next save goes to the same file. */
export function saved(doc: Doc, part: string, { project, path, version }: SaveAnswer) {
  setHome(doc, { project, path, version, part });
}

/** Shows work from a project, in its own tab. */
export function openWork(work: OpenedWork) {
  const doc = fromFile(work.text);
  const say = openOnShelf(shelf, work, doc && { ...doc, id: newId() }, {
    appName: "Automata",
    partIn: (own, text) => {
      const { latex } = exportsOf(own);
      return (
        partOf(text) ??
        (latex.find(({ code }) => text.includes(code)) ?? latex[0])?.id ??
        ""
      );
    },
    // The name of its PDF is the one it got in the project.
    codes: (own) => exportsOf(own).latex.map(({ code, file }) => (file ? null : code)),
  });
  if (say) toast({ text: say });
}
