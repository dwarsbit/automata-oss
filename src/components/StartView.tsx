import { t } from "@scholarkit/i18n";
import type { Doc } from "@scholarkit/automata";
import {
  KindIcon,
  StartExamples,
  StartExpression,
  StartFile,
  StartKinds,
} from "@scholarkit/automata-editor";
import { OpenWork, useAccount } from "@scholarkit/project-files";
import { FolderOpen, X } from "lucide-react";
import { useState } from "react";
import { openWork, server } from "@/lib/projects";
import { show } from "@/lib/shelf";
import { shut } from "./Header";

/** The page to start something new, and the first thing a new reader sees. */
export function StartView({ docs }: { docs: readonly Doc[] }) {
  const first = !docs.length;
  const { account } = useAccount(server);
  const [opening, setOpening] = useState(false);
  return (
    <main className="start">
      <div>
        <h1>{first ? t("Automata, grammars and L-systems") : t("New")}</h1>
        {first && (
          <p className="start-lead">
            {t(
              "Draw an automaton, parse with a grammar or grow a plant from a few rules, and follow every step. Then take the picture to your paper or slides. Your work stays in this browser until you save it to a project.",
            )}
          </p>
        )}
        <StartKinds />
        {!first && (
          <>
            <h2>{t("Your work")}</h2>
            <div className="start-examples">
              {docs.map((doc) => (
                <span key={doc.id} className="start-own">
                  <button type="button" onClick={() => show(doc.id)}>
                    <KindIcon kind={doc.kind} />
                    <span>{doc.name || t("Untitled")}</span>
                  </button>
                  <button
                    type="button"
                    className="start-close"
                    aria-label={t("Close “{name}”", { name: doc.name })}
                    title={t("Close")}
                    onClick={() => {
                      shut(doc);
                      show(null);
                    }}
                  >
                    <X aria-hidden />
                  </button>
                </span>
              ))}
            </div>
          </>
        )}
        <StartExpression />
        <StartExamples />
        {account && (
          <>
            <h2>{t("From a project")}</h2>
            <button type="button" className="button" onClick={() => setOpening(true)}>
              <FolderOpen aria-hidden />
              {t("Open from a project…")}
            </button>
            {opening && (
              <OpenWork
                server={server}
                kind="automata"
                onOpen={openWork}
                onClose={() => setOpening(false)}
              />
            )}
          </>
        )}
        <StartFile />
      </div>
    </main>
  );
}
