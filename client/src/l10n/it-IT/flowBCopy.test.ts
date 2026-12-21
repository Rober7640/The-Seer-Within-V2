// Italian /fb chat B (2026-12-21): proves every candle line, all nine name-number lines
// (names A–I hash to 1–9) and all four topic lines come out Italian from the generated
// catalog, with no English fallback. Same guard as fr-FR/es-US flowBCopy.test.ts; Italian's
// lines live in shared/l10n/it-IT/catalog.ts (assembled from run4-fb), not a hand file.
import { describe, it, expect, afterEach } from "vitest";
import { registerCatalog } from "@shared/i18n";
import { __setLocaleForTests } from "@/lib/locale";
import { fbBNameLines, fbBTopicLines, nameNumber } from "@/content/fbChatFlowB";
import { CATALOG } from "@shared/l10n/it-IT/catalog";

afterEach(() => __setLocaleForTests(null));

const NAMES_1_TO_9 = ["A", "B", "C", "D", "E", "F", "G", "H", "I"];

function itAndEn<T>(fn: () => T): { en: T; it: T } {
  __setLocaleForTests("en");
  const en = fn();
  registerCatalog("it-IT", CATALOG);
  __setLocaleForTests("it-IT");
  return { en, it: fn() };
}

describe("Italian flow-B candle copy is fully wired", () => {
  it("maps names A–I to numbers 1–9 (the fixture assumption)", () => {
    expect(NAMES_1_TO_9.map(nameNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("translates every candle + name-number line (no English fallback)", () => {
    for (const name of NAMES_1_TO_9) {
      const { en, it: itx } = itAndEn(() => fbBNameLines(name));
      expect(itx).toHaveLength(en.length);
      itx.forEach((line, i) => expect(line, `name "${name}" line ${i} fell back to English`).not.toBe(en[i]));
    }
  });

  it("translates every topic line for all four buckets", () => {
    for (const bucket of ["love", "money", "purpose", "someone"] as const) {
      const { en, it: itx } = itAndEn(() => fbBTopicLines(bucket, "Giulia"));
      itx.forEach((line, i) => expect(line, `bucket "${bucket}" line ${i} fell back to English`).not.toBe(en[i]));
    }
  });

  it("the candle line is the Italian text", () => {
    const { it: itx } = itAndEn(() => fbBNameLines("Giulia"));
    expect(itx.join(" ")).toContain("candela");
  });
});
