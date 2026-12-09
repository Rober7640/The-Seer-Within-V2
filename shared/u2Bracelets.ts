// The /fb Upsell 2 stone test (v1_fb_u2_stone_2026): which bracelet she bought, in ONE place
// the server and the client both read.
//
// The rule that drives the build (docs/dev-brief-2026-12-07-u2-stone-test.md §2): the bracelet
// she SAW is the bracelet she is CHARGED for and SHIPPED. The page sends `bracelet` with the
// charge; no `bracelet` means `manifestation`, so arm A and every other funnel send exactly
// what they send today.
//
// ⛔ `metadata.product` stays "manifestation_bracelet" on EVERY arm (n8n, the confirm-fallback
// product check, Trackdesk, PostHog, Meta, Google Ads and the Payments.AI completion check all
// match that exact string). The bracelet rides its own `bracelet` key.
//
// ⛔ `manifestation` holds today's exact strings. Nothing that reads this table for an arm-A
// order may change what that order shows or is charged as.

export type U2Bracelet = 'manifestation' | 'crackle' | 'rose';

/** The two stone arms. `manifestation` is today's eight-stone bracelet (arm A). */
export type U2Stone = Exclude<U2Bracelet, 'manifestation'>;

export const U2_BRACELETS: readonly U2Bracelet[] = ['manifestation', 'crackle', 'rose'];
export const U2_STONES: readonly U2Stone[] = ['crackle', 'rose'];

export interface U2BraceletInfo {
  /** Stripe 1-click `description` (the dashboard column), before the funnel suffix (" - FB"). */
  stripeName: { full: string; downsell: string };
  /** Hosted Stripe checkout product name, before the funnel suffix. Today's $47 says "(Attuned)". */
  hostedName: { full: string; downsell: string };
  /** The line under the name on the hosted Stripe checkout page. */
  hostedLine: string;
  /** Payments.AI card page (/pai/pay) product name. */
  paiName: { full: string; downsell: string };
  /** Shipping form: "Where should I send your <label>?" / "Ship My <Label> →". */
  shippingLabel: string;
  /** /success summary: the bold title and the line under it. */
  successTitle: string;
  successLine: string;
  /** The photo shown after INTRODUCE. */
  image: string;
  /** The extra AWeber tag on list 6939683. null ⇒ none (today's tags only). */
  aweberTag: string | null;
}

export const U2_BRACELET_INFO: Readonly<Record<U2Bracelet, U2BraceletInfo>> = {
  // Today's strings, byte for byte (server/routes.ts 1-click + hosted, server/routes/paiLive.ts
  // UPSELL_NAMES, Upsell2Page's shipping label and photo, SuccessPage's summary).
  manifestation: {
    stripeName: { full: 'Manifestation Bracelet', downsell: 'Manifestation Bracelet (Standard)' },
    hostedName: { full: 'Manifestation Bracelet (Attuned)', downsell: 'Manifestation Bracelet (Standard)' },
    hostedLine: 'Eight-stone manifestation bracelet attuned to your energy',
    paiName: { full: 'Manifestation Bracelet', downsell: 'Manifestation Bracelet (Standard)' },
    shippingLabel: 'manifestation bracelet',
    successTitle: 'Manifestation Bracelet',
    successLine: 'Your 8-stone bracelet ships within 48 hours',
    image: '/manifestation_bracelet.png',
    aweberTag: null,
  },
  // Names: the brief's §4 proposals (Joel's decision 1). /success: §4.6.
  crackle: {
    stripeName: { full: 'Clear Sight Bracelet (Crackle Quartz)', downsell: 'Clear Sight Bracelet (Crackle Quartz, Standard)' },
    hostedName: { full: 'Clear Sight Bracelet (Crackle Quartz)', downsell: 'Clear Sight Bracelet (Crackle Quartz, Standard)' },
    hostedLine: 'Clear crackle quartz bracelet',
    paiName: { full: 'Clear Sight Bracelet (Crackle Quartz)', downsell: 'Clear Sight Bracelet (Crackle Quartz, Standard)' },
    shippingLabel: 'Clear Sight Bracelet',
    successTitle: 'Clear Sight Bracelet',
    successLine: 'Your crackle quartz bracelet ships within 48 hours',
    image: '/products/crackle-quartz-1.jpg',
    aweberTag: 'u2-bracelet-crackle',
  },
  rose: {
    stripeName: { full: 'Rose Quartz Bracelet', downsell: 'Rose Quartz Bracelet (Standard)' },
    hostedName: { full: 'Rose Quartz Bracelet', downsell: 'Rose Quartz Bracelet (Standard)' },
    hostedLine: 'Rose quartz bracelet',
    paiName: { full: 'Rose Quartz Bracelet', downsell: 'Rose Quartz Bracelet (Standard)' },
    shippingLabel: 'Rose Quartz Bracelet',
    successTitle: 'Rose Quartz Bracelet',
    successLine: 'Your rose quartz bracelet ships within 48 hours',
    image: '/products/rose-quartz-1.jpg',
    aweberTag: 'u2-bracelet-rose',
  },
};

/** A stone arm, or null for anything else (manifestation, absent, malformed). Exact match only. */
export function parseU2Stone(raw: unknown): U2Stone | null {
  return raw === 'crackle' || raw === 'rose' ? raw : null;
}

/** Any bracelet value → a known bracelet. Absent / malformed ⇒ manifestation (today's). */
export function parseU2Bracelet(raw: unknown): U2Bracelet {
  return parseU2Stone(raw) ?? 'manifestation';
}

export function u2BraceletInfo(raw: unknown): U2BraceletInfo {
  return U2_BRACELET_INFO[parseU2Bracelet(raw)];
}
