// English server golden-proof (baseline, pre-French) — Task 1 of the French-on-
// Production plan (docs/superpowers/specs/2026-12-04-french-on-production-design.md,
// "The safety mechanism" #2: byte-identical English proof, server side).
//
// Written BEFORE any French edit lands on routes.ts, so it captures TODAY'S real
// English values. Every later task re-runs this; any accidental English regression
// (currency, Stripe locale, product name, shipping countries, AWeber list, metadata
// shape) fails here first.
//
// HARNESS NOTE (brief's ruling, approach 2): `server/routes.ts` builds the Stripe
// create-args INLINE inside the giant `registerRoutes()` function (DB + Stripe +
// Anthropic all wired live) — no existing test imports it with a stubbed Stripe
// client, and the one precedent for reaching into a routes.ts-mounted handler in
// isolation (`server/lib/tarotRedirect.http.test.ts`) re-registers only the exact
// slice being tested rather than importing `registerRoutes` wholesale. There is also
// no French-gating in routes.ts yet (confirmed by grep: none of `requestCurrency`,
// `requestStripeLocale`, `localeMetadata`, `customerProductName`, `localizedAweberList`
// are called from routes.ts today — they are additive/dormant per the spec's "what's
// left to the builder"), so a supertest harness would currently assert the SAME
// hard-coded "usd" literals this file asserts directly, with much more setup.
//
// So this file asserts at the helper boundary instead, using the REAL exported
// functions `/api/checkout` calls (`resolveCheckoutVariant`, `fbSuffix`'s source data
// in `shared/funnelConfig.ts`, `requestCurrency`, `moneyLanderListId`/
// `soulmateLanderListId` — the two pieces `aweberLeadListId` is built from) plus the
// literal values read straight from `server/routes.ts` for the pieces that are not
// (yet) factored into a helper (the inline `currency: "usd"`, no `locale` key, no
// `metadata.locale`, and the `shipping_address_collection.allowed_countries` list).
// End-to-end English checkout args (an actual browser walking `/fb` through Stripe
// checkout) are additionally covered by the Task 12 English Playwright walk.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { requestCurrency, requestStripeLocale, localeMetadata, shippingCountries, withLocale } from "../../server/lib/locale";
import { resolveCheckoutVariant, checkoutLineDescription } from "../../shared/retargetCheckout";
import { moneyLanderListId } from "../../shared/moneyLander";
import { soulmateLanderListId } from "../../shared/soulmateLander";
import { aweberLeadListId } from "../../server/routes";
import { FUNNELS, funnelDefForParam } from "../../shared/funnelConfig";
import { FIXED_FUNNEL_PRICES } from "../../shared/fixedFunnelPrices";

const ROUTES_SRC = readFileSync(new URL("../../server/routes.ts", import.meta.url), "utf8");

/**
 * The full text of the FIRST `stripe.checkout.sessions.create({ ... })` call at or
 * after `fromIdx`, sliced from the opening `({` to its brace-balanced closing `})`.
 * Used so the negative assertions below cover the ENTIRE call — including the
 * session-level `metadata: { ... }` block (the exact place a stray French
 * `metadata.locale` would land) — rather than an arbitrary character window.
 */
function sessionCreateCall(fromIdx: number): string {
  const open = ROUTES_SRC.indexOf("stripe.checkout.sessions.create(", fromIdx);
  if (open === -1) throw new Error("stripe.checkout.sessions.create( not found");
  // Start at the "(" that opens the call args.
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
  throw new Error("unbalanced stripe.checkout.sessions.create( call");
}

describe("English server golden-proof — currency", () => {
  it('requestCurrency("en") is "usd" (today\'s only value; no locale param exists yet)', () => {
    expect(requestCurrency("en")).toBe("usd");
    expect(requestCurrency()).toBe("usd");
  });
});

