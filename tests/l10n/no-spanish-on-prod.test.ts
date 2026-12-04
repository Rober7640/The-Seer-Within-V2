// Production is English + French ONLY (Mike's call, 2026-12-04): Spanish is fully
// excluded here, not dormant — no es assets, no es entry in LOCALES, no es branch
// in any helper. Lewis re-adds Spanish to Production later as his own effort.
import { describe, it, expect } from "vitest";
import { LOCALES, resolveLocale } from "../../shared/locales";

describe("no Spanish on Production", () => {
  it("?lang=es resolves to English (not es-US)", () => {
    expect(resolveLocale("es")).toBe("en");
  });

  it("the es-US code itself resolves to English", () => {
    expect(resolveLocale("es-US")).toBe("en");
  });

  it("LOCALES has exactly English and French — no Spanish entry", () => {
    expect(Object.keys(LOCALES)).toEqual(["en", "fr-FR"]);
  });
});
