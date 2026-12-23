// The per-locale fixed price table must stay byte-identical for the locales that
// already ship. fr-FR and it-IT mirror the US control integers in euros, so every
// amount is pinned to the US control (3500/2500/4700/3000) and the shared bump
// constants (1277/977). If anyone edits the table and moves a live French or Italian
// price, this fails. en and es-US run the USD price A/B pool and must have NO table.

import { describe, it, expect } from "vitest";
import {
  LOCALE_PRICES,
  localePriceTable,
  isFixedPriceLocale,
  formatNewCurrency,
  type LocalePriceTable,
} from "@shared/localePrices";
import { V1_BUMP_CENTS, V1_BUMP_CENTS_DOWNSELL } from "@shared/orderBump";
import { FIXED_EURO_LOCALES, LOCALES } from "@shared/locales";

// The US control the euro markets mirror. If the funnel's control price ever moves,
// this constant (and a conscious decision about the euro markets) must move with it.
const US_CONTROL: LocalePriceTable = {
  mainCents: 3500,
  downsellCents: 2500,
  bumpMainCents: 1277,
  bumpDownsellCents: 977,
  u1Cents: 4700,
  u2FullCents: 4700,
  u2DownsellCents: 3000,
};

describe("per-locale fixed price table", () => {
  it("fr-FR and it-IT are byte-identical to the US control amounts", () => {
    expect(LOCALE_PRICES["fr-FR"]).toEqual(US_CONTROL);
    expect(LOCALE_PRICES["it-IT"]).toEqual(US_CONTROL);
  });

  it("the euro bump tiers come from the shared bump constants (cannot drift)", () => {
    expect(LOCALE_PRICES["fr-FR"]?.bumpMainCents).toBe(V1_BUMP_CENTS);
    expect(LOCALE_PRICES["fr-FR"]?.bumpDownsellCents).toBe(V1_BUMP_CENTS_DOWNSELL);
  });

  it("the US-market locales have NO fixed table (they run the USD price A/B)", () => {
    expect(localePriceTable("en")).toBeNull();
    expect(localePriceTable("es-US")).toBeNull();
  });

  it("fixed-price locales resolve their table", () => {
    expect(localePriceTable("fr-FR")).toEqual(US_CONTROL);
    expect(localePriceTable("it-IT")).toEqual(US_CONTROL);
  });

  it("every legacy FIXED_EURO_LOCALES member still counts as fixed-price (backward-compat)", () => {
    // A market Lewis adds the OLD way (listed in FIXED_EURO_LOCALES, no table yet) must
    // still be excluded from the US price A/B — isFixedPriceLocale honours both sources.
    for (const loc of FIXED_EURO_LOCALES) {
      expect(isFixedPriceLocale(loc)).toBe(true);
    }
  });

  it("the US-market locales are NOT fixed-price (they run the USD price A/B)", () => {
    expect(isFixedPriceLocale("en")).toBe(false);
    expect(isFixedPriceLocale("es-US")).toBe(false);
  });

  it("formatNewCurrency refuses usd/eur (those keep their existing per-site formatting)", () => {
    expect(() => formatNewCurrency(3500, "en")).toThrow();
    expect(() => formatNewCurrency(3500, "fr-FR")).toThrow();
  });
});

describe("Czech (cs-CZ) end-to-end pricing", () => {
  const cz = localePriceTable("cs-CZ")!;

  it("resolves the confirmed Czech ladder (haléř / minor units)", () => {
    expect(cz).toEqual({
      mainCents: 40000,
      downsellCents: 29000,
      bumpMainCents: 15000,
      bumpDownsellCents: 11000,
      u1Cents: 54000,
      u2FullCents: 54000,
      u2DownsellCents: 34000,
    });
  });

  it("is a fixed-price locale (sits out the US price A/B)", () => {
    expect(isFixedPriceLocale("cs-CZ")).toBe(true);
  });

  it("formats CZK the Czech way — whole koruna, e.g. 400 Kč / 540 Kč", () => {
    const main = formatNewCurrency(cz.mainCents, "cs-CZ");
    const u1 = formatNewCurrency(cz.u1Cents, "cs-CZ");
    expect(main).toContain("400");
    expect(main).toContain("Kč");
    expect(u1).toContain("540");
    expect(u1).toContain("Kč");
    expect(main).not.toContain(",00"); // no subunit shown
    expect(main).not.toContain(".00");
  });

  it("every amount is whole koruna (unit_amount stays a clean multiple of 100)", () => {
    for (const cents of Object.values(cz)) {
      expect(cents % 100).toBe(0);
    }
  });

  it("ships DARK (live:false, CZK market) until the operator flips it", () => {
    expect(LOCALES["cs-CZ"].live).toBe(false);
    expect(LOCALES["cs-CZ"].market.currency).toBe("czk");
    expect(LOCALES["cs-CZ"].market.country).toBe("CZ");
  });
});
