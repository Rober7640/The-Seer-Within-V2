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
import { requestCurrency } from "../../server/lib/locale";
import { resolveCheckoutVariant, checkoutLineDescription } from "../../shared/retargetCheckout";
import { moneyLanderListId } from "../../shared/moneyLander";
import { soulmateLanderListId } from "../../shared/soulmateLander";
import { FUNNELS, funnelDefForParam } from "../../shared/funnelConfig";
import { FIXED_FUNNEL_PRICES } from "../../shared/fixedFunnelPrices";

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

  it("the line_items price_data literally carries currency \"usd\" in routes.ts today (no locale/EUR branch exists)", () => {
    // Read the actual source so this breaks the moment the inline literal in
    // routes.ts's /api/checkout line_items is touched, without needing a live
    // Stripe stub. Source-text assertion is intentional here: it is the one
    // surface the helper boundary above cannot see (the literal sits inline in
    // the handler, not behind an exported function).
    const src = readFileSync(new URL("../../server/routes.ts", import.meta.url), "utf8");
    const checkoutStart = src.indexOf('app.post("/api/checkout"');
    expect(checkoutStart).toBeGreaterThan(-1);
    const sessionCreateIdx = src.indexOf("stripe.checkout.sessions.create(", checkoutStart);
    expect(sessionCreateIdx).toBeGreaterThan(-1);
    const block = src.slice(sessionCreateIdx, sessionCreateIdx + 4000);
    expect(block).toContain('currency: "usd"');
    // No Stripe Checkout `locale` key and no `metadata.locale` on English orders today.
    expect(block).not.toMatch(/\blocale:\s*["'`]/);
    expect(block).not.toMatch(/metadata\.locale/);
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

  it("a non-money, non-soulmate /fb-tarot lead falls through to the shared list (English default chain)", () => {
    const money = moneyLanderListId(funnel, "love");
    const soulmate = soulmateLanderListId(funnel, "some-other-hook");
    expect(money).toBeUndefined();
    expect(soulmate).toBeUndefined();
    // aweberLeadListId (server/routes.ts, not exported) falls through in this exact
    // order: moneyLanderListId → soulmateLanderListId → AWEBER_LIST_ID_<FUNNEL> (unset
    // by default for both fb and tarot) → process.env.AWEBER_LIST_ID. With the first
    // two both undefined and no per-funnel override, the English lead lands on the
    // shared list — asserted directly against the resolved env var below.
    const prev = process.env.AWEBER_LIST_ID;
    const prevFb = process.env.AWEBER_LIST_ID_FB;
    const prevTarot = process.env.AWEBER_LIST_ID_TAROT;
    try {
      delete process.env.AWEBER_LIST_ID_FB;
      delete process.env.AWEBER_LIST_ID_TAROT;
      process.env.AWEBER_LIST_ID = "6936953";
      const def = funnelDefForParam(funnel);
      const perLander = def ? process.env[`AWEBER_LIST_ID_${def.posthog.toUpperCase()}`] : undefined;
      const resolved = money || soulmate || perLander || process.env.AWEBER_LIST_ID;
      expect(resolved).toBe("6936953");
    } finally {
      if (prev === undefined) delete process.env.AWEBER_LIST_ID; else process.env.AWEBER_LIST_ID = prev;
      if (prevFb === undefined) delete process.env.AWEBER_LIST_ID_FB; else process.env.AWEBER_LIST_ID_FB = prevFb;
      if (prevTarot === undefined) delete process.env.AWEBER_LIST_ID_TAROT; else process.env.AWEBER_LIST_ID_TAROT = prevTarot;
    }
  });
});

describe("English server golden-proof — V1 upsell shipping countries", () => {
  it("today's exact allowed_countries list for upsell1 (Protection Ritual) and upsell2 (Manifestation Bracelet)", () => {
    const src = readFileSync(new URL("../../server/routes.ts", import.meta.url), "utf8");
    // Both V1 upsell checkout blocks ship the identical literal today. Matching the
    // literal (rather than hand-copying it twice) means this test fails the moment
    // either block's list changes without needing to track line numbers.
    const matches = [...src.matchAll(/allowed_countries:\s*\[([^\]]+)\]/g)].map((m) =>
      m[1].split(",").map((s) => s.trim().replace(/["']/g, "")).filter(Boolean),
    );
    const v1List = ["US", "CA", "GB", "AU", "NZ", "SG"];
    const v1Matches = matches.filter((m) => m.length === v1List.length && m.every((c, i) => c === v1List[i]));
    // upsell1 (/upsell) and upsell2 (/upsell2) both carry this exact list today.
    expect(v1Matches.length).toBeGreaterThanOrEqual(2);
    for (const m of v1Matches) expect(m).toEqual(v1List);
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
