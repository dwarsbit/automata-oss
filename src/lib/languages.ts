import { type Catalog, type CatalogLoaders, SOURCE_LANGUAGE } from "@scholarkit/i18n";

/** English only so far. A translated catalog in src/locales is picked up from here. */
const files = import.meta.glob<{ default: Catalog }>("../locales/*.json");

export const catalogs: CatalogLoaders = Object.fromEntries(
  Object.entries(files)
    .map(([path, load]) => [/([\w-]+)\.json$/.exec(path)?.[1] ?? "", load] as const)
    .filter(([code]) => code !== "" && code !== SOURCE_LANGUAGE),
);
