// Evelyn's price replies: a French order is charged in euros, so the prompt must
// never hand the model a dollar price. English and Spanish (US market) stay in dollars.
import { describe, expect, it } from "vitest";
import { withLocale } from "../../server/lib/locale";
import { buildManifestRevealPrompt, buildObjectionPrompt } from "../../server/lib/prompts";

const user = (extra = {}) =>
  ({ firstName: "Marie", bucket: "love", concern: "x", desires: "y", priceDollars: 35, downsellDollars: 25, ...extra }) as any;
const DOLLAR_PRICE = /\$\s?\d|\d\s?\$/;

describe("French chat prices", () => {
  for (const [name, extra] of [["fixed price", {}], ["sliding close", { priceVariantId: "55-35" }]] as const) {
    for (const count of [1, 2, 3]) {
      it(`objection ${count}, ${name}: euros only`, () => {
        const p = withLocale("fr-FR", () => buildObjectionPrompt(user(extra), "C'est trop cher", count));
        expect(p).toContain("35 €");
        expect(p).toContain("25 €");
        expect(p).not.toMatch(DOLLAR_PRICE);
      });
    }
  }
  it("bracelet reveal: euros only", () => {
    const p = withLocale("fr-FR", () => buildManifestRevealPrompt(user(), "x"));
    expect(p).toContain("35 €");
    expect(p).not.toMatch(DOLLAR_PRICE);
  });
});

describe("English and Spanish prices are unchanged", () => {
  for (const locale of ["en", "es-US"] as const) {
    it(`${locale}: dollars, no euro`, () => {
      const p = withLocale(locale, () => buildObjectionPrompt(user(), "Too much", 3) + buildManifestRevealPrompt(user(), "x"));
      expect(p).toContain("- Current offer price: $35 (downsell available at $25). If you mention a price");
      expect(p).toContain("already purchased the clearing ritual ($35)");
      expect(p).not.toContain("€");
    });
  }
});
