// The visible language tag appended to a Stripe line-item NAME so a French
// order reads "Energy Clearing Ritual - FB - FR" in the dashboard instead of
// being indistinguishable from an English one. English = "" (byte-identical to
// today); the value comes from each locale's `suffix.product`.
import { describe, it, expect } from "vitest";
import { localeProductSuffix } from "./locale";

describe("localeProductSuffix", () => {
  it("is empty for English (name stays byte-identical to today)", () => {
    expect(localeProductSuffix("en")).toBe("");
  });
  it("is ' - FR' for French (from suffix.product)", () => {
    expect(localeProductSuffix("fr-FR")).toBe(" - FR");
  });
  it("is ' - ES' for Spanish", () => {
    expect(localeProductSuffix("es-US")).toBe(" - ES");
  });
  it("defaults to the request locale — English outside any request", () => {
    expect(localeProductSuffix()).toBe("");
  });
});
