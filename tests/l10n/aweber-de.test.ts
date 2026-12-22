import { describe, it, expect } from "vitest";
import { aweberLangSuffix, localizedAweberList } from "../../server/lib/aweberLocale";

// German (22 Dec, local): Lewis still has to make the 5 German lists. Their ids go in Railway as
// <SLOT>_DE; until set, a German order falls back to the English list.
describe("German AWeber list routing", () => {
  it("suffix is DE", () => expect(aweberLangSuffix("de-DE")).toBe("DE"));
  const env = {
    AWEBER_LIST_ID_DE: "1", AWEBER_PAID_LIST_ID_DE: "2", AWEBER_BUMP_PAID_LIST_ID_DE: "3",
    AWEBER_UPSELL1_LIST_ID_DE: "4", AWEBER_UPSELL2_LIST_ID_DE: "5",
  };
  it("each slot picks its German list", () => {
    expect(localizedAweberList("en", "AWEBER_LIST_ID", "de-DE", env)).toBe("1");
    expect(localizedAweberList("en", "AWEBER_PAID_LIST_ID", "de-DE", env)).toBe("2");
    expect(localizedAweberList("en", "AWEBER_UPSELL1_LIST_ID", "de-DE", env)).toBe("4");
    expect(localizedAweberList("en", "AWEBER_UPSELL2_LIST_ID", "de-DE", env)).toBe("5");
  });
  it("unset ⇒ English list", () => expect(localizedAweberList("en", "AWEBER_LIST_ID", "de-DE", {})).toBe("en"));
  it("Italian and English are untouched", () => {
    expect(localizedAweberList("en", "AWEBER_LIST_ID", "it-IT", env)).toBe("en");
    expect(localizedAweberList("en", "AWEBER_LIST_ID", "en", env)).toBe("en");
  });
});
