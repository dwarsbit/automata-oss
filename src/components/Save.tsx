import type { Account } from "@scholarkit/editor/lib/account";
import {
  addressOf,
  APP_NAMES,
  SavedIn as InProject,
  SaveWork,
  WhatToSave,
} from "@scholarkit/project-files";
import { t } from "@scholarkit/i18n";
import type { Doc } from "@scholarkit/automata";
import { exportsOf } from "@scholarkit/automata-editor";
import { toast } from "@scholarkit/small-app";
import { useMemo, useState } from "react";
import { partWith, saved, server, workOf } from "@/lib/projects";
import { home, isChanged } from "@/lib/shelf";

/** The app's address, with Save to go on with after signing in. */
const backToSave = () => `${window.location.origin}${window.location.pathname}?save=1`;

/** Saves a document to a project; `elsewhere` for a new file, though it has a place already. */
export function Saving({
  doc,
  account,
  elsewhere,
  onExport,
  onClose,
}: {
  doc: Doc;
  account: Account | null | undefined;
  elsewhere: boolean;
  onExport: () => void;
  onClose: () => void;
}) {
  // What is saved is the document as it was at the click.
  const [own] = useState(doc);
  const place = elsewhere ? undefined : home(own.id);
  const { latex } = useMemo(() => exportsOf(own), [own]);
  const [part, setPart] = useState(() => partWith(latex, place?.part ?? "")?.id ?? "");
  const work = useMemo(() => workOf(own, part), [own, part]);
  if (!work) return null;
  return (
    <SaveWork
      server={server}
      account={account}
      work={work}
      place={place ?? null}
      back={backToSave()}
      onExport={onExport}
      onClose={onClose}
      onSaved={(answer, over) => {
        saved(own, part, answer);
        const { app, name } = answer.project;
        // The dialog itself goes on with the code for the paper.
        if (app === "polemic" && !over) return;
        toast({
          text: t("Saved in {project}", { project: name }),
          action: {
            label: t("Open {app}", { app: APP_NAMES[app] }),
            run: () => void window.open(addressOf(answer), "_blank", "noopener"),
          },
        });
      }}
      options={
        latex.length > 1 && (
          <WhatToSave parts={latex} chosen={part} onChoose={setPart} />
        )
      }
    />
  );
}

/** Which project the document is in, and whether it has changes that aren't there yet. */
export function SavedIn({ doc }: { doc: Doc }) {
  const place = home(doc.id);
  return place && <InProject place={place} changed={isChanged(doc)} />;
}
