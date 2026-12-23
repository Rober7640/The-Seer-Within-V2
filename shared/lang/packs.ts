// Every language pack, for the SERVER (statically imported; the client gets its
// visitor's pack from the lazily loaded locale bundle instead).
import { FR_FR } from "./fr";
import { ES_US } from "./es";
import { IT_IT } from "./it";
import { DE_DE } from "./de";
import { CS_CZ } from "./cs";
import type { LangPack } from "./types";

export const LANG_PACKS: readonly LangPack[] = [FR_FR, ES_US, IT_IT, DE_DE, CS_CZ];
