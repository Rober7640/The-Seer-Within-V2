// The French /fb-tarot alone lander went live on 2026-12-16 with a translation of the opener
// Joel had already replaced in English (29bcb427). meta.json records which English each line
// was translated from, so a stale line on a LAUNCHED lander fails here instead of shipping.
import { describe, it, expect } from "vitest";
import crypto from "node:crypto";
import { DECKS, HEADLINES, openerCStart } from "@/content/tarotReads";
import frMeta from "@shared/l10n/fr-FR/meta.json";
import esMeta from "@shared/l10n/es-US/meta.json";

const HOOK = "cards-meant-alone";
const hash = (s: string) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 12);
const flat = (m: unknown): Record<string, string> =>
  Object.assign({}, ...Object.values(m as object).map((v) => (v && typeof v === "object" ? flat(v) : {})),
    Object.fromEntries(Object.entries(m as object).filter(([, v]) => typeof v === "string")));

describe("cards-meant-alone is translated from today's English", () => {
  for (const [loc, meta] of [["fr-FR", flat(frMeta)], ["es-US", flat(esMeta)]] as const) {
    it(`${loc}: headline, opening question and every card line`, () => {
      const en: Record<string, string> = {
        [`data:tarot.headlines:${HOOK}`]: HEADLINES[HOOK],
        [`data:tarot.questions:${HOOK}`]: openerCStart("return-mhf", HOOK, "a")[1],
      };
      const reads = DECKS["return-mhf"].reads[HOOK] as Record<string, string[]>;
      for (const [card, lines] of Object.entries(reads))
        lines.forEach((l, i) => (en[`data:tarot.decks:return-mhf.reads.${HOOK}.${card}.${i}`] = l));
      expect(Object.keys(en)).toHaveLength(14);
      for (const [id, text] of Object.entries(en)) expect(meta[id], id).toBe(hash(text));
    });
  }
});
