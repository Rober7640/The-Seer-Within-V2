// check.mts's leftover-English test counts English function words; a pack lists the ones that
// are ordinary words in its own language (German "will" = wants) in checks.notEnglish.
import { describe, expect, it } from "vitest";
import { checkSegment } from "../../scripts/l10n/check.mts";

const seg = { id: "x", en: "He wants to know if you want him back.", kind: "bubble", placeholders: [] as string[] };
const de = "Er will wissen, ob du ihn zurück willst. Ich will es dir sagen.";
const pack = { lengthBands: { bubble: 3 }, doNotTranslate: [] as string[] };
const kinds = (p: any) => checkSegment(seg, de, p, {}, "fr-FR" as any).map((i) => i.kind);

describe("check.mts notEnglish", () => {
  it("without it, German 'will' counts as leftover English", () => expect(kinds(pack)).toContain("english"));
  it("with it, the line passes", () => expect(kinds({ ...pack, checks: { notEnglish: ["will"] } })).not.toContain("english"));
  it("packs without the field are unchanged (French and Spanish)", () =>
    expect(checkSegment(seg, "You will see, and the cards will tell you.", pack, {}, "fr-FR" as any).map((i) => i.kind)).toContain("english"));
});
