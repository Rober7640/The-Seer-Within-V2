// Builds a locale bundle (client/src/l10n/<locale>/index.ts) from what the pipeline
// generated, shared/l10n/<locale>/{catalog,data,jsx}.ts, plus the locale's language pack.
// It adds only what cannot be data: the twins DERIVED from other twins (the V1 upsell
// copy objects are built from the upsell message modules) and the JSX twins.
import { overlay, type LocaleBundle } from "@shared/i18n";
import type { LangPack } from "@shared/lang/types";
import * as U1 from "@/lib/upsellMessages";
import * as U2 from "@/lib/upsell2Messages";
import { V1_UPSELL1, V1_UPSELL2 } from "@/lib/upsellCopy/v1";
import type { Bucket } from "@/types/chat";
import { jsxTwins } from "./jsx";

/** Each field of `english` that IS one of the module's exports → that export, translated. */
function derive(english: object, ns: Record<string, unknown>, nsTr: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(english)) {
    // arrays/objects AND single-line strings (QUESTION_1, RITUAL_PATH_A_EXTRA): a string
    // field was skipped before, so it stayed English on translated pages.
    if (v === null || (typeof v !== "object" && typeof v !== "string")) continue;
    const name = Object.keys(ns).find((n) => ns[n] === v);
    if (name && nsTr[name] !== ns[name]) out[k] = nsTr[name];
  }
  return out;
}

// Questions 2 & 3 (U1) and 1–3 (U2) are NOT fields of V1_UPSELL1/V1_UPSELL2 — the hook
// reads them as `copy.QUESTION_n ?? SHARED_CONST`, so the V1 copy objects deliberately omit
// them and backend offers share the consts. derive() therefore never localizes them, which
// left a French upsell showing English past the first question. Surface the translated shared
// consts here, keyed copy-field ← module export. Non-English only (English has no twin).
function sharedConsts(
  tr: Record<string, unknown>,
  en: Record<string, unknown>,
  pairs: ReadonlyArray<readonly [string, string]>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [field, exp] of pairs) if (tr[exp] !== en[exp]) out[field] = tr[exp];
  return out;
}

const U1_SHARED_QUESTIONS = [
  ["QUESTION_2", "UPSELL_QUESTION_2"],
  ["QUESTION_2_REPLIES", "UPSELL_QUESTION_2_REPLIES"],
  ["AFTER_Q2", "UPSELL_AFTER_Q2"],
  ["QUESTION_3", "UPSELL_QUESTION_3"],
  ["QUESTION_3_REPLIES", "UPSELL_QUESTION_3_REPLIES"],
  ["AFTER_Q3", "UPSELL_AFTER_Q3"],
] as const;

const U2_SHARED_QUESTIONS = [
  ["QUESTION_1", "UPSELL2_QUESTION_1"],
  ["QUESTION_1_REPLIES", "UPSELL2_QUESTION_1_REPLIES"],
  ["AFTER_Q1", "UPSELL2_AFTER_Q1"],
  ["QUESTION_2", "UPSELL2_QUESTION_2"],
  ["QUESTION_2_REPLIES", "UPSELL2_QUESTION_2_REPLIES"],
  ["AFTER_Q2", "UPSELL2_AFTER_Q2"],
  ["QUESTION_3", "UPSELL2_QUESTION_3"],
  ["QUESTION_3_REPLIES", "UPSELL2_QUESTION_3_REPLIES"],
  ["AFTER_Q3", "UPSELL2_AFTER_Q3"],
] as const;

export function buildBundle(src: {
  catalog: Readonly<Record<string, string>>;
  data: Readonly<Record<string, unknown>>;
  jsx: Readonly<Record<string, string>>;
  lang: LangPack;
}): LocaleBundle {
  const { catalog, lang } = src;
  const DATA = src.data as Record<string, any>;
  const t = (s: string) => catalog[s] ?? s;
  const u1 = overlay(U1 as unknown as Record<string, unknown>, DATA["upsell1.messages"]);
  const u2 = overlay(U2 as unknown as Record<string, unknown>, DATA["upsell2.messages"]);
  const bucketMsgs = u1.UPSELL_BUCKET_MESSAGES as Record<Bucket, string[]>;

  const data: Record<string, unknown> = {
    ...DATA,
    "upsell1.v1": {
      ...derive(V1_UPSELL1, U1 as unknown as Record<string, unknown>, u1),
      ...sharedConsts(u1, U1 as unknown as Record<string, unknown>, U1_SHARED_QUESTIONS),
      bucketMessages: (bucket: Bucket | undefined) => (bucket ? bucketMsgs[bucket] : []) || [],
      acceptLabel: t(V1_UPSELL1.acceptLabel),
    },
    "upsell2.v1": {
      ...derive(V1_UPSELL2, U2 as unknown as Record<string, unknown>, u2),
      ...sharedConsts(u2, U2 as unknown as Record<string, unknown>, U2_SHARED_QUESTIONS),
      downsellDeclineLabel: t(V1_UPSELL2.downsellDeclineLabel),
    },
  };
  for (const [key, twin] of Object.entries(jsxTwins(src.jsx))) data[key] = overlay((data[key] as object) ?? {}, twin);
  return { catalog, data, lang };
}
