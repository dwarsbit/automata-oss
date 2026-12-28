import { projectPage } from "@scholarkit/account-menu/addresses";
import { ServerError } from "@scholarkit/editor/lib/account";
import {
  BUTTON,
  Dialog,
  messageOf,
  PRIMARY_BUTTON,
} from "@scholarkit/editor/components/Dialog";
import { Select } from "@scholarkit/editor/components/Select";
import { t } from "@scholarkit/i18n";
import { rich } from "@scholarkit/i18n/react";
import { Check, Copy } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { addressOf, APP_NAMES, keepLastProject, lastProject, slugOf } from "./places";
import { ProjectPicker, type Row } from "./ProjectPicker";
import type { SaveWorkProps, Work } from "./SaveWork";
import type { ProjectPage, SaveAnswer, TakingProject, WorkApp } from "./server";

const APPS: WorkApp[] = ["cursive", "polemic", "binder"];

/** Picks the project for new work, and in Cursive the page. */
export function PickProject({
  server,
  work,
  options,
  note,
  onSaved,
  onClose,
  onSignedOut,
}: SaveWorkProps & { note?: string; onSignedOut: () => void }) {
  const [projects, setProjects] = useState<TakingProject[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [name, setName] = useState(work.name);
  const [page, setPage] = useState<PageChoice | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState<SaveAnswer | null>(null);
  const nameId = useId();

  // The app around it can render again while this is open: that must not look for the projects
  // again, which would put the choice back.
  const signedOut = useRef(onSignedOut);
  useEffect(() => {
    signedOut.current = onSignedOut;
  });

  useEffect(() => {
    let gone = false;
    server.takingProjects().then(
      (found) => {
        if (gone) return;
        setProjects(found);
        const last = lastProject();
        setPicked(
          (own) =>
            (
              found.find(({ id }) => id === own) ??
              found.find(({ id }) => id === last) ??
              found[0]
            )?.id ?? null,
        );
      },
      (error: unknown) => {
        if (gone) return;
        if (error instanceof ServerError && error.status === 401) signedOut.current();
        else setProblem(messageOf(error));
      },
    );
    return () => {
      gone = true;
    };
  }, [server]);

  const project = projects?.find(({ id }) => id === picked);
  const ready =
    project &&
    name.trim() &&
    (project.app !== "cursive" || page?.project === project.id);

  const save = async () => {
    if (!project || !ready || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      const named = name.trim();
      const answer = await server.saveWork(project.id, {
        kind: work.kind,
        name: named,
        files: await work.files(project.app),
        ...(project.app === "cursive" && page ? { page: page.page } : {}),
      });
      keepLastProject(project.id);
      onSaved(answer, false);
      // A paper still needs the figure in its text; the other apps show it already.
      if (project.app === "polemic") setSaved(answer);
      else onClose();
    } catch (error) {
      if (error instanceof ServerError && error.status === 401) onSignedOut();
      else setProblem(messageOf(error));
    }
    setBusy(false);
  };

  if (saved)
    return (
      <Dialog
        title={t("Saved in {project}", { project: saved.project.name })}
        onClose={onClose}
        className="work-kept"
      >
        <p className="work-note mt-2">
          {rich("It’s in <0>{path}</0>.", [(c) => <code>{c}</code>], {
            path: saved.path,
          })}
        </p>
        <Figure work={work} stem={saved.path.replace(/\.[^/]*$/, "")} />
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className={BUTTON}
            onClick={() => window.open(addressOf(saved), "_blank", "noopener")}
          >
            {t("Open in {app}", { app: APP_NAMES[saved.project.app] })}
          </button>
          <button type="button" className={PRIMARY_BUTTON} onClick={onClose}>
            {t("Done")}
          </button>
        </div>
      </Dialog>
    );

  if (projects && !projects.length) return <NoProjects onClose={onClose} />;

  return (
    <Dialog title={t("Save to a project")} onClose={onClose} className="work-dialog">
      {note && <p className="work-note mt-1">{note}</p>}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div className="work-panes">
          {projects ? (
            <ProjectPicker
              label={t("Search your projects")}
              rows={projects.map(({ id, name: own, app, updatedAt }): Row => ({
                key: id,
                app,
                name: own,
                detail: APP_NAMES[app],
                updatedAt,
              }))}
              picked={picked ?? ""}
              onPick={({ key }) => {
                setPicked(key);
                setProblem(null);
              }}
            />
          ) : (
            <p className="work-picker work-note" role="status">
              {!problem && t("Looking for your projects…")}
            </p>
          )}
          <div className="work-where">
            {options}
            <div>
              <label className="work-label" htmlFor={nameId}>
                {t("Name")}
              </label>
              <input
                id={nameId}
                className="work-field"
                value={name}
                maxLength={120}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            {project?.app === "cursive" && (
              <PickPage
                key={project.id}
                server={server}
                project={project}
                appName={work.appName}
                onPick={setPage}
              />
            )}
            {project?.app === "polemic" && (
              <div>
                <h3 className="work-label">
                  {t("Where in {project}", { project: project.name })}
                </h3>
                <p className="work-note">
                  {rich(
                    "With the project’s figures, in <0>{folder}</0>. The code to show it in your text comes next.",
                    [(c) => <code>{c}</code>],
                    { folder: `figures/${slugOf(name, work.kind)}` },
                  )}
                </p>
              </div>
            )}
            {project?.app === "binder" && (
              <div>
                <h3 className="work-label">
                  {t("Where in {project}", { project: project.name })}
                </h3>
                <p className="work-note">
                  {t(
                    "As an item of its own, with the picture. It opens in {app} again, and you can add notes and topics to it.",
                    { app: work.appName },
                  )}
                </p>
              </div>
            )}
          </div>
        </div>
        {problem && (
          <p role="alert" className="mt-3 text-[13px] text-destructive">
            {problem}
          </p>
        )}
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          <button type="button" className={BUTTON} onClick={onClose}>
            {t("Cancel")}
          </button>
          <button type="submit" className={PRIMARY_BUTTON} disabled={!ready || busy}>
            <span className="work-save">
              {busy
                ? t("Saving…")
                : project
                  ? t("Save to {project}", { project: project.name })
                  : t("Save")}
            </span>
          </button>
        </div>
      </form>
    </Dialog>
  );
}

interface PageChoice {
  project: string;
  page: { id: string } | "new";
}

function PickPage({
  server,
  project,
  appName,
  onPick,
}: {
  server: SaveWorkProps["server"];
  project: TakingProject;
  appName: string;
  onPick: (choice: PageChoice) => void;
}) {
  const [pages, setPages] = useState<ProjectPage[] | null>(null);
  const [fresh, setFresh] = useState(false);
  const [id, setId] = useState("");
  const group = useId();

  useEffect(() => {
    let gone = false;
    const show = (found: ProjectPage[]) => {
      if (gone) return;
      setPages(found);
      // Folders come first in the list, but a page of the project itself is the likelier one.
      const first = found.find(({ depth }) => depth === 0) ?? found[0];
      setId(first?.id ?? "");
      setFresh(!first);
      onPick({ project: project.id, page: first ? { id: first.id } : "new" });
    };
    // Without the list, a new page still works.
    server.pages(project.id).then(show, () => show([]));
    return () => {
      gone = true;
    };
  }, [server, project.id, onPick]);

  const choose = (asNew: boolean, page = id) => {
    setFresh(asNew);
    setId(page);
    onPick({ project: project.id, page: asNew ? "new" : { id: page } });
  };

  return (
    <fieldset className="work-pages">
      <legend className="work-label">
        {t("Where in {project}", { project: project.name })}
      </legend>
      {pages === null ? (
        <p className="work-note" role="status">
          {t("Looking for its pages…")}
        </p>
      ) : (
        <>
          {pages.length > 0 && (
            <>
              <label>
                <input
                  type="radio"
                  name={group}
                  checked={!fresh}
                  onChange={() => choose(false)}
                />
                {t("At the end of a page")}
              </label>
              <Select
                aria-label={t("Page")}
                className="work-page"
                value={id}
                disabled={fresh}
                options={pages.map(({ id: value, title, depth }) => ({
                  value,
                  label: title,
                  depth,
                }))}
                onChange={(page) => choose(false, page)}
              />
            </>
          )}
          <label>
            <input
              type="radio"
              name={group}
              checked={fresh}
              onChange={() => choose(true)}
            />
            {t("On a new page")}
          </label>
        </>
      )}
      <p className="work-note mt-3">
        {t(
          "It lands on the page as a picture that opens in {app} again. Everyone in the project sees it.",
          { app: appName },
        )}
      </p>
    </fieldset>
  );
}

/** What to put in the paper to show the figure. */
function Figure({ work, stem }: { work: Work; stem: string }) {
  const { code, preamble } = work.figure(stem);
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-4">
      <h3 className="work-label flex items-center">
        {t("For your text")}
        <button
          type="button"
          className="work-copy"
          onClick={() =>
            void navigator.clipboard.writeText(code).then(
              () => setCopied(true),
              // It can be selected instead.
              () => {},
            )
          }
        >
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copied ? t("Copied") : t("Copy")}
        </button>
      </h3>
      <pre className="work-code">{code}</pre>
      {preamble && (
        <p className="work-note mt-2">
          {rich(
            "Your preamble needs <0>{code}</0>.",
            [(c) => <code className="select-text">{c}</code>],
            { code: preamble },
          )}
        </p>
      )}
    </div>
  );
}

function NoProjects({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title={t("Save to a project")} onClose={onClose}>
      <p className="work-note mt-2">
        {t(
          "You have no projects you can save to yet. Make one first, then save again. Your work stays here.",
        )}
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        {APPS.map((app) => (
          <button
            key={app}
            type="button"
            className={BUTTON}
            onClick={() => window.open(projectPage(app), "_blank", "noopener")}
          >
            {t("Open {app}", { app: APP_NAMES[app] })}
          </button>
        ))}
      </div>
    </Dialog>
  );
}
