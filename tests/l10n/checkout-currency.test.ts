// Task 7 — the French /fb checkout. A French order charges EUR, renders the Stripe
// hosted page in French, carries the French product name + metadata.locale, offers
// France shipping, and the off-session upsell charge reads the ORIGINAL order's
// currency (never the request cookie, which may be stale). English stays byte-
// identical to today: usd, no Stripe `locale`, no `metadata.locale`, base shipping.
//
// Like the Task 1 golden, the main-checkout + upsell create-args are built INLINE in
// registerRoutes() (no stubbed-Stripe import point), so this file proves the two
// surfaces together:
//   (1) the engine helpers' per-locale BEHAVIOUR through withLocale (what the inline
//       code resolves to), and
//   (2) the routes.ts SOURCE — that each inline arg is now wired through the gated
//       helper (requestCurrency / requestStripeLocale / localeMetadata /
//       customerProductName) rather than a hard-coded "usd"/name, and that the
//       off-session upsell currency reads session.currency, not the request locale.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  requestCurrency,
  requestStripeLocale,
  localeMetadata,
  shippingCountries,
  withLocale,
} from "../../server/lib/locale";
import { customerProductName } from "../../server/lib/checkoutProductCopy";

const ROUTES_SRC = readFileSync(new URL("../../server/routes.ts", import.meta.url), "utf8");

/** The brace-balanced text of the first checkout.sessions.create( at/after fromIdx. */
function sessionCreateCall(fromIdx: number): string {
  const open = ROUTES_SRC.indexOf("stripe.checkout.sessions.create(", fromIdx);
  if (open === -1) throw new Error("stripe.checkout.sessions.create( not found");
  const parenStart = ROUTES_SRC.indexOf("(", open + "stripe.checkout.sessions.create".length);
  let depth = 0;
  for (let i = parenStart; i < ROUTES_SRC.length; i++) {
    const ch = ROUTES_SRC[i];
    if (ch === "(") depth++;
    else if (ch === ")") {
      depth--;
      if (depth === 0) return ROUTES_SRC.slice(parenStart, i + 1);
    }
  }
  throw new Error("unbalanced create call");
}

/** The brace-balanced text of the first paymentIntents.create( at/after fromIdx. */
function paymentIntentCreateCall(fromIdx: number): string {
  const open = ROUTES_SRC.indexOf("stripe.paymentIntents.create(", fromIdx);
  if (open === -1) throw new Error("stripe.paymentIntents.create( not found");
  const parenStart = ROUTES_SRC.indexOf("(", open + "stripe.paymentIntents.create".length);
  let depth = 0;
  for (let i = parenStart; i < ROUTES_SRC.length; i++) {
    const ch = ROUTES_SRC[i];
    if (ch === "(") depth++;
    else if (ch === ")") {
      depth--;
      if (depth === 0) return ROUTES_SRC.slice(parenStart, i + 1);
    }
  }
  throw new Error("unbalanced PI create call");
}

// ─────────────────────────────────────────────────────────────────────────────
// (a) French main checkout: eur / locale fr / metadata.locale fr-FR; unit_amount
//     is never touched (same cents as English).
// ─────────────────────────────────────────────────────────────────────────────
describe("French /fb main checkout — behaviour of the gated helpers", () => {
  it("both line items' currency resolves to eur for a French order", () => {
    expect(withLocale("fr-FR", () => requestCurrency())).toBe("eur");
  });

  it("the Stripe hosted page renders in French (locale 'fr')", () => {
    expect(withLocale("fr-FR", () => requestStripeLocale())).toBe("fr");
  });

  it("metadata.locale is fr-FR on a French order (PaymentIntent + Session)", () => {
    expect(withLocale("fr-FR", () => localeMetadata())).toEqual({ locale: "fr-FR" });
  });

  it("the customer sees the clean French product name on the hosted page", () => {
    expect(
      customerProductName("Energy Clearing Ritual", "Energy Clearing Ritual - FB", "fr-FR"),
    ).toBe("Rituel de nettoyage énergétique");
  });

  it("France is added to the shipping list for a French order; base order preserved", () => {
    const BASE = ["US", "CA", "GB", "AU", "NZ", "SG"];
    const fr = withLocale("fr-FR", () => shippingCountries(BASE));
    expect(fr).toContain("FR");
    expect(fr.slice(0, BASE.length)).toEqual(BASE);
  });
});

