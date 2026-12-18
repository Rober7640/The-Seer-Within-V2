// formatMoney must be byte-identical to the backend pages' old centsToDollars for
// English, and format in the market currency otherwise (France = EUR, US Spanish = USD).
import { describe, expect, it } from "vitest";
import { formatMoney } from "@/lib/money";

describe("formatMoney", () => {
  it("English is byte-identical to the old $X.XX formatter", () => {
    expect(formatMoney(3500, "en")).toBe("$35.00");
    expect(formatMoney(4777, "en")).toBe("$47.77");
    expect(formatMoney(1277, "en")).toBe("$12.77");
  });
  it("French formats in euros, no dollar sign", () => {
    const fr = formatMoney(3500, "fr-FR");
    expect(fr).toContain("35");
    expect(fr).toContain("€");
    expect(fr).not.toContain("$");
  });
  it("Mexican Spanish (US market) formats in USD", () => {
    expect(formatMoney(3500, "es-US")).toBe("$35.00");
    expect(formatMoney(4777, "es-US")).toBe("$47.77");
  });
});
