import { signInPage } from "@scholarkit/account-menu/addresses";
import { messageOf } from "@scholarkit/editor/components/Dialog";
import { ServerError } from "@scholarkit/editor/lib/account";
import { t } from "@scholarkit/i18n";
import { useEffect, useRef } from "react";
import { AutomatonView } from "./components/AutomatonView";
import { ConversionView } from "./components/ConversionView";
import { GrammarView } from "./components/GrammarView";
import { Header } from "./components/Header";
import { LSystemView } from "./components/LSystemView";
import { StartView } from "./components/StartView";
import { Tabs } from "./components/Tabs";
import { historyKey } from "./lib/keys";
import { openJflap } from "./lib/open-file";
import { openWork, server } from "./lib/projects";
import { openLinked, redo, startSaving, undo, useShelf } from "./lib/shelf";
import { toast, useToast } from "./lib/toast";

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

export function App() {
  const { docs, open } = useShelf();
  const doc = docs.find(({ id }) => id === open);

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
    <div
      className="app"
      // A .jff file dropped anywhere opens.
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes("Files")) event.preventDefault();
      }}
      onDrop={(event) => {
        const files = [...event.dataTransfer.files];
        if (!files.length) return;
        event.preventDefault();
        void (async () => {
          for (const file of files) await openJflap(file);
        })();
      }}
    >
      <Header doc={doc} />
      <Tabs docs={docs} open={doc?.id ?? null} />
      {!doc ? (
        <StartView first={docs.length === 0} />
      ) : doc.kind === "conversion" ? (
        <ConversionView key={doc.id} doc={doc} />
      ) : doc.kind === "grammar" ? (
        <GrammarView key={doc.id} doc={doc} />
      ) : doc.kind === "lsystem" ? (
        <LSystemView key={doc.id} doc={doc} />
      ) : (
        <AutomatonView key={doc.id} doc={doc} />
      )}
      <Toaster />
    </div>
  );
}

function Toaster() {
  const shown = useToast();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // As a popover it is over an open dialog too; hiding first puts it over a newer one.
    ref.current?.hidePopover();
    if (shown) ref.current?.showPopover();
  }, [shown]);
  return (
    <div className="toaster" role="status" ref={ref} popover="manual">
      {shown && (
        <div>
          {shown.text}
          {shown.action && (
            <button
              type="button"
              onClick={() => {
                shown.action?.run();
                toast(null);
              }}
            >
              {shown.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
