import { t } from "@scholarkit/i18n";
import { showMenu, type MenuItem } from "@scholarkit/menu";
import { useTheme } from "@scholarkit/settings";
import { toLink, type Doc } from "@scholarkit/automata";
import { OpenWork, useAccount } from "@scholarkit/project-files";
import { Ellipsis, FolderOpen, Link, Redo2, Save, Send, Undo2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { exportsOf } from "@/lib/exports";
import { isSaveKey, MOD, SHIFT_MOD } from "@/lib/keys";
import { openFile } from "@/lib/open-file";
import { openWork, server } from "@/lib/projects";
import {
  canRedo,
  canUndo,
  change,
  home,
  keepNow,
  linkTo,
  redo,
  undo,
} from "@/lib/shelf";
import { theme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { kindLabel } from "@/lib/words";
import { ExportDialog } from "./ExportDialog";
import { Logo } from "./Logo";
import { Avatar, SavedIn, Saving } from "./Save";
import { IconButton } from "./ZoomButtons";

/** The same in every language. */
const NAME = "Automata";

const SOURCE = "https://github.com/dwarsbit/automata-oss";
const SCHOLARKIT = "https://scholarkit.app/?ref=automata";
const DOCS = "https://scholarkit.app/docs/automata/";

/** A browser and most chat apps cut a longer link off. */
const LONGEST_LINK = 30_000;

export function Header({ doc }: { doc: Doc | undefined }) {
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

  const openMenu: MenuItem[] = [
    { label: t("From a project…"), onSelect: () => setOpening(true) },
    { label: t("A .jff file…"), onSelect: () => void openFile() },
  ];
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

  return (
    <header className="bar">
      <Logo />
      <span className="bar-name">{NAME}</span>
      {doc && (
        <>
          <span className="bar-slash" aria-hidden>
            /
          </span>
          <span className="bar-title" data-value={doc.name || " "}>
            <input
              aria-label={t("Name")}
              value={doc.name}
              maxLength={120}
              size={1}
              onChange={(event) => change({ ...doc, name: event.target.value }, "name")}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === "Escape")
                  event.currentTarget.blur();
              }}
            />
          </span>
          <span className="bar-kind">{kindLabel(doc)}</span>
        </>
      )}
      <span className="flex-1" />
      {doc && <SavedIn doc={doc} />}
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
            className="button bar-open"
            onClick={(event) => {
              if (!account) return void openFile();
              const { left, bottom } = event.currentTarget.getBoundingClientRect();
              showMenu({ x: left, y: bottom + 4, entries: openMenu });
            }}
            aria-label={t("Open…")}
          >
            <FolderOpen aria-hidden />
            <span>{t("Open…")}</span>
          </button>
          <button
            type="button"
            className="button"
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
      <Avatar account={account} onSignOut={signOut} />
      <IconButton
        label={t("More")}
        onClick={(event) => {
          const { right, bottom } = event.currentTarget.getBoundingClientRect();
          showMenu({ x: right, y: bottom + 4, end: true, entries: menu });
        }}
      >
        <Ellipsis aria-hidden />
      </IconButton>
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
