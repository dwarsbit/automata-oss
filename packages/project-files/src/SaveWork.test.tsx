// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Account, Transport } from "@scholarkit/editor/lib/account";
import { SaveWork, type SaveWorkProps } from "./SaveWork";
import { ProjectFilesServer, type Place } from "./server";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const account: Account = { id: "u", name: "Mila", email: "mila@example.org" };
const project = (id: string, name: string, app: string, more = {}) => ({
  id,
  name,
  app,
  role: "owner",
  owner: { id: "u", name: "Mila" },
  writable: true,
  updatedAt: "2026-12-20T10:00:00.000Z",
  ...more,
});
const place: Place = {
  project: { id: "c", name: "Theory", app: "cursive" },
  path: "attachments/A.automata.svg",
  version: "1".repeat(64),
};

let root: Root;
let sent: Array<{ method: string; path: string; json?: unknown }>;
let answers: Record<string, { status?: number; json: unknown }>;
let onSaved: ReturnType<typeof vi.fn<SaveWorkProps["onSaved"]>>;
let onClose: ReturnType<typeof vi.fn<() => void>>;

const send: Transport = async (method, path, body) => {
  sent.push({ method, path, json: body && "json" in body ? body.json : undefined });
  const key = Object.keys(answers).find((k) => `${method} ${path}`.startsWith(k));
  const { status = 200, json } = (key && answers[key]) || { json: {} };
  return { status, body: JSON.stringify(json) };
};
const show = (props: Partial<SaveWorkProps> = {}) =>
  act(async () => {
    root.render(
      <SaveWork
        server={server}
        account={account}
        place={null}
        back="https://automata.example.org/?save=1"
        work={{
          kind: "automata",
          appName: "Automata",
          name: "A",
          files: (app) =>
            app === "polemic"
              ? [{ ending: ".tex", text: "% Made in Automata: A" }]
              : [
                  {
                    ending: ".automata.svg",
                    bytes: new TextEncoder().encode("<svg/>"),
                    type: "image/svg+xml",
                  },
                ],
          figure: (stem) => ({
            code: `\\input{${stem}}`,
            preamble: "\\usepackage{tikz}",
          }),
        }}
        onSaved={onSaved}
        onClose={onClose}
        {...props}
      />,
    );
  });
let server: ProjectFilesServer;
const button = (name: string) =>
  [...document.querySelectorAll("button")].find((b) => b.textContent!.includes(name))!;
const click = (name: string) =>
  act(async () => {
    button(name).click();
    await new Promise((done) => setTimeout(done, 20));
  });
// Saving takes a few steps, one of them a checksum, which can take longer on a busy
// computer: goes on once the check passes, or fails with it after two seconds.
const until = async (check: () => void) => {
  for (let tries = 0; ; tries++) {
    try {
      return check();
    } catch (error) {
      if (tries === 100) throw error;
    }
    await act(() => new Promise((done) => setTimeout(done, 20)));
  }
};
const text = () => document.body.textContent ?? "";
const posts = () =>
  sent.filter(({ method }) => method === "POST").map(({ json }) => json);

beforeEach(() => {
  localStorage.clear();
  sent = [];
  server = new ProjectFilesServer(send);
  onSaved = vi.fn<SaveWorkProps["onSaved"]>();
  onClose = vi.fn<() => void>();
  answers = {
    "GET /api/projects": {
      json: {
        projects: [
          project("w", "Bachelor", "waypoint"),
          project("r", "Read only", "cursive", { writable: false }),
          project("p", "Essay", "polemic"),
          project("c", "Theory", "cursive", { updatedAt: "2026-12-23T10:00:00.000Z" }),
        ],
      },
    },
    "GET /api/project-files/c/pages": {
      json: { pages: [{ id: "w3", title: "Week 3", depth: 0 }] },
    },
    "POST /api/project-files/c": { json: { ...place, name: "A" } },
  };
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  document.body.innerHTML = "";
});

describe("SaveWork", () => {
  it("asks someone without an account to sign in, and waits until that is known", async () => {
    await show({ account: undefined });
    expect(text()).toBe("");
    await show({ account: null });
    expect(text()).toContain("Sign in to save to a project");
    expect(sent).toEqual([]);
  });

  it("offers the projects that take work, and saves on the picked page", async () => {
    await show();
    expect(text()).toContain("Theory");
    expect(text()).toContain("Essay");
    expect(text()).not.toContain("Bachelor");
    expect(text()).not.toContain("Read only");
    await click("Save to Theory");
    await until(() => expect(onClose).toHaveBeenCalled());
    expect(sent.some(({ method }) => method === "PUT")).toBe(true);
    expect(posts()).toMatchObject([
      { kind: "automata", name: "A", page: { id: "w3" } },
    ]);
    expect(onSaved).toHaveBeenCalledWith(
      expect.objectContaining({ path: place.path }),
      false,
    );
  });

  it("offers a page of the project itself before one in a folder", async () => {
    answers["GET /api/project-files/c/pages"] = {
      json: {
        pages: [
          { id: "notes", title: "Notes", depth: 1 },
          { id: "w3", title: "Week 3", depth: 0 },
        ],
      },
    };
    await show();
    expect(document.querySelector(".select-value")?.textContent).toBe("Week 3");
    await click("Save to Theory");
    await until(() => expect(posts()).toMatchObject([{ page: { id: "w3" } }]));
  });

  it("shows the figure for the paper after saving to Polemic", async () => {
    answers["POST /api/project-files/p"] = {
      json: {
        project: { id: "p", name: "Essay", app: "polemic" },
        path: "figures/a-2.tex",
        name: "A",
        version: place.version,
      },
    };
    await show();
    await click("Essay");
    await click("Save to Essay");
    await until(() => expect(text()).toContain("\\input{figures/a-2}"));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("keeps the picked project when the app around it renders again", async () => {
    await show();
    await click("Essay");
    await show();
    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(button("Save to").textContent).toBe("Save to Essay");
    expect(sent.filter(({ path }) => path.startsWith("/api/projects"))).toHaveLength(1);
  });

  it("saves to the same file without asking", async () => {
    await show({ place });
    await until(() => expect(onSaved).toHaveBeenCalledWith(expect.anything(), true));
    expect(posts()).toMatchObject([
      { replaces: { path: place.path, version: place.version } },
    ]);
    expect(text()).toBe("");
  });

  it("asks before it replaces what someone else changed", async () => {
    answers["POST /api/project-files/c"] = {
      status: 409,
      json: { error: "changed", message: "Changed." },
    };
    await show({ place });
    await until(() => expect(text()).toContain("Replace the changed file?"));
    expect(onSaved).not.toHaveBeenCalled();
    answers["POST /api/project-files/c"] = { json: { ...place, name: "A" } };
    await click("Replace");
    await until(() => expect(onSaved).toHaveBeenCalled());
    expect(posts()[1]).toEqual(
      expect.objectContaining({ replaces: { path: place.path } }),
    );
  });

  it("asks for a project again when the file is gone", async () => {
    answers["POST /api/project-files/c"] = {
      status: 404,
      json: { error: "file_missing", message: "Gone." },
    };
    await show({ place });
    await until(() => expect(text()).toContain("isn’t in the project any more"));
    expect(text()).toContain("Save to Theory");
  });
});
