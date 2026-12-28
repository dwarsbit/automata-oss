import React from "react";
import ReactDOM from "react-dom/client";
import { startFeatures } from "@scholarkit/features";
import { startLanguage } from "@scholarkit/i18n";
import { ContextMenuHost, TooltipHost } from "@scholarkit/menu";
import { guardStartUp } from "@scholarkit/updates/web/start-up";
import { catalogs } from "./lib/languages";
import "./index.css";
// Light, Dark or the system's, before the first paint.
import "./lib/theme";

// After a deploy, an open page can ask for a code file that only the other version has. Reload
// once to get the version now served, and say so if the app still can't start.
const startUp = guardStartUp({ app: "Automata" });

void start().catch(startUp.failed);

/**
 * The language and the features come first: the modules translate their text and look at the
 * features as they load.
 */
async function start() {
  await Promise.all([
    startLanguage({ loaders: catalogs, dev: import.meta.env.DEV }),
    startFeatures({ dev: import.meta.env.DEV }),
  ]);
  const [{ App }, { NewVersionCard }, { watchNewVersion }] = await Promise.all([
    import("./App"),
    import("@scholarkit/updates/web/NewVersionCard"),
    import("@scholarkit/updates/web/new-version"),
  ]);
  const newVersion = import.meta.env.PROD
    ? watchNewVersion(import.meta.env.BASE_URL)
    : null;
  ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode>
      <App />
      <ContextMenuHost />
      <TooltipHost />
      {newVersion && <NewVersionCard watcher={newVersion} />}
    </React.StrictMode>,
  );
}
