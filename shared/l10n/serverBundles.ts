// Every translated locale bundle, statically imported for the SERVER bundle.
//
// The client loads bundles lazily (client/src/lib/i18n.ts, import.meta.glob) so
// English visitors never download another language. The server bundles them all
// up front: esbuild inlines these imports, so production does not depend on the
// JSON files being present next to dist/.
//
// The funnel-localize skill adds one line here per language it ships.

import type { LocaleBundle } from "../i18n";
import type { LocaleCode } from "../locales";
import { CATALOG as FR_FR_CATALOG } from "./fr-FR/catalog";
import { CATALOG as ES_US_CATALOG } from "./es-US/catalog";
import { CATALOG as IT_IT_CATALOG } from "./it-IT/catalog";
import { CATALOG as DE_DE_CATALOG } from "./de-DE/catalog";
import { CATALOG as CS_CZ_CATALOG } from "./cs-CZ/catalog";

// The server needs only the catalog: every data twin is client copy.
export const SERVER_BUNDLES: Partial<Record<Exclude<LocaleCode, "en">, LocaleBundle>> = {
  "fr-FR": { catalog: FR_FR_CATALOG },
  "es-US": { catalog: ES_US_CATALOG },
  "it-IT": { catalog: IT_IT_CATALOG },
  "de-DE": { catalog: DE_DE_CATALOG },
  "cs-CZ": { catalog: CS_CZ_CATALOG },
};
