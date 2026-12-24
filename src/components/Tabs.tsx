import { t } from "@scholarkit/i18n";
import { openContextMenu } from "@scholarkit/menu";
import { newId, type Doc } from "@scholarkit/automata";
import { Plus, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { add, close, show } from "@/lib/shelf";
import { toast } from "@/lib/toast";
import { KindIcon } from "./KindIcon";

export function Tabs({ docs, open }: { docs: readonly Doc[]; open: string | null }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current
      ?.querySelector("[data-open]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [open]);
  const shut = (doc: Doc) => {
    const back = close(doc.id);
    toast({
      text: t("Closed “{name}”", { name: doc.name }),
      action: { label: t("Undo"), run: back },
    });
  };
  return (
    <nav className="tabs" ref={ref} aria-label={t("Open documents")}>
      {docs.map((doc) => (
        <div
          key={doc.id}
          className="tab"
          data-open={doc.id === open || undefined}
          onAuxClick={(event) => {
            if (event.button === 1) shut(doc);
          }}
          onContextMenu={(event) =>
            openContextMenu(event, [
              {
                label: t("Duplicate"),
                onSelect: () => {
                  show(doc.id);
                  add({
                    ...doc,
                    id: newId(),
                    name: t("{name}, copy", { name: doc.name }),
                  });
                },
              },
              { label: t("Close"), onSelect: () => shut(doc) },
            ])
          }
        >
          <button
            type="button"
            aria-current={doc.id === open ? "page" : undefined}
            onClick={() => show(doc.id)}
          >
            <KindIcon kind={doc.kind} />
            <span>{doc.name || t("Untitled")}</span>
          </button>
          <button
            type="button"
            className="tab-close"
            aria-label={t("Close {name}", { name: doc.name })}
            title={t("Close")}
            onClick={() => shut(doc)}
          >
            <X aria-hidden />
          </button>
        </div>
      ))}
      <div className="tab" data-open={open === null || undefined}>
        <button
          type="button"
          aria-current={open === null ? "page" : undefined}
          onClick={() => show(null)}
        >
          <Plus aria-hidden />
          <span>{t("New")}</span>
        </button>
      </div>
    </nav>
  );
}
