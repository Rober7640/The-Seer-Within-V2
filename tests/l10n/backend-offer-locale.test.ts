// The money-path decisions a localized BACKEND offer (e.g. Twin Flame /tarot/twin-flame)
// makes per locale. Joel's call (2026-12-16): French backend orders charge in EUR;
// Mexican-Spanish orders are for Mexicans living in the US, so they charge in USD — same
// as the live Spanish /fb funnel. English is byte-identical to today. The main booking
// reads the live locale; the off-session upsell inherits the ORIGINAL order's currency +
// language off the booking session (never the live cookie), so this also covers the
// metadata.locale round-trip the inheritance depends on (session.metadata.locale →
// resolveLocale → requestCurrency/localeMetadata).
import { describe, expect, it } from "vitest";
import { requestCurrency, requestStripeLocale, localeMetadata } from "../../server/lib/locale";
import { resolveLocale } from "@shared/locales";

describe("backend offer charge currency per locale (Joel: FR=EUR, es-US=USD)", () => {
  it("English charges usd (byte-identical to today)", () => {
    expect(requestCurrency("en")).toBe("usd");
  });
  it("French charges eur", () => {
    expect(requestCurrency("fr-FR")).toBe("eur");
  });
  it("Mexican Spanish charges usd — Mexicans living in the US, not the eurozone", () => {
    expect(requestCurrency("es-US")).toBe("usd");
  });
});

describe("backend offer metadata.locale per locale", () => {
  it("English carries NO locale key (orders unchanged from today)", () => {
    expect(localeMetadata("en")).toEqual({});
  });
  it("French and Spanish each carry their own locale so n8n routes correctly", () => {
    expect(localeMetadata("fr-FR")).toEqual({ locale: "fr-FR" });
    expect(localeMetadata("es-US")).toEqual({ locale: "es-US" });
  });
});

describe("upsell inheritance: the booking's metadata.locale resolves back to itself", () => {
  // The upsell reads `resolveLocale(session.metadata?.locale)` then feeds it to
  // requestCurrency()/localeMetadata()/requestStripeLocale(). Prove the full round-trip
  // for every value we write, plus the missing-metadata case (English booking).
  it("a missing metadata.locale resolves to English → usd, no locale key", () => {
    const loc = resolveLocale(undefined);
    expect(loc).toBe("en");
    expect(requestCurrency(loc)).toBe("usd");
    expect(localeMetadata(loc)).toEqual({});
    expect(requestStripeLocale(loc)).toBeUndefined();
  });
  it("a French booking inherits eur + fr-FR + Stripe 'fr'", () => {
    const loc = resolveLocale("fr-FR");
    expect(loc).toBe("fr-FR");
    expect(requestCurrency(loc)).toBe("eur");
    expect(localeMetadata(loc)).toEqual({ locale: "fr-FR" });
    expect(requestStripeLocale(loc)).toBe("fr");
  });
  it("a Spanish booking inherits usd + es-US", () => {
    const loc = resolveLocale("es-US");
    expect(loc).toBe("es-US");
    expect(requestCurrency(loc)).toBe("usd");
    expect(localeMetadata(loc)).toEqual({ locale: "es-US" });
  });
});
