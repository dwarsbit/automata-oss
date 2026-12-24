import { useId, type ReactNode } from "react";

/** The panel beside a drawing, with its tabs. */
export function Panel<T extends string>({
  tabs,
  tab,
  onTab,
  children,
}: {
  tabs: ReadonlyArray<{ id: T; label: string }>;
  tab: T;
  onTab: (tab: T) => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <aside className="panel">
      <div
        className="panel-tabs"
        role="tablist"
        onKeyDown={(event) => {
          const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
          if (!by) return;
          const at = tabs.findIndex((own) => own.id === tab);
          const next = tabs[(at + by + tabs.length) % tabs.length];
          onTab(next.id);
          document.getElementById(`${id}${next.id}`)?.focus();
        }}
      >
        {tabs.map((own) => (
          <button
            key={own.id}
            id={`${id}${own.id}`}
            type="button"
            role="tab"
            aria-selected={own.id === tab}
            aria-controls={`${id}panel`}
            tabIndex={own.id === tab ? 0 : -1}
            onClick={() => onTab(own.id)}
          >
            {own.label}
          </button>
        ))}
      </div>
      <div
        id={`${id}panel`}
        role="tabpanel"
        aria-labelledby={`${id}${tab}`}
        className="panel-body"
      >
        {children}
      </div>
    </aside>
  );
}

export function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="section">
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}
