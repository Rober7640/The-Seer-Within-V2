// PER-LOCALE FIXED PRICE TABLE — the ONE place a non-US funnel's prices are written.
//
// WHY THIS EXISTS. Until now a "fixed-price locale" (fr-FR, it-IT) reused the US
// control numbers verbatim: €35 is the same integer as $35, so the euro funnels
// rode the dollar constants (FALLBACK_VARIANT 3500/2500/4700, the bump 1277/977,
// the hard-coded U2 4700/3000) and only the CURRENCY changed at charge time. That
// breaks the moment a market's price is a DIFFERENT NUMBER, not just a different
// symbol: Czech sells at ~400 Kč, not 400-of-anything-else. So the new non-euro
// markets (CZK, PLN, DKK, SEK, NOK) need their own amounts, per locale, in one
// table — the price equivalent of what `market.currency` already does for the symbol.
//
// WHAT IS AND ISN'T IN HERE. Only FIXED-PRICE locales appear. en and es-US sell into
// the US market and run the weighted USD price A/B pool (server/lib/priceVariant.ts) —
// they are deliberately absent, and a lookup returns null so those callers keep their
// existing US path untouched. fr-FR and it-IT mirror the historical USD integers in
// euros and so must stay byte-identical to the constants they replaced; a test pins
// every one of their amounts to the US control + the shared bump constants, so this
// table can never silently drift the live French/Italian prices.
//
// WHERE THE NUMBERS GO. Every price a buyer is shown, charged or told flows from this
// one table for a fixed-price locale: main + downsell (priceVariant), the two bump
// tiers (orderBump), U1 and U2 full/downsell (routes.ts checkout). That is the whole
// point — U2 in particular used to be a hard-coded 4700/3000 that bypassed every
// locale lookup, which would have charged a Czech buyer 47 Kč.

import { V1_BUMP_CENTS, V1_BUMP_CENTS_DOWNSELL } from './orderBump';
import { FIXED_EURO_LOCALES, localeDef, type LocaleCode } from './locales';

/**
 * The seven amounts a V1 /fb funnel ever charges, in the locale's own currency,
 * as MINOR units (cents / haléř / øre) — the unit Stripe's `unit_amount` wants.
 *
 * A closed, exhaustive shape rather than a map so a new locale cannot ship with a
 * price silently missing: TypeScript requires all seven.
 */
export interface LocalePriceTable {
  /** Main offer. */
  mainCents: number;
  /** Downsell (she said the main was too much). */
  downsellCents: number;
  /** Order bump riding the MAIN checkout. */
  bumpMainCents: number;
  /** Order bump riding the DOWNSELL checkout (the near-parity smaller ask). */
  bumpDownsellCents: number;
  /** Upsell 1 — Protection Ritual + lava stone (physical). */
  u1Cents: number;
  /** Upsell 2 — Manifestation bracelet, full price (physical). */
  u2FullCents: number;
  /** Upsell 2 downsell. */
  u2DownsellCents: number;
}

// The euro funnels' amounts ARE the US control integers, charged in euros. Written
// against the shared bump constants (not re-typed) so the bump tiers provably match
// the dollar funnel; a test pins main/downsell/U1/U2 to the US control (3500/2500/
// 4700/3000) so those can't drift either.
const EURO_AS_US_CONTROL: LocalePriceTable = {
  mainCents: 3500,
  downsellCents: 2500,
  bumpMainCents: V1_BUMP_CENTS,
  bumpDownsellCents: V1_BUMP_CENTS_DOWNSELL,
  u1Cents: 4700,
  u2FullCents: 4700,
  u2DownsellCents: 3000,
};

/**
 * The per-locale price tables. ONLY fixed-price locales appear.
 *
 * ⛔ Do NOT add en or es-US: they run the weighted USD price A/B pool. Adding them
 *    here would hand them a fixed price and silently remove them from the test.
 *
 * cs-CZ / pl-PL / da-DK / sv-SE / nb-NO land here once Joel approves each market's
 * numbers (CZK first: main 400 Kč digital is approved; the physical U1/U2 wait on
 * Paulin's landed-shipping cost). A euro market (fi-FI, nl-NL) reuses EURO_AS_US_CONTROL.
 */
export const LOCALE_PRICES: Partial<Record<LocaleCode, LocalePriceTable>> = {
  "fr-FR": EURO_AS_US_CONTROL,
  "it-IT": EURO_AS_US_CONTROL,
};

/**
 * The fixed price table for a locale, or null when the locale runs the US price A/B
 * pool (en, es-US) and has no fixed table. Callers branch on null to keep their
 * existing variant-pool path for the US market.
 */
export function localePriceTable(locale: LocaleCode): LocalePriceTable | null {
  return LOCALE_PRICES[locale] ?? null;
}

/**
 * True for a locale that charges a FIXED per-locale price and therefore sits out
 * every US price / gate A/B (the euro markets today; the new-currency markets too).
 * The assignment-time guards key off this.
 *
 * 🔴 HONOURS BOTH SOURCES ON PURPOSE. A locale qualifies if it has a table OR if it
 *    is in the legacy FIXED_EURO_LOCALES set. That second arm is what keeps a market
 *    added the OLD way working: Lewis's in-flight de-DE / es-ES add themselves to
 *    FIXED_EURO_LOCALES (the documented pattern) and must stay excluded from the US
 *    price split without also needing a table entry. A table-less-but-listed locale
 *    falls back to the control price in its own currency in the priceVariant guard,
 *    exactly as the pre-table code did. New-currency markets qualify via the table.
 */
export function isFixedPriceLocale(locale: LocaleCode): boolean {
  return localePriceTable(locale) !== null || FIXED_EURO_LOCALES.includes(locale);
}

/**
 * Render a NEW-currency amount (CZK, PLN, DKK, SEK, NOK) the way that market writes
 * it — symbol/placement, decimal comma, "kr"/"Kč"/"zł" — via Intl, from the locale's
 * own BCP-47 tag.
 *
 * 🔴 USD and EUR are handled by the EXISTING per-site formatting (prompts.ts,
 *    orderBump.ts, the upsell CTAs), which this must NOT change — "$12.77" and
 *    "12,77 €" are asserted byte-for-byte and differ per site (a regular space in the
 *    AI prompt, a no-break space in the bump copy). So this throws if handed usd/eur:
 *    the only correct caller is a new-currency site. The new markets price in whole
 *    units (no subunit in practice), so this rounds to 0 fraction digits.
 */
export function formatNewCurrency(cents: number, locale: LocaleCode): string {
  const { currency, intl } = localeDef(locale).market;
  if (currency === "usd" || currency === "eur") {
    throw new Error(
      `formatNewCurrency called for ${currency} (${locale}); usd/eur keep their existing per-site formatting`,
    );
  }
  return new Intl.NumberFormat(intl, {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(cents / 100);
}
