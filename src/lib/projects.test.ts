// @vitest-environment happy-dom
import { emptyAutomaton, emptyGrammar, fromFile, type Doc } from "@scholarkit/automata";
import { EXAMPLES } from "@scholarkit/automata-editor";
import type { OpenedWork, SaveAnswer } from "@scholarkit/project-files";
import { beforeEach, describe, expect, it } from "vitest";
import { openWork, saved, workOf } from "./projects";
import { add, change, home, isChanged, setHome, shelfNow } from "./shelf";

const project = { id: "p", name: "Essay", app: "polemic" as const };
const answer: SaveAnswer = {
  project,
  path: "figures/a.tex",
  name: "A",
  version: "1".repeat(64),
};
const textOf = async (doc: Doc, app: "polemic" | "cursive", part = "") => {
  const [file] = await workOf(doc, part)!.files(app);
  return "text" in file! ? file.text : new TextDecoder().decode(file!.bytes);
};

let doc: Doc;
beforeEach(() => {
  doc = EXAMPLES.find(({ id }) => id === "ends-in-01")!.make();
});

describe("what is saved", () => {
  it("opens again from every example, in every app", async () => {
    for (const { id, make } of EXAMPLES) {
      const own = make();
      for (const app of ["polemic", "cursive"] as const) {
        const back = fromFile(await textOf(own, app));
        expect(back?.kind, `${id} in ${app}`).toBe(own.kind);
      }
    }
  });

  it("is nothing without rules", () => {
    expect(workOf(emptyGrammar("Empty"), "")).toBeNull();
    expect(workOf(emptyAutomaton("fa", "Empty"), "")).not.toBeNull();
  });

  it("puts a drawing in a figure and rules in the text", () => {
    const { code } = workOf({ ...doc, name: "50% & up" }, "")!.figure("figures/up");
    expect(code).toContain("\\input{figures/up}");
    expect(code).toContain("\\caption{50\\% \\& up}");
    expect(code).toContain("\\label{fig:up}");
    const rules = { ...emptyGrammar("G"), text: "S → a" };
    expect(workOf(rules, "")!.figure("figures/g").code).toBe("\\input{figures/g}");
  });
});

describe("a document's place in a project", () => {
  it("shows whether it changed since", () => {
    add(doc);
    expect(isChanged(doc)).toBe(false);
    saved(doc, "", answer);
    expect(home(doc.id)).toMatchObject({ project, path: "figures/a.tex" });
    expect(isChanged(doc)).toBe(false);
    change({ ...doc, name: "Other" });
    expect(isChanged(shelfNow().docs.find(({ id }) => id === doc.id)!)).toBe(true);
  });

  const opened = async (from: Doc, more: Partial<OpenedWork> = {}) => ({
    ...answer,
    path: `figures/${Math.random()}.tex`,
    text: await textOf(from, "polemic"),
    writable: true,
    ...more,
  });

  it("is known after opening, and the same file opens once", async () => {
    const work = await opened(doc);
    openWork(work);
    const id = shelfNow().open!;
    expect(home(id)).toMatchObject({ path: work.path, version: work.version });
    const count = shelfNow().docs.length;
    openWork(work);
    expect(shelfNow()).toMatchObject({ open: id });
    expect(shelfNow().docs).toHaveLength(count);
  });

  it("asks before replacing code that was changed by hand", async () => {
    const work = await opened(doc);
    openWork({
      ...work,
      text: work.text
        .replace("\\begin{tikz", "% mine\n\\begin{tikz")
        .replace("(s0)", "(first)"),
    });
    expect(home(shelfNow().open!)?.version).toBe("0".repeat(64));
  });

  it("isn't there in a project that can only be read", async () => {
    openWork(await opened(doc, { writable: false }));
    expect(home(shelfNow().open!)).toBeUndefined();
  });

  it("goes with the document it was set for", () => {
    add(doc);
    setHome(doc, { ...answer, part: "rules" });
    expect(home(doc.id)?.part).toBe("rules");
  });
});
