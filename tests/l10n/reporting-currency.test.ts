// French orders must report their real currency (EUR) to Meta — server
// Conversions API (server/lib/facebook.ts) and the client Purchase/
// InitiateCheckout pixels (mainPurchaseEvents.ts, retargetBuy.ts) — instead of
// a hardcoded "USD". English stays byte-identical: USD everywhere, no
// behaviour change.
//
//   npx vitest run tests/l10n/reporting-currency.test.ts
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { __setLocaleForTests, purchaseCurrency } from "../../client/src/lib/locale";

const file = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");
const FACEBOOK_SRC = file("../../server/lib/facebook.ts");
const WEBHOOKS_SRC = file("../../server/routes/webhooks.ts");
const MAIN_PURCHASE_SRC = file("../../client/src/lib/mainPurchaseEvents.ts");
const RETARGET_BUY_SRC = file("../../client/src/lib/retargetBuy.ts");

describe("purchaseCurrency()", () => {
  afterEach(() => {
    __setLocaleForTests(null);
  });

  it("is USD for English / no locale captured (unchanged today)", () => {
    __setLocaleForTests(null);
    expect(purchaseCurrency()).toBe("USD");
  });

  it("is USD under an explicit English locale", () => {
    __setLocaleForTests("en");
    expect(purchaseCurrency()).toBe("USD");
  });

  it("is EUR under a French locale", () => {
    __setLocaleForTests("fr-FR");
    expect(purchaseCurrency()).toBe("EUR");
  });
});

describe("client/src/lib/mainPurchaseEvents.ts reports the visitor's currency", () => {
  it("imports purchaseCurrency from ./locale", () => {
    expect(MAIN_PURCHASE_SRC).toMatch(/import\s*\{\s*purchaseCurrency\s*\}\s*from\s*["']\.\/locale["']/);
  });

  it("calls purchaseCurrency() for both the FB trackPurchase arg and the Trackdesk currencyCode", () => {
    expect(MAIN_PURCHASE_SRC).toMatch(/trackPurchase\([^)]*purchaseCurrency\(\)/);
    expect(MAIN_PURCHASE_SRC).toMatch(/currencyCode:\s*purchaseCurrency\(\)/);
  });

  it("no longer hardcodes \"USD\" in those reporting calls", () => {
    expect(MAIN_PURCHASE_SRC).not.toMatch(/trackPurchase\([^)]*["']USD["']/);
    expect(MAIN_PURCHASE_SRC).not.toMatch(/currencyCode:\s*["']USD["']/);
  });
});

describe("client/src/lib/retargetBuy.ts reports the visitor's currency", () => {
  it("imports purchaseCurrency from ./locale", () => {
    expect(RETARGET_BUY_SRC).toMatch(/import\s*\{\s*purchaseCurrency\s*\}\s*from\s*["']\.\/locale["']/);
  });

  it("calls purchaseCurrency() for the InitiateCheckout currency arg", () => {
    expect(RETARGET_BUY_SRC).toMatch(/trackInitiateCheckout\([^)]*purchaseCurrency\(\)/);
  });

  it("no longer hardcodes 'USD' in that call", () => {
    expect(RETARGET_BUY_SRC).not.toMatch(/trackInitiateCheckout\([^)]*['"]USD['"]/);
  });
});

describe("server/lib/facebook.ts fire site reports the order's real currency", () => {
  it("the Purchase fire site defaults to params.currency ?? 'USD' (English order ⇒ still USD)", () => {
    expect(FACEBOOK_SRC).toMatch(/currency:\s*params\.currency\s*\?\?\s*['"]USD['"]/);
  });

  it("the OTHER currency: 'USD' site (non-purchase event) is left alone", () => {
    const purchaseSite = /currency:\s*params\.currency\s*\?\?\s*['"]USD['"]/;
    const otherHardcodedSites = FACEBOOK_SRC
      .split("\n")
      .filter((line) => /currency:\s*['"]USD['"]/.test(line) && !purchaseSite.test(line));
    expect(otherHardcodedSites.length).toBeGreaterThan(0);
  });
});

describe("server/routes/webhooks.ts Trackdesk conversion reports the order's real currency", () => {
  it("the reportTrackdeskConversion call reports the Stripe session currency (EUR for France, USD for English)", () => {
    expect(WEBHOOKS_SRC).toMatch(/currency:\s*\(session\.currency\s*\?\?\s*"usd"\)\.toUpperCase\(\)/);
  });
});
