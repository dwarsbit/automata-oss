import { AppIcon } from "@scholarkit/account-menu";
import { projectPage } from "@scholarkit/account-menu/addresses";
import { t } from "@scholarkit/i18n";
import { APP_NAMES } from "./places";
import type { Place } from "./server";

/** Which project a document is in, and whether it has changes that aren't there yet. */
export function SavedIn({ place, changed }: { place: Place; changed: boolean }) {
  const { app, id, name } = place.project;
  return (
    <a
      className="work-saved"
      href={projectPage(app, id)}
      target="_blank"
      rel="noopener"
      title={t("Open {project} in {app}", { project: name, app: APP_NAMES[app] })}
    >
      <AppIcon app={app} />
      <span>
        {changed ? t("Unsaved changes") : t("Saved in {project}", { project: name })}
      </span>
    </a>
  );
}