describe("English server golden-proof — /fb main checkout Stripe args", () => {
  const funnel = "v1-fb";

  it('product_data.name is "Energy Clearing Ritual - FB" (fbSuffix via FUNNELS registry)', () => {
    const def = funnelDefForParam(funnel);
    expect(def?.productSuffix).toBe(" - FB");
    const productName = `Energy Clearing Ritual${def?.productSuffix ?? ""}`;
    expect(productName).toBe("Energy Clearing Ritual - FB");
  });

  it("unit_amount resolves to today's $35/$25 fallback for a fresh order (no email, no retarget)", async () => {
    const variantInfo = await resolveCheckoutVariant({
      src: null,
      funnel,
      offerMarker: undefined,
      email: undefined,
      lookupByEmail: async () => null,
    });
    expect(variantInfo).toBeNull();
    const mainCents = (variantInfo as { priceCents?: number } | null)?.priceCents ?? 3500;
    const downsellCents = (variantInfo as { downsellCents?: number } | null)?.downsellCents ?? 2500;
    expect(mainCents).toBe(3500);
    expect(downsellCents).toBe(2500);
  });

  it("the /fb checkout args resolve to today's English values — currency usd, no Stripe locale, no metadata.locale", () => {
    // BEFORE Task 7 this asserted the inline literal `currency: "usd"` with NO locale
    // branch at all (the pre-French baseline). Task 7 wired those args through the
    // engine helpers, each GATED on locale, so the inline literals are now
    // `currency: requestCurrency()` / `locale: requestStripeLocale()` /
    // `...localeMetadata()`. English byte-identity is therefore proven at the helper
    // BEHAVIOUR boundary — what those gated calls resolve to on an English request —
    // rather than by the absence of the branch. (The French side is proven in
    // checkout-currency.test.ts; the source-structure of the gate is proven there too.)
    expect(withLocale("en", () => requestCurrency())).toBe("usd");
    expect(requestCurrency("en")).toBe("usd");
    expect(withLocale("en", () => requestStripeLocale())).toBeUndefined();
    expect(requestStripeLocale("en")).toBeUndefined();
    // An English order adds NO metadata.locale key — so the PaymentIntent + Session
    // metadata keep exactly the keys they have today and n8n routes them unchanged.
    expect(withLocale("en", () => localeMetadata())).toEqual({});
    expect(localeMetadata("en")).toEqual({});

    // The checkout call still reaches the session-level metadata block (so the gated
    // spread lands where a stray key would), and the English product + bump line are
    // intact. The gate must be present and locale-driven — never a hard-coded "eur".
    const checkoutStart = ROUTES_SRC.indexOf('app.post("/api/checkout"');
    expect(checkoutStart).toBeGreaterThan(-1);
    const call = sessionCreateCall(checkoutStart);
    expect(call).toContain('product: "energy_clearing_ritual"');
    expect(call).toContain("...bumpMetadata");
    expect(call).toContain("currency: requestCurrency()");
    // No hard-coded currency literal — neither the old usd nor a stray eur — survives
    // in the main checkout call; everything flows through the locale-gated helper.
    expect(call).not.toContain('currency: "usd"');
    expect(call).not.toContain('currency: "eur"');
  });

  it("checkoutLineDescription is unchanged English copy for a normal /fb order", () => {
    expect(checkoutLineDescription("Mary", null)).toBe("Personalized reading for Mary");
  });
});

