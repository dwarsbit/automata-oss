import { t } from "@scholarkit/i18n";

/** The choice between the pictures of one document, for the options of `SaveWork`. */
export function WhatToSave({
  parts,
  chosen,
  onChoose,
}: {
  parts: ReadonlyArray<{ id: string; name: string }>;
  chosen: string;
  onChoose: (id: string) => void;
}) {
  return (
    <div>
      <h3 className="work-label">{t("What to save")}</h3>
      <div className="segments" role="group" aria-label={t("What to save")}>
        {parts.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === chosen}
            onClick={() => onChoose(id)}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
