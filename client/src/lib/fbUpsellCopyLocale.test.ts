// Non-English /fb buyers sit OUT both upsell copy tests (v1_fb_u1_copy_2026,
// v1_fb_u2_copy_2026): their version B scripts are English-only, so a Spanish or
// French buyer must always get today's (translated) Upsell 1 and Upsell 2 and is
// never enrolled or counted. English buyers on /fb still take part.
//
//   npx vitest run client/src/lib/fbUpsellCopyLocale.test.ts

import { afterEach, describe, expect, it } from "vitest";
import { settleLocale } from "./locale";
import { isFbU1CopyRoute } from "./fbU1Copy";
import { isFbU2CopyRoute } from "./fbU2Copy";

afterEach(() => settleLocale("en"));

describe("upsell copy tests: English only", () => {
  it("English /fb buyer still takes part in both", () => {
    settleLocale("en");
    expect(isFbU1CopyRoute("/fb/welcome1")).toBe(true);
    expect(isFbU2CopyRoute("/fb/welcome2")).toBe(true);
  });

  for (const locale of ["es-US", "fr-FR"] as const) {
    it(`${locale} /fb buyer sits out both (today's translated copy)`, () => {
      settleLocale(locale);
      expect(isFbU1CopyRoute("/fb/welcome1")).toBe(false);
      expect(isFbU2CopyRoute("/fb/welcome2")).toBe(false);
    });
  }
});
