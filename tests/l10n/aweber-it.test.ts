import { describe, it, expect } from "vitest";
import { aweberLangSuffix, localizedAweberList } from "../../server/lib/aweberLocale";

// Italian (17 Dec, local): Lewis made 5 lists (theseerwithin_ita_free/_paid/_ob_paid/_upsell1/_upsell2).
// Their ids go in Railway as <SLOT>_IT; until set, an Italian order falls back to the English list.
describe("Italian AWeber list routing", () => {
  it("suffix is IT", () => expect(aweberLangSuffix("it-IT")).toBe("IT"));
  const env = {
    AWEBER_LIST_ID_IT: "1", AWEBER_PAID_LIST_ID_IT: "2", AWEBER_BUMP_PAID_LIST_ID_IT: "3",
    AWEBER_UPSELL1_LIST_ID_IT: "4", AWEBER_UPSELL2_LIST_ID_IT: "5",
  };
  it("each slot picks its Italian list", () => {
    expect(localizedAweberList("en", "AWEBER_LIST_ID", "it-IT", env)).toBe("1");
    expect(localizedAweberList("en", "AWEBER_PAID_LIST_ID", "it-IT", env)).toBe("2");
    expect(localizedAweberList("en", "AWEBER_BUMP_PAID_LIST_ID", "it-IT", env)).toBe("3");
    expect(localizedAweberList("en", "AWEBER_UPSELL1_LIST_ID", "it-IT", env)).toBe("4");
    expect(localizedAweberList("en", "AWEBER_UPSELL2_LIST_ID", "it-IT", env)).toBe("5");
  });
  it("French and English are untouched", () => {
    expect(localizedAweberList("en", "AWEBER_LIST_ID", "fr-FR", env)).toBe("en");
    expect(localizedAweberList("en", "AWEBER_LIST_ID", "en", env)).toBe("en");
  });
});
