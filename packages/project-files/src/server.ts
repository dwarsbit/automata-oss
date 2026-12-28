import {
  AccountServer,
  browserTransport,
  type ServerProject,
  type Transport,
} from "@scholarkit/editor/lib/account";

/** What is saved, each from its own app. */
export type WorkKind =
  "automata" | "diagram" | "logic" | "formula" | "chart" | "molecule";

/** The apps whose projects take work. */
export type WorkApp = "cursive" | "polemic" | "binder";

export interface WorkProject {
  id: string;
  name: string;
  app: WorkApp;
}

/** Where a document was saved: the next save goes over it, if it is still that `version`. */
export interface Place {
  project: WorkProject;
  path: string;
  version: string;
}

export interface SavedWork extends Place {
  name: string;
}

/** The answer to a save, with the page or the item that new work landed on. */
export interface SaveAnswer extends SavedWork {
  page?: { path: string; title: string };
  item?: { path: string; title: string };
}

export interface ListedWork extends SavedWork {
  projectUpdatedAt: string;
}

export interface OpenedWork extends SavedWork {
  /** The picture, or the LaTeX code, with the work in it. */
  text: string;
  writable: boolean;
}

export interface ProjectPage {
  id: string;
  title: string;
  /** How many folders it is in. */
  depth: number;
}

/**
 * A file of a save, by how its name ends: `.automata.svg`. The first one opens again. In code,
 * `{{stem}}` becomes the file's path in the project without its ending.
 */
export type WorkUpload =
  | { ending: string; text: string }
  | { ending: string; bytes: Uint8Array; type: string };

export type TakingProject = Omit<ServerProject, "writable"> & { app: WorkApp };

const APPS: readonly string[] = ["cursive", "polemic", "binder"];

const at = (id: string) => `/api/project-files/${encodeURIComponent(id)}`;

async function sha256(bytes: Uint8Array): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", bytes as BufferSource);
  return [...new Uint8Array(hash)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/** The account, and the work of small apps in its projects. */
export class ProjectFilesServer extends AccountServer {
  constructor(send: Transport = browserTransport) {
    // No projects of its own: `takingProjects` asks for every app's.
    super(send, "cursive");
  }

  /** The projects the account can save work to, the one changed last first. */
  async takingProjects(): Promise<TakingProject[]> {
    const { projects } = await this.call<{
      projects: Array<ServerProject & { app: string }>;
    }>("GET", "/api/projects?app=all");
    return projects
      .filter(
        (project): project is ServerProject & { app: WorkApp } =>
          project.writable && APPS.includes(project.app),
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  /** The pages of a Cursive project, in the order Cursive shows them. */
  async pages(project: string): Promise<ProjectPage[]> {
    return (await this.call<{ pages: ProjectPage[] }>("GET", `${at(project)}/pages`))
      .pages;
  }

  /** The work of one kind in every project the account can edit. */
  async work(kind: WorkKind): Promise<ListedWork[]> {
    return (
      await this.call<{ files: ListedWork[] }>("GET", `/api/project-files?kind=${kind}`)
    ).files;
  }

  openWork(kind: WorkKind, project: string, path: string): Promise<OpenedWork> {
    return this.call(
      "GET",
      `${at(project)}?kind=${kind}&path=${encodeURIComponent(path)}`,
    );
  }

  /** Saves work: new, on a page of a Cursive project, or over the work at `replaces`. */
  async saveWork(
    project: string,
    {
      files,
      ...rest
    }: {
      kind: WorkKind;
      name: string;
      files: WorkUpload[];
      page?: { id: string } | "new";
      replaces?: { path: string; version?: string };
    },
  ): Promise<SaveAnswer> {
    const sent = [];
    for (const file of files) {
      if ("text" in file) {
        sent.push(file);
        continue;
      }
      const hash = await sha256(file.bytes);
      await this.uploadAsset(project, hash, file.bytes, file.type);
      sent.push({ ending: file.ending, hash });
    }
    return this.call("POST", at(project), { json: { ...rest, files: sent } });
  }
}
