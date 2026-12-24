import {
  fromFile,
  newId,
  toCodeFile,
  toPdf,
  toPictureFile,
  type Doc,
} from "@scholarkit/automata";
import { t } from "@scholarkit/i18n";
import {
  ProjectFilesServer,
  type OpenedWork,
  type SaveAnswer,
  type Work,
  type WorkUpload,
} from "@scholarkit/project-files";
import { exportsOf, type Latex } from "./exports";
import {
  add,
  home,
  isChanged,
  linkTo,
  replace,
  setHome,
  show,
  shelfNow,
} from "./shelf";
import { toast } from "./toast";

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
        bytes: new TextEncoder().encode(toPictureFile(latex.picture, doc)),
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

/** A document as `SaveWork` takes it; null when there is nothing in it to save yet. */
export function workOf(doc: Doc, part: number): Work | null {
  const { latex } = exportsOf(doc);
  const made = latex[part] ?? latex[0];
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
export function saved(doc: Doc, part: number, { project, path, version }: SaveAnswer) {
  setHome(doc, { project, path, version, part });
}

/** No file has this hash: saving over work that has it always asks first. */
const CHANGED = "0".repeat(64);

/** Shows work from a project, in its own tab. */
export function openWork(work: OpenedWork) {
  const doc = fromFile(work.text);
  if (!doc)
    return toast({
      text: t("“{name}” has no document from Automata in it any more.", {
        name: work.name,
      }),
    });
  const { project, path, version } = work;
  const old = shelfNow().docs.find(({ id }) => {
    const at = home(id);
    return at?.project.id === project.id && at.path === path;
  });
  if (old && (isChanged(old) || home(old.id)?.version === version)) {
    show(old.id);
    if (isChanged(old))
      toast({ text: t("This was open already, with changes that aren’t saved yet.") });
    return;
  }
  const own = { ...doc, id: old?.id ?? newId() };
  if (old) {
    replace(own);
    show(own.id);
  } else add(own);
  if (!work.writable)
    return toast({
      text: t("You can read this project. Save your changes to one of your own."),
    });
  const { latex } = exportsOf(own);
  const part = Math.max(
    0,
    latex.findIndex((made) => work.text.includes(made.code)),
  );
  // Code that someone changed by hand in the paper isn't what this document makes.
  const byHand =
    path.endsWith(".tex") &&
    !latex.some(({ code, file }) => file || work.text.includes(code));
  setHome(own, { project, path, version: byHand ? CHANGED : version, part });
  if (byHand)
    toast({
      text: t("Someone changed this code by hand. Automata shows it as it was saved."),
    });
}
