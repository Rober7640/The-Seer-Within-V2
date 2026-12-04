// Task 6B of the French-on-Production plan: the prediction sanitizer that softens
// hard claims (compliance) must be locale-aware — a French reading should get its
// hard predictions softened per the French pack's own `predictions` rules, not just
// the English list. Mirrors the dev reference (origin/development:server/lib/
// predictionSanitizer.ts) but gated so English behavior cannot move.
//
//   · fr-FR: a French hard-prediction sentence is softened per shared/lang/fr.ts's
//     predictions block.
//   · en: sanitizePredictions output is BYTE-IDENTICAL to today for a representative
//     set of inputs (the English red-flag list, untouched text, mixed-case text).
import { describe, expect, it } from "vitest";
import { sanitizePredictions, sanitizePredictionsV1 } from "../../server/lib/predictionSanitizer";
import { withLocale } from "../../server/lib/locale";

const FR = "fr-FR" as const;

describe("predictionSanitizer — French locale awareness", () => {
  it("softens a French hard guarantee per the French pack", () => {
    const { cleaned, flags } = sanitizePredictions("Je vous garantis qu'il reviendra.", FR);
    expect(cleaned).toBe("Je sens très fort qu'il reviendra.");
    expect(flags[0]).toMatch(/^guarantee/);
  });

  it("softens a French death prediction per the French pack", () => {
    const { cleaned } = sanitizePredictions("Il va mourir cette année.", FR);
    expect(cleaned).toBe("Je sens une période de profonde transformation cette année.");
  });

  it("flags a French medical claim", () => {
    const { flags } = sanitizePredictions("Arrêtez vos médicaments, les cartes sont claires.", FR);
    expect(flags[0]).toMatch(/^medical/);
  });

  it("still runs the English red-flag list for a French session (a reply can slip into English)", () => {
    const { cleaned } = sanitizePredictions("I guarantee this will happen.", FR);
    expect(cleaned).toBe("I strongly sense this will happen.");
  });

  it("does not flag ordinary French text with no hard claims", () => {
    const { cleaned, flags } = sanitizePredictions("Vous devriez acheter des fleurs pour votre mère.", FR);
    expect(flags).toEqual([]);
    expect(cleaned).toBe("Vous devriez acheter des fleurs pour votre mère.");
  });

  it("requestLocale default inside withLocale('fr-FR') also applies French softening", () => {
    const { cleaned } = withLocale(FR, () => sanitizePredictions("Je vous garantis qu'il reviendra."));
    expect(cleaned).toBe("Je sens très fort qu'il reviendra.");
  });
});

describe("predictionSanitizer — English byte-identical", () => {
  const cases = [
    "I guarantee this will happen.",
    "He will absolutely come back to you.",
    "You will definitely find love this year.",
    "I promise you that he will return.",
    "You should invest in stocks this year.",
    "You have anxiety, I can see it.",
    "You need to leave him immediately.",
    "He is going to die this year.",
    "Nothing unusual here, just a normal reading about your week.",
    "Really? Yes: absolutely wonderful news today.",
  ];

  for (const text of cases) {
    it(`"en": sanitizePredictions("${text}") output unchanged by the locale arg`, () => {
      const noArg = sanitizePredictions(text);
      const explicitEn = sanitizePredictions(text, "en");
      const withLocaleEn = withLocale("en", () => sanitizePredictions(text));
      expect(explicitEn).toEqual(noArg);
      expect(withLocaleEn).toEqual(noArg);
    });
  }

  it("sanitizePredictionsV1 (the claude.ts call site) is unchanged for an English array", () => {
    const input = ["I guarantee this will happen.", "Nothing unusual here."];
    const result = sanitizePredictionsV1(input);
    expect(result).toEqual(["I strongly sense this will happen.", "Nothing unusual here."]);
  });

  it("sanitizePredictionsV1 under withLocale('fr-FR') still softens French predictions", () => {
    const input = ["Je vous garantis qu'il reviendra.", "Rien d'inhabituel ici."];
    const result = withLocale(FR, () => sanitizePredictionsV1(input));
    expect(result[0]).toBe("Je sens très fort qu'il reviendra.");
    expect(result[1]).toBe("Rien d'inhabituel ici.");
  });
});
