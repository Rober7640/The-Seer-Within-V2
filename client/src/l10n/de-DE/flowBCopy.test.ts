// German /fb chat B (2026-12-22, local): every candle line, all nine name-number lines and all
// four topic lines come out German from the generated catalog, with no English fallback.
// Same guard as the it-IT/fr-FR/es-US flowBCopy tests.
import { describe, it, expect, afterEach } from "vitest";
import { registerCatalog } from "@shared/i18n";
import { __setLocaleForTests } from "@/lib/locale";
import { fbBNameLines, fbBTopicLines, nameNumber } from "@/content/fbChatFlowB";
import { CATALOG } from "@shared/l10n/de-DE/catalog";

afterEach(() => __setLocaleForTests(null));

const NAMES_1_TO_9 = ["A", "B", "C", "D", "E", "F", "G", "H", "I"];

function deAndEn<T>(fn: () => T): { en: T; it: T } {
  __setLocaleForTests("en");
  const en = fn();
  registerCatalog("de-DE", CATALOG);
  __setLocaleForTests("de-DE");
  return { en, it: fn() };
}

describe("German flow-B candle copy is fully wired", () => {
  it("maps names A–I to numbers 1–9 (the fixture assumption)", () => {
    expect(NAMES_1_TO_9.map(nameNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("translates every candle + name-number line (no English fallback)", () => {
    for (const name of NAMES_1_TO_9) {
      const { en, it: dex } = deAndEn(() => fbBNameLines(name));
      expect(dex).toHaveLength(en.length);
      dex.forEach((line, i) => expect(line, `name "${name}" line ${i} fell back to English`).not.toBe(en[i]));
    }
  });

  it("translates every topic line for all four buckets", () => {
    for (const bucket of ["love", "money", "purpose", "someone"] as const) {
      const { en, it: dex } = deAndEn(() => fbBTopicLines(bucket, "Sabine"));
      dex.forEach((line, i) => expect(line, `bucket "${bucket}" line ${i} fell back to English`).not.toBe(en[i]));
    }
  });

  it("the candle line is the German text", () => {
    const { it: dex } = deAndEn(() => fbBNameLines("Sabine"));
    expect(dex.join(" ")).toContain("Kerze");
  });
});
