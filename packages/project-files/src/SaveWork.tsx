import type { Account } from "@scholarkit/editor/lib/account";
import { ServerError } from "@scholarkit/editor/lib/account";
import {
  BUTTON,
  Dialog,
  messageOf,
  PRIMARY_BUTTON,
} from "@scholarkit/editor/components/Dialog";
import { t } from "@scholarkit/i18n";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PickProject } from "./PickProject";
import type {
  Place,
  ProjectFilesServer,
  SaveAnswer,
  WorkApp,
  WorkKind,
  WorkUpload,
} from "./server";
import { SignIn } from "./SignIn";

/** What an app saves. */
export interface Work {
  kind: WorkKind;
  /** The app it is made in, such as Automata. */
  appName: string;
  /** What the document is called now. */
  name: string;
  /** Its files for a project of this app. */
  files: (app: WorkApp) => WorkUpload[] | Promise<WorkUpload[]>;
  /** What a paper needs to show it, from its path without an ending; for Polemic. */
  figure: (stem: string) => { code: string; preamble?: string };
}

export interface SaveWorkProps {
  server: ProjectFilesServer;
  /** Undefined while it isn't known yet. */
  account: Account | null | undefined;
  work: Work;
  /** Where the document was saved before; it is saved there again. Null asks for a project. */
  place: Place | null;
  /** Where signing in comes back to. */
  back: string;
  /** The app's own choices about what is saved, above the name. */
  options?: ReactNode;
  /** Offered to someone who isn't signed in. */
  onExport?: () => void;
  onSaved: (answer: SaveAnswer, over: boolean) => void;
  onClose: () => void;
}

const codeOf = (error: unknown) => (error instanceof ServerError ? error.code : "");

/** From a click on Save to the file in the project, with every question in between. */
export function SaveWork(props: SaveWorkProps) {
  const { account, back, onExport, onClose, place } = props;
  const [signedOut, setSignedOut] = useState(false);
  const [picking, setPicking] = useState(place === null);
  const [missing, setMissing] = useState(false);
  if (account === undefined) return null;
  if (account === null || signedOut)
    return <SignIn back={back} onExport={onExport} onClose={onClose} />;
  if (picking || !place)
    return (
      <PickProject
        {...props}
        note={
          missing
            ? t(
                "The file you saved before isn’t in the project any more. Save this as a new one.",
              )
            : undefined
        }
        onSignedOut={() => setSignedOut(true)}
      />
    );
  return (
    <SaveOver
      {...props}
      place={place}
      onNew={() => setPicking(true)}
      onMissing={() => {
        setMissing(true);
        setPicking(true);
      }}
      onSignedOut={() => setSignedOut(true)}
    />
  );
}

/** Saves to the same file again. Nothing shows unless there is something to ask. */
function SaveOver({
  server,
  work,
  place,
  onSaved,
  onClose,
  onNew,
  onMissing,
  onSignedOut,
}: SaveWorkProps & {
  place: Place;
  onNew: () => void;
  onMissing: () => void;
  onSignedOut: () => void;
}) {
  const [problem, setProblem] = useState<{ code: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async (version: string | undefined) => {
    setBusy(true);
    try {
      const answer = await server.saveWork(place.project.id, {
        kind: work.kind,
        name: work.name,
        files: await work.files(place.project.app),
        replaces: { path: place.path, version },
      });
      onSaved(answer, true);
      onClose();
    } catch (error) {
      const code = codeOf(error);
      if (error instanceof ServerError && error.status === 401) onSignedOut();
      else if (code === "file_missing") onMissing();
      else setProblem({ code, text: messageOf(error) });
      setBusy(false);
    }
  };

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void save(place.version);
    // Once, for the click that opened this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!problem) return null;
  const changed = problem.code === "changed";
  const project = place.project.name;
  return (
    <Dialog
      title={
        changed
          ? t("Replace the changed file?")
          : t("Not saved in {project}", { project })
      }
      onClose={onClose}
    >
      <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
        {changed
          ? t(
              "Someone changed “{name}” in {project} after you opened or saved it. Replacing it removes their changes.",
              { name: work.name, project },
            )
          : problem.text}
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button type="button" className={`${BUTTON} mr-auto`} onClick={onClose}>
          {t("Cancel")}
        </button>
        <button type="button" className={BUTTON} disabled={busy} onClick={onNew}>
          {t("Save as a new file…")}
        </button>
        <button
          type="button"
          className={PRIMARY_BUTTON}
          disabled={busy}
          onClick={() => void save(changed ? undefined : place.version)}
        >
          {changed ? t("Replace") : t("Try again")}
        </button>
      </div>
    </Dialog>
  );
}
