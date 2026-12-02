// Guards the catalog KEYS against fbChatFlowB.ts: if any key drifts from its English
// source, t() falls back to English and that line ships in English. The test proves
// every candle line, all nine name-number lines (names A–I hash to 1–9), and all four
// topic lines come out Spanish (differ from the English output), with no fallback.
import { describe, it, expect, afterEach } from "vitest";
import { registerCatalog } from "@shared/i18n";
import { __setLocaleForTests } from "@/lib/locale";
import { fbBNameLines, fbBTopicLines, nameNumber } from "@/content/fbChatFlowB";
import { FLOW_B_ES_CATALOG } from "./flowBCopy";
import { CATALOG } from "@shared/l10n/es-US/catalog";

afterEach(() => __setLocaleForTests(null));

// nameNumber("A")=1 … nameNumber("I")=9 — one single-letter name per number.
const NAMES_1_TO_9 = ["A", "B", "C", "D", "E", "F", "G", "H", "I"];

function esAndEn<T>(fn: () => T): { en: T; es: T } {
  __setLocaleForTests("en");
  const en = fn();
  registerCatalog("es-US", { ...CATALOG, ...FLOW_B_ES_CATALOG });
  __setLocaleForTests("es-US");
  const es = fn();
  return { en, es };
}

describe("Mexican Spanish flow-B candle copy is fully wired", () => {
  it("maps names A–I to numbers 1–9 (the fixture assumption)", () => {
    expect(NAMES_1_TO_9.map(nameNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("translates every candle + name-number line (no English fallback)", () => {
    for (const name of NAMES_1_TO_9) {
      const { en, es } = esAndEn(() => fbBNameLines(name));
      expect(es).toHaveLength(en.length);
      es.forEach((line, i) =>
        expect(line, `name "${name}" line ${i} fell back to English (Spanish)`).not.toBe(en[i]),
      );
    }
  });

  it("translates every topic line for all four buckets", () => {
    for (const bucket of ["love", "money", "purpose", "someone"] as const) {
      const { en, es } = esAndEn(() => fbBTopicLines(bucket, "María"));
      es.forEach((line, i) =>
        expect(line, `bucket "${bucket}" line ${i} fell back to English (Spanish)`).not.toBe(en[i]),
      );
    }
  });
});
