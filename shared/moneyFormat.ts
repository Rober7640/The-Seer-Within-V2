// Money formatting for the NEW-currency markets (CZK, PLN, DKK, SEK, NOK).
//
// Its own module, depending on nothing but the locale registry, ON PURPOSE: both
// orderBump.ts and localePrices.ts need it, and localePrices imports orderBump for the
// bump constants — so if the formatter lived in either, the other's import would close
// a cycle that breaks localePrices' module-init (it reads the bump constants at load).
// A leaf module both can import keeps the graph acyclic.
//
// 🔴 USD and EUR are deliberately NOT handled here. "$12.77" and "12,77 €" are rendered
//    by the existing per-site code (prompts.ts, orderBump.ts, the upsell CTAs) and are
//    asserted byte-for-byte — and they even differ per site (a regular space before €
//    in the AI prompt, a no-break space in the bump copy). Centralising them through
//    Intl would shift that whitespace/placement and fail those snapshots. So this throws
//    on usd/eur: the only correct caller is a new-currency site.

import { localeDef, type LocaleCode } from "./locales";

/**
 * Render a new-currency amount the way that market writes it — symbol, placement,
 * decimal comma, "kr"/"Kč"/"zł" — from the locale's own BCP-47 tag via Intl. The new
 * markets price in whole units (no subunit in practice), so this rounds to 0 fraction
 * digits. `cents` is minor units, as everywhere else in the funnel.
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