describe("French /fb main checkout — the inline args are wired through the gate (source)", () => {
  const checkoutStart = ROUTES_SRC.indexOf('app.post("/api/checkout"');
  it("mounts the checkout route", () => {
    expect(checkoutStart).toBeGreaterThan(-1);
  });

  const call = sessionCreateCall(checkoutStart);

  it("the main + bump line currency is requestCurrency() (eur for fr, usd for en) — no hard-coded usd", () => {
    // Two line-item price_data blocks (main + bump); both flow through the helper.
    expect((call.match(/currency: requestCurrency\(\)/g) ?? []).length).toBeGreaterThanOrEqual(2);
    // No inline hard-coded currency literal survives in the main checkout call.
    expect(call).not.toContain('currency: "usd"');
  });

  it("the hosted page locale comes from requestStripeLocale() (fr / undefined-for-en)", () => {
    expect(call).toContain("locale: requestStripeLocale()");
  });

  it("the clean customer-facing name comes from customerProductName()", () => {
    expect(call).toContain('customerProductName("Energy Clearing Ritual"');
  });

  it("metadata.locale is added via localeMetadata() on BOTH the PaymentIntent and the Session", () => {
    expect((call.match(/\.\.\.localeMetadata\(\)/g) ?? []).length).toBe(2);
  });

  it("unit_amount is untouched — still priceAmount (main) and bumpCentsResolved (bump)", () => {
    expect(call).toContain("unit_amount: priceAmount");
    expect(call).toContain("unit_amount: bumpCentsResolved");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// (b) English baseline unchanged — these mirror the Task 1 golden's behaviour and
//     must stay green: usd, no stripe locale, no metadata.locale.
// ─────────────────────────────────────────────────────────────────────────────
describe("English /fb checkout — byte-identical behaviour (golden parity)", () => {
  it("currency resolves to usd (in a request and outside one)", () => {
    expect(withLocale("en", () => requestCurrency())).toBe("usd");
    expect(requestCurrency("en")).toBe("usd");
  });
  it("Stripe hosted locale is undefined (Stripe's own detection, as today)", () => {
    expect(withLocale("en", () => requestStripeLocale())).toBeUndefined();
    expect(requestStripeLocale("en")).toBeUndefined();
  });
  it("metadata.locale adds NOTHING to an English order", () => {
    expect(withLocale("en", () => localeMetadata())).toEqual({});
    expect(localeMetadata("en")).toEqual({});
  });
  it("the English product name is the funnel-tagged name, unchanged", () => {
    expect(
      customerProductName("Energy Clearing Ritual", "Energy Clearing Ritual - FB", "en"),
    ).toBe("Energy Clearing Ritual - FB");
  });
  it("English shipping is the base list unchanged", () => {
    const BASE = ["US", "CA", "GB", "AU", "NZ", "SG"];
    expect(withLocale("en", () => shippingCountries(BASE))).toEqual(BASE);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// (c) Off-session upsell 1-click currency = the ORIGINAL order's currency, read
//     from session.currency — NEVER the request locale (the cookie may be stale on
//     this call; a EUR buyer charged in USD is rejected by Stripe).
// ─────────────────────────────────────────────────────────────────────────────
describe("Off-session upsell 1-click — currency from the ORIGINAL order, not the cookie", () => {
  it("upsell1 PaymentIntent currency reads session.currency (stale-cookie safe)", () => {
    const start = ROUTES_SRC.indexOf('app.post("/api/upsell/charge"');
    expect(start).toBeGreaterThan(-1);
    const pi = paymentIntentCreateCall(start);
    expect(pi).toContain("currency: session.currency ?? \"usd\"");
    // It must NOT read the live request locale here.
    expect(pi).not.toContain("currency: requestCurrency()");
    // Inherits the order's language from the ORIGINAL session for n8n routing.
    expect(pi).toContain("...localeMetadata(resolveLocale(session.metadata?.locale))");
  });

  it("upsell2 PaymentIntent currency reads session.currency too", () => {
    const start = ROUTES_SRC.indexOf('app.post("/api/upsell2/charge"');
    expect(start).toBeGreaterThan(-1);
    const pi = paymentIntentCreateCall(start);
    expect(pi).toContain("currency: session.currency ?? \"usd\"");
    expect(pi).not.toContain("currency: requestCurrency()");
    expect(pi).toContain("...localeMetadata(resolveLocale(session.metadata?.locale))");
  });

  it("the upsell FALLBACK checkouts inherit the original order's currency + locale", () => {
    // Both fallback blocks resolve inheritCurrency/inheritLocale off the ORIGINAL
    // session retrieve and pass them to the create call.
    expect((ROUTES_SRC.match(/inheritCurrency = orig\.currency \?\? "usd"/g) ?? []).length).toBe(2);
    expect((ROUTES_SRC.match(/inheritLocale = resolveLocale\(orig\.metadata\?\.locale\)/g) ?? []).length).toBe(2);
    expect((ROUTES_SRC.match(/currency: inheritCurrency/g) ?? []).length).toBe(2);
    expect((ROUTES_SRC.match(/locale: requestStripeLocale\(inheritLocale\)/g) ?? []).length).toBe(2);
    // France offered on the fallback shipping form for a French original order.
    expect(
      (ROUTES_SRC.match(/shippingCountries\(\["US", "CA", "GB", "AU", "NZ", "SG"\], inheritLocale\)/g) ?? [])
        .length,
    ).toBe(2);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// buildResumeUrl carries the lead's language so a fresh-session recovery resumes
// in French; English is byte-identical (no lang param).
// ─────────────────────────────────────────────────────────────────────────────
describe("buildResumeUrl — recovery link carries &lang for non-English", () => {
  it("source appends &lang=<param> only for non-English", () => {
    expect(ROUTES_SRC).toContain('const langParam = locale === "en" ? "" : `&lang=${localeDef(locale).param}`');
    expect(ROUTES_SRC).toContain("?resume=${conversationId}${langParam}&src=recovery");
  });
});
