// Which `be_` product Upsell 2 charges, as pure functions so they can be tested without React.
// useUpsell2Chat.ts calls both. The U2 counterpart of ./upsell1Downsell.ts.
//
// ⛔ Every offer before 14 has no `upsell2Product` (the server leaves the key out), so it charges
// `be_bracelet` and tracks as `manifestation_bracelet`, exactly as before.
//
// Tests: upsell2Product.test.ts

export interface Upsell2ProductData {
  upsell2Product?: string;
}

/** The product named to /api/backend/upsell/charge and /fallback-checkout. */
export function upsell2BackendProduct(user: Upsell2ProductData | null | undefined): string {
  return user?.upsell2Product ?? 'be_bracelet';
}

/** The PostHog `product` name. V1's literal for every offer without its own U2 product. */
export function upsell2PhProduct(user: Upsell2ProductData | null | undefined): string {
  return user?.upsell2Product ? user.upsell2Product.replace(/^be_/, '') : 'manifestation_bracelet';
}
