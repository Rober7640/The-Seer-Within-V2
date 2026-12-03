// A French /fb upsell used to switch to English after the first question: V1_UPSELL1 only
// lists Q1 (and V1_UPSELL2 lists no questions), so bundle.ts only localized Q1 and the hook
// fell back to the English shared consts for the rest. bundle.ts now surfaces the translated
// shared consts (sharedConsts). This proves the French bundle carries them, with the reply
// `value` kept English so the intent regexes still match the French label.
import { describe, it, expect } from "vitest";
import { buildBundle } from "@/l10n/bundle";
import { CATALOG } from "@shared/l10n/fr-FR/catalog";
import { DATA } from "@shared/l10n/fr-FR/data";
import { JSX_TEXT } from "@shared/l10n/fr-FR/jsx";
import { FR_FR } from "@shared/lang/fr";

const fr = buildBundle({ catalog: CATALOG, data: DATA, jsx: JSX_TEXT, lang: FR_FR });
const u1 = fr.data["upsell1.v1"] as Record<string, any>;
const u2 = fr.data["upsell2.v1"] as Record<string, any>;

describe("French upsell twin surfaces the shared questions", () => {
  it("U1 Q2 reply labels are French; the canonical value stays English for intent matching", () => {
    expect(u1.QUESTION_2_REPLIES[0].text).toBe("Oui, je le ressens");
    expect(u1.QUESTION_2_REPLIES[0].value).toBe("yes");
    // No English leaked into any U1 Q2 label.
    for (const r of u1.QUESTION_2_REPLIES) expect(r.text).not.toMatch(/feel it|understand|tell me/i);
  });

  it("U1 Q2 after-messages and Q3 are French, not the English fallback", () => {
    expect(JSON.stringify(u1.AFTER_Q2)).toContain("énergie");
    expect(JSON.stringify(u1.AFTER_Q2)).not.toContain("recognized it immediately");
    expect(u1.QUESTION_3).toContain("protégée");
    expect(u1.QUESTION_3_REPLIES[0].value).toBe("yes");
  });

  it("U2 Q1–Q3 (absent from V1_UPSELL2) are now French", () => {
    expect(u2.QUESTION_1).toContain("sentez");
    expect(u2.QUESTION_1).not.toMatch(/can you feel/i);
    expect(u2.QUESTION_2_REPLIES[0].value).toBeTruthy();
    for (const r of u2.QUESTION_2_REPLIES) expect(r.text).not.toMatch(/stood out|speaking directly/i);
    expect(JSON.stringify(u2.AFTER_Q3)).not.toMatch(/recognized|you're ready/i);
  });
});
