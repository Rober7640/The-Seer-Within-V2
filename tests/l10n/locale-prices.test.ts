// The per-locale fixed price table must stay byte-identical for the locales that
// already ship. fr-FR and it-IT mirror the US control integers in euros, so every
// amount is pinned to the US control (3500/2500/4700/3000) and the shared bump
// constants (1277/977). If anyone edits the table and moves a live French or Italian
// price, this fails. en and es-US run the USD price A/B pool and must have NO table.

import { describe, it, expect } from "vitest";
import {
  LOCALE_PRICES,
  localePriceTable,
  formatNewCurrency,
  type LocalePriceTable,
} from "@shared/localePrices";
import { V1_BUMP_CENTS, V1_BUMP_CENTS_DOWNSELL } from "@shared/orderBump";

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

  it("formatNewCurrency refuses usd/eur (those keep their existing per-site formatting)", () => {
    expect(() => formatNewCurrency(3500, "en")).toThrow();
    expect(() => formatNewCurrency(3500, "fr-FR")).toThrow();
  });
});
