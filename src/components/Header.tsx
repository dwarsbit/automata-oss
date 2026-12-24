import { AppSwitcher } from "@scholarkit/account-menu";
import { t } from "@scholarkit/i18n";
import { showMenu, type MenuItem } from "@scholarkit/menu";
import { useTheme } from "@scholarkit/settings";
import { newId, toLink, type Doc } from "@scholarkit/automata";
import { Avatar, OpenWork, useAccount } from "@scholarkit/project-files";
import {
  ChevronDown,
  Ellipsis,
  Link,
  Plus,
  Redo2,
  Save,
  Send,
  Undo2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { exportsOf } from "@/lib/exports";
import { isSaveKey, MOD, SHIFT_MOD } from "@/lib/keys";
import { openFile } from "@/lib/open-file";
import { openWork, server } from "@/lib/projects";
import {
  add,
  canRedo,
  canUndo,
  close,
  home,
  keepNow,
  linkTo,
  redo,
  show,
  undo,
} from "@/lib/shelf";
import { theme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { viewsOf, type View } from "@/lib/view";
import { ExportDialog } from "./ExportDialog";
import { Logo } from "./Logo";
import { Saving } from "./Save";
import { IconButton } from "./ZoomButtons";

/** The same in every language. */
const NAME = "Automata";

const SOURCE = "https://github.com/dwarsbit/automata-oss";
const SCHOLARKIT = "https://scholarkit.app/?ref=automata";
const DOCS = "https://scholarkit.app/docs/automata/";

/** A browser and most chat apps cut a longer link off. */
const LONGEST_LINK = 30_000;

const titleOf = (doc: Doc) => doc.name || t("Untitled");

/** Closes a document, with a way back. */
export function shut(doc: Doc) {
  const back = close(doc.id);
  toast({
    text: t("Closed “{name}”", { name: titleOf(doc) }),
    action: { label: t("Undo"), run: back },
  });
}

export function Header({
  docs,
  doc,
  view,
  onView,
}: {
  docs: readonly Doc[];
  doc: Doc | undefined;
  view: View;
  onView: (view: View) => void;
}) {
  const [exporting, setExporting] = useState(false);
  // Someone who signed in to save comes back to go on with that.
  const [saving, setSaving] = useState<{ elsewhere: boolean } | null>(() =>
    new URLSearchParams(window.location.search).has("save")
      ? { elsewhere: false }
      : null,
  );
  const [opening, setOpening] = useState(false);
  const { account, signOut } = useAccount(server);
  const chosen = useTheme(theme);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("save")) return;
    url.searchParams.delete("save");
    window.history.replaceState(null, "", url);
  }, []);

  const save = (elsewhere: boolean) => {
    if (!doc) return;
    if (!exportsOf(doc).latex.length)
      return toast({
        text: t("There is nothing to save yet. Write some rules first."),
      });
    // Signing in leaves the page.
    keepNow();
    setSaving({ elsewhere });
  };
  const latest = useRef(save);
  useEffect(() => {
    latest.current = save;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!isSaveKey(event)) return;
      // Never the browser's own dialog, which saves the page.
      event.preventDefault();
      if (!document.querySelector("dialog[open]")) latest.current(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const copyLink = async (own: Doc) => {
    const link = linkTo(toLink(own));
    if (link.length > LONGEST_LINK)
      return toast({
        text: t("This one is too large for a link. Export it as a JFLAP file instead."),
      });
    try {
      await navigator.clipboard.writeText(link);
      toast({
        text: t("Copied a link with a copy of “{name}” in it", { name: own.name }),
      });
    } catch {
      toast({ text: t("Your browser didn’t allow copying.") });
    }
  };
  const open = (url: string) => () => void window.open(url, "_blank", "noopener");
  const menu: MenuItem[] = [
    ...(account
      ? [{ label: t("Open from a project…"), onSelect: () => setOpening(true) }]
      : []),
    { label: t("Open a .jff file…"), onSelect: () => void openFile() },
    ...(doc && home(doc.id)
      ? [{ label: t("Save as a new file…"), onSelect: () => save(true) }]
      : []),
    "separator",
    {
      label: t("Theme"),
      items: (
        [
          ["light", t("Light")],
          ["dark", t("Dark")],
          ["system", t("Same as system")],
        ] as const
      ).map(([choice, label]) => ({
        label,
        checked: chosen === choice,
        onSelect: () => theme.set(choice),
      })),
    },
    "separator",
    { label: t("Read the docs"), onSelect: open(DOCS) },
    { label: t("Source code on GitHub"), onSelect: open(SOURCE) },
    { label: t("Go to Scholarkit"), onSelect: open(SCHOLARKIT) },
  ];

  /** What is behind the name: the other open documents, and what to do with this one. */
  const work = (own: Doc): MenuItem[] => [
    ...docs.map((one) => ({
      label: titleOf(one),
      checked: one.id === own.id,
      onSelect: () => show(one.id),
    })),
    // A narrow window has no room for the app's name and New, which go there too.
    { label: t("All your work"), onSelect: () => show(null) },
    "separator",
    { label: t("Copy link"), onSelect: () => void copyLink(own) },
    {
      label: t("Duplicate"),
      onSelect: () =>
        add({ ...own, id: newId(), name: t("{name}, copy", { name: titleOf(own) }) }),
    },
    { label: t("Close “{name}”", { name: titleOf(own) }), onSelect: () => shut(own) },
  ];
  const below = (
    event: React.MouseEvent<HTMLElement>,
    entries: MenuItem[],
    end = false,
  ) => {
    const { left, right, bottom } = event.currentTarget.getBoundingClientRect();
    showMenu({ x: end ? right : left, y: bottom + 4, end, entries });
  };
  const views = doc ? viewsOf(doc) : [];

  return (
    <header className="bar">
      <AppSwitcher app="automata" place="header">
        <Logo />
      </AppSwitcher>
      <button
        type="button"
        className="bar-home"
        title={t("All your work")}
        onClick={() => show(null)}
      >
        <span className="bar-name">{NAME}</span>
      </button>
      {doc && (
        <>
          <span className="bar-slash" aria-hidden>
            /
          </span>
          <button
            type="button"
            className="bar-switch"
            aria-haspopup="menu"
            onClick={(event) => below(event, work(doc))}
          >
            <span>{titleOf(doc)}</span>
            <ChevronDown aria-hidden />
          </button>
          <button
            type="button"
            className="button is-quiet bar-new"
            aria-label={t("New")}
            onClick={() => show(null)}
          >
            <Plus aria-hidden />
            <span>{t("New")}</span>
          </button>
        </>
      )}
      {views.length > 0 && (
        <div className="segments bar-views" role="group" aria-label={t("View")}>
          {views.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === view}
              onClick={() => onView(id)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <span className="bar-space" />
      {doc && (
        <>
          <span className="bar-history">
            <IconButton
              label={t("Undo")}
              shortcut={`${MOD}Z`}
              disabled={!canUndo(doc.id)}
              onClick={() => undo(doc.id)}
            >
              <Undo2 aria-hidden />
            </IconButton>
            <IconButton
              label={t("Redo")}
              shortcut={`${SHIFT_MOD}Z`}
              disabled={!canRedo(doc.id)}
              onClick={() => redo(doc.id)}
            >
              <Redo2 aria-hidden />
            </IconButton>
          </span>
          <button
            type="button"
            className="button bar-link"
            onClick={() => void copyLink(doc)}
            aria-label={t("Copy link")}
          >
            <Link aria-hidden />
            <span>{t("Copy link")}</span>
          </button>
          <button
            type="button"
            className="button"
            onClick={() => setExporting(true)}
            aria-label={t("Export…")}
          >
            <Send aria-hidden />
            <span>{t("Export…")}</span>
          </button>
          <button
            type="button"
            className="button is-primary"
            onClick={() => save(false)}
            aria-label={t("Save")}
            title={`${t("Save to a project")} (${MOD}S)`}
          >
            <Save aria-hidden />
            <span>{t("Save")}</span>
          </button>
        </>
      )}
      <IconButton label={t("More")} onClick={(event) => below(event, menu, true)}>
        <Ellipsis aria-hidden />
      </IconButton>
      <Avatar server={server} account={account} signOut={signOut} />
      {exporting && doc && (
        <ExportDialog doc={doc} onClose={() => setExporting(false)} />
      )}
      {saving && doc && (
        <Saving
          doc={doc}
          account={account}
          elsewhere={saving.elsewhere}
          onExport={() => {
            setSaving(null);
            setExporting(true);
          }}
          onClose={() => setSaving(null)}
        />
      )}
      {opening && (
        <OpenWork
          server={server}
          kind="automata"
          onOpen={openWork}
          onClose={() => setOpening(false)}
        />
      )}
    </header>
  );
}
