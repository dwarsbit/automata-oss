import { Dialog, messageOf } from "@scholarkit/editor/components/Dialog";
import { t } from "@scholarkit/i18n";
import { useEffect, useState } from "react";
import { APP_NAMES } from "./places";
import { ProjectPicker, type Row } from "./ProjectPicker";
import type { ListedWork, OpenedWork, ProjectFilesServer, WorkKind } from "./server";

export interface OpenWorkProps {
  server: ProjectFilesServer;
  kind: WorkKind;
  /** Resolves when the work is open; its error shows in the dialog. */
  onOpen: (work: OpenedWork) => void;
  onClose: () => void;
}

/** The work of one kind in the account's projects, to open one. */
export function OpenWork({ server, kind, onOpen, onClose }: OpenWorkProps) {
  const [files, setFiles] = useState<ListedWork[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let gone = false;
    server.work(kind).then(
      (found) => !gone && setFiles(found),
      (error: unknown) => !gone && setProblem(messageOf(error)),
    );
    return () => {
      gone = true;
    };
  }, [server, kind]);

  const open = async ({ file }: Row & { file: ListedWork }) => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      onOpen(await server.openWork(kind, file.project.id, file.path));
      onClose();
    } catch (error) {
      setProblem(messageOf(error));
      setBusy(false);
    }
  };

  return (
    <Dialog title={t("Open from a project")} onClose={onClose} className="work-open">
      {files?.length ? (
        <ProjectPicker
          label={t("Search your work")}
          rows={files.map((file) => ({
            key: `${file.project.id}/${file.path}`,
            app: file.project.app,
            name: file.name,
            detail: `${file.project.name} · ${APP_NAMES[file.project.app]}`,
            updatedAt: file.projectUpdatedAt,
            file,
          }))}
          onPick={(row) => void open(row)}
        />
      ) : (
        <p className="work-note mt-2" role="status">
          {files
            ? t(
                "Nothing saved to a project yet. What you save to Cursive, Polemic or Binder shows here.",
              )
            : !problem && t("Looking in your projects…")}
        </p>
      )}
      {problem && (
        <p role="alert" className="mt-3 text-[13px] text-destructive">
          {problem}
        </p>
      )}
    </Dialog>
  );
}