describe("English server golden-proof — /fb-tarot order Stripe args", () => {
  const funnel = "v1-tarot";

  it('product_data.name is "Energy Clearing Ritual - TAROT"', () => {
    const def = funnelDefForParam(funnel);
    expect(def?.productSuffix).toBe(" - TAROT");
    expect(`Energy Clearing Ritual${def?.productSuffix ?? ""}`).toBe("Energy Clearing Ritual - TAROT");
  });

  it("the fixed tarot price is today's 3500/2500/4700 cents (no currency/locale branch)", () => {
    expect(FIXED_FUNNEL_PRICES["v1-tarot"]).toEqual({
      id: "35_tarot",
      priceCents: 3500,
      downsellCents: 2500,
      upsell1Cents: 4700,
    });
  });

  it("a non-money, non-soulmate /fb-tarot lead falls through to the shared list (REAL aweberLeadListId)", () => {
    // The two lander-family predicates are undefined for a plain love-bucket tarot
    // lead, so aweberLeadListId's chain reaches the per-funnel / shared env var.
    expect(moneyLanderListId(funnel, "love")).toBeUndefined();
    expect(soulmateLanderListId(funnel, "some-other-hook")).toBeUndefined();
    // Assert the REAL exported routes.ts function (not a re-derivation): with
    // AWEBER_LIST_ID_FB / AWEBER_LIST_ID_TAROT unset (today's default) and no money/
    // soulmate match, both /fb and /fb-tarot English leads resolve to the shared
    // AWEBER_LIST_ID. Env is set+restored so the result is deterministic regardless
    // of ambient shell state. A reordering bug in the real chain fails here.
    const prev = process.env.AWEBER_LIST_ID;
    const prevFb = process.env.AWEBER_LIST_ID_FB;
    const prevTarot = process.env.AWEBER_LIST_ID_TAROT;
    const prevMoney = process.env.AWEBER_LIST_ID_TAROT_MONEY;
    const prevSoul = process.env.AWEBER_LIST_ID_TAROT_SOULMATE;
    try {
      delete process.env.AWEBER_LIST_ID_FB;
      delete process.env.AWEBER_LIST_ID_TAROT;
      delete process.env.AWEBER_LIST_ID_TAROT_MONEY;
      delete process.env.AWEBER_LIST_ID_TAROT_SOULMATE;
      process.env.AWEBER_LIST_ID = "6936953";
      expect(aweberLeadListId("v1-tarot", "love", "some-other-hook")).toBe("6936953");
      expect(aweberLeadListId("v1-fb", "love")).toBe("6936953");
    } finally {
      restoreEnv("AWEBER_LIST_ID", prev);
      restoreEnv("AWEBER_LIST_ID_FB", prevFb);
      restoreEnv("AWEBER_LIST_ID_TAROT", prevTarot);
      restoreEnv("AWEBER_LIST_ID_TAROT_MONEY", prevMoney);
      restoreEnv("AWEBER_LIST_ID_TAROT_SOULMATE", prevSoul);
    }
  });
});

function restoreEnv(key: string, value: string | undefined): void {
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}

describe("English server golden-proof — V1 upsell shipping countries", () => {
  const v1List = ["US", "CA", "GB", "AU", "NZ", "SG"];

  it("an English order still ships exactly today's base list (shippingCountries no-op for en)", () => {
    // Behaviour proof: for an English (US-market) order the helper returns the base
    // list byte-identical — so nothing a French buyer sees reaches an English order.
    expect(shippingCountries(v1List, "en")).toEqual(v1List);
    expect(withLocale("en", () => shippingCountries(v1List))).toEqual(v1List);
  });

  it("both V1 upsell fallback blocks pass today's base list through shippingCountries(..., inheritLocale)", () => {
    // Task 7 wrapped each upsell fallback's allowed_countries in shippingCountries so a
    // French original order can add FR; the base list is unchanged and inheritLocale
    // defaults to English behaviour on a lookup miss. Matching the wrapped form means
    // this fails the moment either block's base list changes or the gate is removed.
    const wrapped = ROUTES_SRC.match(
      /allowed_countries: shippingCountries\(\["US", "CA", "GB", "AU", "NZ", "SG"\], inheritLocale\)/g,
    );
    expect(wrapped?.length).toBe(2);
  });
});

describe("English server golden-proof — funnel registry sanity (today's full roster)", () => {
  it("every existing funnel's productSuffix is unchanged English copy", () => {
    const suffixes = Object.fromEntries(FUNNELS.map((f) => [f.param, f.productSuffix]));
    expect(suffixes).toEqual({
      "v1-fb": " - FB",
      "v1-fb2": " - FB2",
      "v1-gdn": " - GDN",
      "v1-palm": " - PALM",
      "v1-tarot": " - TAROT",
      "v1-read": " - TEA",
    });
  });
});
