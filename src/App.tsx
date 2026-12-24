import { signInPage } from "@scholarkit/account-menu/addresses";
import type { Doc } from "@scholarkit/automata";
import {
  DocView,
  openJflap,
  StoreContext,
  viewsOf,
  type View,
} from "@scholarkit/automata-editor";
import { messageOf } from "@scholarkit/editor/components/Dialog";
import { ServerError } from "@scholarkit/editor/lib/account";
import { t } from "@scholarkit/i18n";
import { historyKey, toast, Toaster } from "@scholarkit/small-app";
import { useEffect, useState } from "react";
import { Header } from "./components/Header";
import { SavedIn } from "./components/Save";
import { StartView } from "./components/StartView";
import { openWork, server } from "./lib/projects";
import { openLinked, redo, shelf, startSaving, undo, useShelf } from "./lib/shelf";

const openLink = () => {
  if (!openLinked())
    toast({ text: t("This link is incomplete. Ask for it again, or copy all of it.") });
};

/** Opens the work a project's page or item leads to: `?project=<id>&file=<path>`. */
async function openAddressed() {
  const url = new URL(window.location.href);
  const project = url.searchParams.get("project");
  const file = url.searchParams.get("file");
  if (!project || !file) return;
  try {
    const work = await server.openWork("automata", project, file);
    openWork(work);
  } catch (error) {
    if (error instanceof ServerError && error.status === 401)
      return window.location.assign(signInPage(url.href));
    toast({ text: messageOf(error) });
  }
  window.history.replaceState(null, "", url.pathname);
}

const STORE = { ...shelf, saved: (doc: Doc) => <SavedIn doc={doc} /> };

export function App() {
  const { docs, open } = useShelf();
  const doc = docs.find(({ id }) => id === open);
  /** The view of each document that isn't on its first one. */
  const [views, setViews] = useState<Readonly<Record<string, View>>>({});
  const chosen = doc && views[doc.id];
  const view = doc && viewsOf(doc).some(({ id }) => id === chosen) ? chosen! : "main";

  useEffect(() => {
    openLink();
    void openAddressed();
    window.addEventListener("hashchange", openLink);
    const stop = startSaving(() =>
      toast({
        text: t(
          "This browser couldn’t keep your work. Export it or copy a link before you leave.",
        ),
      }),
    );
    return () => {
      window.removeEventListener("hashchange", openLink);
      stop();
    };
  }, []);

  useEffect(() => {
    document.title = doc?.name ? `${doc.name} | Automata` : "Automata";
  }, [doc?.name]);

  const id = doc?.id;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const what = historyKey(event);
      if (!what || id === undefined || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      (what === "undo" ? undo : redo)(id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [id]);

  return (
    <StoreContext value={STORE}>
      <div
        className="app sk-app sk-automata"
        // A .jff file dropped anywhere opens.
        onDragOver={(event) => {
          if (event.dataTransfer.types.includes("Files")) event.preventDefault();
        }}
        onDrop={(event) => {
          const files = [...event.dataTransfer.files];
          if (!files.length) return;
          event.preventDefault();
          void (async () => {
            for (const file of files) await openJflap(file, shelf.add);
          })();
        }}
      >
        <Header
          docs={docs}
          doc={doc}
          view={view}
          onView={(next) => {
            if (doc) setViews({ ...views, [doc.id]: next });
          }}
        />
        {!doc ? <StartView docs={docs} /> : <DocView doc={doc} view={view} />}
        <Toaster />
      </div>
    </StoreContext>
  );
}
