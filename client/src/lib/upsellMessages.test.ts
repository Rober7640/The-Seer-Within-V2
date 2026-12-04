// Task 9 — formatUpsellPrice is currency-aware: a French (EUR) order reads "47 €"
// (French convention, amount before the symbol); English stays exactly "$47", the
// historical V1 rendering, byte-identical.
import { describe, expect, it, afterEach } from "vitest";
import { formatUpsellPrice } from "./upsellMessages";
import { __setLocaleForTests } from "./locale";

describe("formatUpsellPrice", () => {
  afterEach(() => __setLocaleForTests(null));

  it("English: $47 default, unchanged", () => {
    expect(formatUpsellPrice()).toBe("$47");
    expect(formatUpsellPrice(4700)).toBe("$47");
    expect(formatUpsellPrice(3700)).toBe("$37");
  });

  it("French (EUR): amount before the € symbol", () => {
    __setLocaleForTests("fr-FR");
    expect(formatUpsellPrice()).toBe("47 €");
    expect(formatUpsellPrice(4700)).toBe("47 €");
    expect(formatUpsellPrice(3700)).toBe("37 €");
  });
});
