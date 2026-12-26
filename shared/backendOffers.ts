// The backend deck's offer catalog — and the ONE place a backend price is written.
//
// Workflow: improve-v1/v1-one-time-BEs/docs/0-WORKFLOW.md — Phase A, asset S1/S5.
//
// ── Why this lives in shared/ ────────────────────────────────────────────────────
// The booking screens PRINT a price and the checkout endpoint CHARGES one. If those
// two numbers live in two files they will eventually disagree, and the disagreement
// is only ever discovered by a buyer. So the screens import their constants from
// here, and `resolveBackendCharge()` below — the only thing that decides what Stripe
// is told — reads the same rows.
//
// ── The one security rule ────────────────────────────────────────────────────────
// The browser posts { offer, treatment, bump, amountCents?, firstName? } and NOTHING
// that sets a price. A fixed offer's price is looked up here; a pay-what-you-want
// offer's amount is the only number the buyer can supply, and it is floor-checked
// here, server-side. If the client could send a price, anyone could buy a $35 reading
// for one cent.
//
// A PRICE-TESTED offer (04) is still a fixed price. The SERVER resolves which arm of the
// split test she is in and passes that arm's price as `armCents`; it is honoured only when
// the catalog lists it in `testCents` — see `priceBackendOffer()`.
//
// ── Why the Stripe product keys are new strings ──────────────────────────────────
// Every branch of the live Stripe webhook is keyed on `metadata.product`, and skips a
// value it does not recognise (the same trick `bracelet_*` uses — see
// server/routes/products.ts). `be_*` is unknown to all of them, so no backend order
// can fire a Meta CAPI Purchase, a Google Ads conversion, a PostHog funnel event, or
// any soulmate/V1 branch. Six funnels share that webhook and none of them may move.
//
// 🔴 NEVER add `trackdeskClickId` to a backend checkout's metadata. The webhook's
// Trackdesk branch defaults an unrecognised product to conversionType 'sale', which
// would book a backend reading as a main-funnel affiliate sale.

import { STRIPE_CHECKOUT_SHIPPING_COUNTRIES } from './shippingCountries';

export type BackendOfferKey =
  | 'twin-flame'
  | 'judgement-day'
  | 'tea-reading'
  | 'pixiu-bracelet'
  | 'marcus-daily'
  | 'marcus-reading'
  | 'heart-cleanser'
  | 'soulmate-initials'
  | 'unsent-letter'
  | 'lucky-numbers'
  | 'twelve-words';

/** Which of the two booking treatments sold it — decides where a cancel returns to. */
export type BookingTreatment = 'page' | 'chat';

// ─── The numbers ───────────────────────────────────────────────────────────────
// Exported individually as well as through the catalog, because the booking screens
// want a bare constant and the server wants a row. Same value either way.

/** 02 — fixed price. */
export const TWIN_FLAME_PRICE_CENTS = 3500;
export const TWIN_FLAME_BUMP_CENTS = 1277;

// ⛔ 02's bump gets its OWN key, exactly as 03's does. n8n exact-matches this
// string to decide what to fulfil, so reusing V1's `double_reading` would post her
// a second reading instead of the Astro Force instructional (copy: 02-C4).
export const TWIN_FLAME_BUMP_PRODUCT_KEY = 'astro_force';

// 03 — pay-what-you-want floor, decision D4 (2026-08-08). ⛔ Enforced, never
// printed, and never spoken mid-keystroke. The booking screens own the "never
// spoken" half; this file owns the enforcement.
export const JUDGEMENT_MIN_CENTS = 1700;

// Fixed price on a pay-what-you-want offer, and coherent: the WORKING is priced by
// what she can give; the instructional is a defined product with a defined price.
export const JUDGEMENT_BUMP_CENTS = 1277;

// ⛔ 03's bump key — see the note on 02's above.
export const JUDGEMENT_BUMP_PRODUCT_KEY = 'unburdening';

// 04 — The Turn, a tea-leaf reading by Evelyn Cross. ONE FIXED PRICE, under a 50/50 PRICE
// SPLIT TEST (operator 2026-10-11: "no price hike" — the day ladder $35/$47/$57/$67 is retired):
// arm A $35 (control) vs arm B $45. The arm is decided by the SERVER and sticky per visitor —
// experiment `be_04_price_2026`, resolved by resolveBe04Price() in server/lib/experiments.ts.
// The test ships DRAFT: until someone starts it in /admin/experiments, everyone pays $35.
//
// 🔴 The browser never names a price. Checkout re-resolves her arm and hands its cents to
//    priceBackendOffer() as `armCents`, which is honoured only when it is one of
//    TEA_READING_TEST_CENTS — so the worst a bad payload can do is fall back to $35.
export const TEA_READING_PRICE_CENTS = 3500;

/**
 * The split test's arms and what each charges. A is the control and lists first, exactly as
 * the experiment row does. Used for the closed set below and for the `?arm=` PREVIEW only —
 * a live price comes from the experiment's payload, checked against TEA_READING_TEST_CENTS.
 */
export const TEA_READING_PRICE_ARMS = { A: 3500, B: 4500 } as const;
export type TeaReadingPriceArm = keyof typeof TEA_READING_PRICE_ARMS;

/** ⛔ The ONLY prices 04 can ever charge. Anything else the server is handed is ignored. */
export const TEA_READING_TEST_CENTS: readonly number[] = Object.values(TEA_READING_PRICE_ARMS);

export function isTeaReadingPriceArm(value: unknown): value is TeaReadingPriceArm {
  return value === 'A' || value === 'B';
}

// 04's bump — "The Double Turning": Evelyn reads her cup a second time, to put twice the
// strength into the same reading. $12.77 flat at either price. ⭐ INTANGIBLE (operator
// 2026-10-11): nothing extra is delivered — no page, no email, no link. Same reading, same 21
// days. ⛔ NOT a speed bump: it does not change the 24-hour delivery (unlike 08's).
// (It replaced "The Still Cup", a delivered nightly instructional, on 2026-10-11.)
export const TEA_READING_BUMP_CENTS = 1277;

// ⛔ 04's bump key — see the note on 02's above. n8n exact-matches `metadata.bumpProduct`, so
// this is a NEW key of its own, never another offer's (and not the retired 'still_cup').
export const TEA_READING_BUMP_PRODUCT_KEY = 'double_turning';

/** Every 04 reading arrives within this many hours, bump or no bump. */
export const TEA_READING_DELIVERY_HOURS = 24;

/**
 * The three interpretations of 04's one cup photo — one finished reading each (04-DELIVERABLES
 * D7). ⭐ Operator 2026-10-11: she does NOT pick. The server draws one at random at checkout
 * (server/lib/be04Draw.ts) and writes it to Stripe metadata `cup`.
 *
 * ⛔ These slugs are an API: Stripe metadata `cup`, and the env var names that hold each
 *    reading's link (BE04_READING_URL_TURNED_HANDLE, …). Add slugs; never rename one.
 */
export const TEA_CUPS = ['turned-handle', 'divided-rim', 'sunken-leaf'] as const;
export type TeaCup = (typeof TEA_CUPS)[number];

/**
 * The fallback for a session whose metadata has no valid `cup` — The Divided Rim. Checkout
 * never writes one (it always writes a drawn cup); this only keeps the delivery job from
 * stalling on an old or hand-made session.
 */
export const TEA_CUP_DEFAULT: TeaCup = 'divided-rim';

export function isTeaCup(value: unknown): value is TeaCup {
  return typeof value === 'string' && (TEA_CUPS as readonly string[]).includes(value);
}

/**
 * Her cup, read back off Stripe metadata (the delivery job). A valid slug is kept; anything
 * else is TEA_CUP_DEFAULT. ⛔ Never used to read a cup from the browser — the cup is drawn.
 */
export function resolveTeaCup(value: unknown): TeaCup {
  const slug = typeof value === 'string' ? value.trim().toLowerCase() : value;
  return isTeaCup(slug) ? slug : TEA_CUP_DEFAULT;
}

// 06 — fixed price, decision D2 (2026-09-02, HANDOVER §2). A real physical object
// (black agate + cast Pixiu + sealed capsule), priced accordingly. No PWYW, no ladder.
export const PIXIU_BRACELET_PRICE_CENTS = 4900;

// 06's bump — "The Closed Purse", $11.11 (06-C3, confirmed 2026-09-02). The repeating
// 1s are a deliberate numerology touch on a money offer, same spirit as 02's $12.77.
export const PIXIU_BRACELET_BUMP_CENTS = 1111;

// ⛔ 06's bump key — see the note on 02's above. A text-only self-performed noticing
// practice (06-C3), NOT a shipped companion piece — never reuse a physical product key.
export const PIXIU_BRACELET_BUMP_PRODUCT_KEY = 'closed_purse';

/**
 * The ceiling on a pay-what-you-want amount.
 *
 * Not a price — a typo guard. The letter anchors $300, so a four-figure gift is
 * real but rare, and a five-figure one is almost always a slipped decimal point.
 * We REFUSE above this rather than charging it: a wrong charge she has to dispute
 * costs far more than a checkout she has to retry. The screens surface the refusal.
 */
export const BACKEND_PWYW_MAX_CENTS = 100_000;

// 07 — Marcus Daily Tarot. ⭐ The deck's first RECURRING offer, and its first TIERED one.
//
// ⛔ 07-C5, locked 2026-09-04: a rung is HOW MANY OF HER QUESTIONS Marcus answers off one
//    morning's cut. It is NEVER a quantity of our cards. The keys are unchanged from the
//    old block ladder on purpose — Stripe, `be_orders.tier` and every test already read
//    'spread' / 'pattern' / 'table'. Only what they MEAN changed.
//
// 🔴 THE LADDER IS DEFINED IN improve-v1/v1-one-time-BEs/scripts/07-spreads.json
//    (`tier_model.tiers`). These constants are a second copy, because shared/ is bundled
//    into the browser and cannot read a build script's JSON. `check-07-registry.mjs`
//    asserts the two agree — if you change a price here, that check fails until the
//    registry matches, which is the point.
export const MARCUS_DAILY_TIER_CENTS = {
  spread: 3500,
  pattern: 5700,
  table: 8700,
} as const;

// ⛔ n8n exact-matches this string (node 4 tests `o.bump_product_key === 'marcus_same_day'`).
export const MARCUS_DAILY_BUMP_PRODUCT_KEY = 'marcus_same_day';
export const MARCUS_DAILY_BUMP_CENTS = 1277;

// 08 — Marcus Stone's personal tarot reading. ONE fixed thing, unlike 07: an edition
// (a named spread, exported by scripts/export-08-editions.py) read against her full
// birth name and date of birth, written and sent within 24 hours.
// Operator decision 2026-09-14 (amends D5): her first name, full birth name and date of
// birth are collected on the booking page, not as Stripe custom fields — Stripe forbids
// personal data in custom fields. Stripe keeps email, card and name on card.
//
// 🔴 08 is NOT 07. Same persona, different product, different Stripe product key,
//    different bump key, different tables. Nothing here may reuse a 07 string —
//    n8n exact-matches `be_marcus_daily` / `marcus_same_day` for the daily's fulfilment.
export const MARCUS_READING_PRICE_CENTS = 3500;

// 08's bump — "+ 12-hour delivery". Halves the 24h SLA; the price is the same $12.77
// the deck's other instructional bumps carry (02/03/07). ⛔ Own key, never 07's.
export const MARCUS_READING_BUMP_PRODUCT_KEY = 'marcus_speed';
export const MARCUS_READING_BUMP_CENTS = 1277;

// 09 — the Heart Cleanser Love Charm (operator, 2026-09-15). A PHYSICAL object from our
// own stock, packed and shipped by us, free shipping worldwide, ships within 2 business
// days (dispatch — the delivery clock starts after that). Fixed price, quantity one.
export const HEART_CLEANSER_PRICE_CENTS = 5500;

// 09's bump — Reiki charging by Evelyn before the charm is packed, $11.11 (09-C3; Joel,
// 2026-09-15, superseding "no order bump"). ⭐ The deck's first bump that is a REAL SERVICE
// done by hand, not a text instructional: someone charges each bump buyer's charm before it
// is packed, inside the same 2-business-day dispatch window. That is why it carries a
// `packingAlert` — be_shipments records it and the operator alert leads with it.
export const HEART_CLEANSER_BUMP_CENTS = 1111;

// ⛔ 09's bump key — see the note on 02's above. Never 06's `closed_purse`: that one is an
//    emailed instructional, and nothing is done to the bracelet.
export const HEART_CLEANSER_BUMP_PRODUCT_KEY = 'reiki_charge';

// 10 — the Soulmate Initials Reading (Evelyn VSL funnel). A DIGITAL offer, no shipping:
// her soulmate's initials, written for her and sent by email within 24 hours.
export const SOULMATE_INITIALS_PRICE_CENTS = 1900;

// 10's bump — "Charge my stone under tonight's moon", $11.11. Same repeating-1s numerology
// touch as 06/09's bumps.
export const SOULMATE_INITIALS_BUMP_CENTS = 1111;

// ⛔ 10's bump key — see the note on 02's above. n8n exact-matches this string.
export const SOULMATE_INITIALS_BUMP_PRODUCT_KEY = 'be_soulmate_initials_charge';

// 11 — The Unsent Letter, a twelve-card reading by Evelyn Cross. Same money as 02: $35 fixed.
// Her full birth name and date of birth are collected on OUR booking page and parked on
// be_order_intake, never on Stripe (11-DELIVERABLES, the operator's rule from 08).
export const UNSENT_LETTER_PRICE_CENTS = 3500;

// 11's bump — "Closing the Door", a one-page ritual she does herself after reading the letter.
// ⭐ It is the last page of her PDF (11-DELIVERABLES), so it has no email of its own.
// ⛔ NOT a speed bump: delivery is 24 hours with or without it (unlike 08's).
export const UNSENT_LETTER_BUMP_CENTS = 1277;

// ⛔ 11's bump key — see the note on 02's above. n8n exact-matches this string.
export const UNSENT_LETTER_BUMP_PRODUCT_KEY = 'closing_the_door';

/** Every 11 reading arrives within this many hours, bump or no bump. */
export const UNSENT_LETTER_DELIVERY_HOURS = 24;

// 12 — Lucky Numbers, a numbers reading by Evelyn Cross (no tarot). Same money as 11: $35 fixed.
// Her full birth name and date of birth are collected on OUR booking page and parked on
// be_order_intake, never on Stripe — exactly as 11 (docs/12/12-DELIVERABLES.md).
export const LUCKY_NUMBERS_PRICE_CENTS = 3500;

// 12's bump — "The Full Year": every lucky day she has in 2027, on one calendar page, the last
// page of her PDF. ⛔ NOT a speed bump: delivery is 24 hours with or without it.
export const LUCKY_NUMBERS_BUMP_CENTS = 1277;

// ⛔ 12's bump key — see the note on 02's above. n8n exact-matches this string.
export const LUCKY_NUMBERS_BUMP_PRODUCT_KEY = 'full_year';

/** Every 12 reading arrives within this many hours, bump or no bump. */
export const LUCKY_NUMBERS_DELIVERY_HOURS = 24;

// 14 — The Twelve Words, a twelve-card reading by Evelyn Cross. Same money as 02 and 11: $35 fixed.
// Her birth name and date of birth are collected on OUR booking page and parked on
// be_order_intake, never on Stripe, exactly as 11 (docs/14/0-WORKFLOW-14.md).
export const TWELVE_WORDS_PRICE_CENTS = 3500;

// 14's bump — "The Answer": a one-page practice for the next time she hears it, the last page of
// her PDF. ⛔ NOT a speed bump: delivery is about 24 hours with or without it.
export const TWELVE_WORDS_BUMP_CENTS = 1277;

// ⛔ 14's bump key — see the note on 02's above. n8n exact-matches this string.
export const TWELVE_WORDS_BUMP_PRODUCT_KEY = 'the_answer';

/** Every 14 reading arrives in about this many hours, bump or no bump. */
export const TWELVE_WORDS_DELIVERY_HOURS = 24;

/**
 * The offers whose booking page takes her full birth name and date of birth (11, 12 and 14). The
 * server checks both fields, parks them on be_order_intake, and reads her ?fn= first name back
 * from there — never from Stripe, never from the name on the card.
 */
export const BIRTH_INTAKE_OFFERS: readonly BackendOfferKey[] = [
  'unsent-letter',
  'lucky-numbers',
  'twelve-words',
];

export function takesBirthIntake(key: unknown): boolean {
  return typeof key === 'string' && (BIRTH_INTAKE_OFFERS as readonly string[]).includes(key);
}

// ─── The catalog ───────────────────────────────────────────────────────────────

/** 07's rungs. ⛔ The key is what the browser may send; the price is looked up here. */
export type BackendTier = 'spread' | 'pattern' | 'table';

export const BACKEND_TIER_ORDER: readonly BackendTier[] = ['spread', 'pattern', 'table'];

export function isBackendTier(value: unknown): value is BackendTier {
  return value === 'spread' || value === 'pattern' || value === 'table';
}

export interface BackendTierListing {
  /** What Stripe shows her for this rung. */
  label: string;
  /** ⭐ 07-C5: how many of HER questions this rung answers. 1, 2 or 3. */
  questions: number;
  priceCents: number;
}

export type BackendPricing =
  | {
      model: 'fixed';
      priceCents: number;
      /**
       * ⭐ A PRICE SPLIT TEST's closed set of arm prices (04 only). `priceCents` stays the
       * control. The server may hand priceBackendOffer() an `armCents`; it is charged ONLY when
       * it is in this list. ⛔ Never filled from the browser. Undefined ⇒ `armCents` is ignored.
       */
      testCents?: readonly number[];
    }
  | { model: 'pwyw'; minCents: number; maxCents: number }
  /**
   * ⭐ One offer, several prices, chosen by a NAMED RUNG.
   *
   * 🔴 This exists so the browser can pick a price WITHOUT sending one. It posts
   * `tier: 'pattern'`; the cents are looked up here, server-side, exactly as a fixed
   * offer's are. ⛔ Never widen this to accept an amount — that is the one security rule
   * this file has, and a tiered offer is the easiest place to lose it.
   */
  | { model: 'tiered'; tiers: Record<BackendTier, BackendTierListing> };

/** `$35`, or `$12.77` when there are cents. For display only — never parsed back. */
export function priceLabel(cents: number): string {
  return cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`;
}

/**
 * The split-test arm price to charge on a fixed offer, or null to charge its `priceCents`.
 * Null unless the offer lists a `testCents` set AND `armCents` is a whole number inside it.
 */
function testArmCents(
  pricing: Extract<BackendPricing, { model: 'fixed' }>,
  armCents: unknown,
): number | null {
  if (!pricing.testCents || typeof armCents !== 'number' || !Number.isInteger(armCents)) return null;
  return pricing.testCents.includes(armCents) ? armCents : null;
}

export interface BackendOfferBump {
  /** ⛔ n8n exact-matches this. Add keys; never rename one. */
  productKey: string;
  cents: number;
  /** What Stripe prints on its own page and on her card statement line item. */
  stripeName: string;
  /**
   * PHYSICAL offers only: set when the bump is something a person must DO TO THE PARCEL
   * before it is packed (09's Reiki charging). The operator's parcel alert leads its subject
   * and first line with it, so a bump order cannot be packed as a plain one.
   * UNDEFINED ⇒ nothing happens at packing (every text-instructional bump: 02/03/06/07/08).
   */
  packingAlert?: string;
}

export interface BackendOffer {
  key: BackendOfferKey;
  /** The deck's number, as every doc cites it. */
  number: '02' | '03' | '04' | '06' | '07' | '08' | '09' | '10' | '11' | '12' | '14';
  /** What Stripe shows her at checkout. */
  stripeName: string;
  stripeDescription: string;
  /** `metadata.product`. ⛔ Must start with the `be_` prefix — see the header. */
  stripeProduct: string;
  pricing: BackendPricing;
  /**
   * The order bump. UNDEFINED ⇒ the offer has none (no offer today). A checkout that asks
   * for a bump on such an offer is refused with `bump_unavailable` — never charged, never ignored.
   */
  bump?: BackendOfferBump;
  /** Where each treatment sends her back to when she cancels out of Stripe. */
  bookingPath: Record<BookingTreatment, string>;
  /**
   * A standalone long-form web sales page (the ESL on the web), when one exists. Follow-up
   * emails point here; its CTA forwards ?fn=/?c=/utm_* on to `bookingPath`. UNDEFINED ⇒ the
   * offer sells straight from the email letter into the booking page, with no web sales page.
   */
  salesPagePath?: string;
  /** Where Stripe returns her after paying. Gets `?s=<session>` appended. */
  successPath: string;
  /**
   * The post-purchase upsell chain's ENTRY (Upsell 1). When set, Stripe returns her
   * HERE with `?session_id=` instead of straight to `successPath` — she then flows
   * welcome1 → welcome2 → success (each hop wired via funnelPath). Undefined ⇒ no
   * upsells, straight to the receipt (e.g. an ACT offer with nothing to sell after).
   */
  upsellEntryPath?: string;
  /**
   * The `be_` product Upsell 1 sells for this offer (a key of the server's BACKEND_UPSELLS).
   * Undefined ⇒ the Protection Ritual, as every offer before 12. When set, /upsell/user-data
   * returns it (with its price and downsell price) and the U1 chat charges it by name.
   */
  upsell1Product?: string;
  /**
   * The `be_` product Upsell 2 sells for this offer (a key of the server's BACKEND_UPSELLS), the
   * same way. Undefined ⇒ the Manifestation Bracelet (`be_bracelet`), as every offer before 14.
   * ⚠ The offer's U2 copy must show and describe the same bracelet.
   */
  upsell2Product?: string;
  /**
   * Does everything AFTER the money exist for this offer?
   *
   * 🔴 A per-offer gate, deliberately separate from the client's
   * BACKEND_CHECKOUT_LIVE switch — otherwise flipping that one switch would take
   * EVERY offer live at once, including one whose `successPath` is still a 404 and
   * whose fulfilment cannot start. The checkout endpoint refuses a `false` outright,
   * so the refusal survives any client change.
   *
   * Set it true only when the offer's thank-you screen renders and (on an ACT offer)
   * its intake exists. ⛔ A paid product must never fail to arrive.
   */
  readyForMoney: boolean;
  /**
   * ACT offers only: her Entry form, sent to AWeber as `entry_url` so the woman who
   * closes the thank-you page can still be asked for the one thing fulfilment needs.
   *
   * ⚠ UNDEFINED means "that screen does not exist yet", and nothing is sent — an
   * emailed link to a 404 is worse than no link. 03's Entry form is workflow step
   * A6; set this the day it renders and the AWeber field starts filling itself.
   */
  entryPath?: string;
  /**
   * PHYSICAL offers only: collect a mailing address at checkout.
   *
   * When true, the checkout endpoint turns on Stripe Checkout's own
   * `shipping_address_collection`, so she enters her address on the SAME secure
   * page as her card — after the commitment ladder, never bolted onto it. The
   * address then lands on the Stripe session / PaymentIntent (visible in the
   * dashboard), which is the system of record fulfilment ships from — no new
   * screen, no new column, no migration. Undefined/false ⇒ a digital offer that
   * collects only the email (02, 03).
   */
  collectsShipping?: boolean;
  /**
   * PHYSICAL offers only: the countries Stripe Checkout lets her ship to.
   *
   * UNDEFINED ⇒ the server's default seven-country list (BACKEND_SHIPPING_COUNTRIES in
   * server/routes/backendOffers.ts), which is what 06 has always used. 09 ships free
   * worldwide, so it names STRIPE_CHECKOUT_SHIPPING_COUNTRIES (shared/shippingCountries.ts).
   * Plain strings — the server typechecks them against Stripe's own union.
   */
  shippingCountries?: readonly string[];
  /**
   * Extra questions Stripe's hosted Checkout asks on ITS page (`custom_fields`), for an
   * offer that collects nothing on the booking page (08, decision D5 2026-09-13).
   *
   * Plain shape on purpose — this file is bundled into the client, so it must not import
   * Stripe's types. The checkout endpoint maps each entry onto a required `type: 'text'`
   * field. ⛔ `key` is what the webhook reads off `session.custom_fields`; add keys, never
   * rename one. `label` ≤ 50 characters (Stripe's hard limit). Stripe allows at most three.
   */
  checkoutCustomFields?: readonly BackendCheckoutCustomField[];
  /**
   * When true, firstName/DOB are persisted to intake only and kept OUT of Stripe metadata
   * (spec §5). 10, 11 and 12. ⚠ `funnel: 'evelyn_vsl'` and `stone` are 10's alone, not part of this.
   */
  piiOutOfStripe?: boolean;
}

export interface BackendCheckoutCustomField {
  /** Stripe `custom_fields[].key` — alphanumeric/underscore, ≤ 200 chars. */
  key: string;
  /** What she reads on the Checkout page. ≤ 50 characters. */
  label: string;
  minLength?: number;
  maxLength: number;
}

/** Stripe caps a Checkout custom-field label at this many characters. */
export const STRIPE_CUSTOM_FIELD_LABEL_MAX = 50;

export const BACKEND_OFFER_CATALOG: Record<BackendOfferKey, BackendOffer> = {
  'twin-flame': {
    key: 'twin-flame',
    number: '02',
    stripeName: 'The Twin Flame Tarot Reading',
    stripeDescription: 'A twelve-card reading, written for you and sent within 24 hours.',
    stripeProduct: 'be_twin_flame',
    pricing: { model: 'fixed', priceCents: TWIN_FLAME_PRICE_CENTS },
    bump: {
      productKey: TWIN_FLAME_BUMP_PRODUCT_KEY,
      cents: TWIN_FLAME_BUMP_CENTS,
      stripeName: '+ Astro Force instructional',
    },
    bookingPath: {
      page: '/tarot/twin-flame/preview-page',
      chat: '/tarot/twin-flame/preview-chat',
    },
    successPath: '/tarot/twin-flame/success',
    // After payment she enters the upsell chain (Protection Ritual → Bracelet →
    // receipt) — the twin-flame pages, because the URL prefix drives isTwinFlameOffer().
    upsellEntryPath: '/tarot/twin-flame/welcome1',
    // Its thank-you screen renders (TwinFlameThankYouPage, route registered) and 02 is
    // a READING offer, so nothing is needed from her before fulfilment can start.
    readyForMoney: true,
  },
  'judgement-day': {
    key: 'judgement-day',
    number: '03',
    stripeName: 'Judgement Day',
    stripeDescription: 'A three-night working, opened on your behalf.',
    stripeProduct: 'be_judgement_day',
    pricing: {
      model: 'pwyw',
      minCents: JUDGEMENT_MIN_CENTS,
      maxCents: BACKEND_PWYW_MAX_CENTS,
    },
    bump: {
      productKey: JUDGEMENT_BUMP_PRODUCT_KEY,
      cents: JUDGEMENT_BUMP_CENTS,
      stripeName: '+ The Unburdening instructional',
    },
    bookingPath: {
      // Chat is the default treatment and owns the offer root; the page is the
      // fallback at /page. Used for the Stripe cancel_url per treatment.
      page: '/offers/wiccan/judgement-day/page',
      chat: '/offers/wiccan/judgement-day/chat',
    },
    successPath: '/offers/wiccan/judgement-day/success',
    upsellEntryPath: '/offers/upsell/welcome1',
    // entryPath: '/offers/wiccan/judgement-day/entry',  ← A6. See the field's note.
    //
    // Thank-you screen renders (Task 6); upsell chain wired (Task 7). Entry form
    // is out of scope — booking directs her to reply by email instead.
    readyForMoney: true,
  },

  // ⭐ 04 — The Turn. A tea-leaf READING by Evelyn Cross, sold by email to past buyers, at one
  // fixed price under the deck's first PRICE SPLIT TEST, $35 vs $45 (see TEA_READING_PRICE_ARMS).
  // Checkout draws one of three cups at random (TEA_CUPS, operator 2026-10-11 — no pick); the
  // cup decides which of three finished readings she is sent, by AWeber tag + `reading_url`
  // within 24 hours (server/lib/be04Delivery.ts).
  'tea-reading': {
    key: 'tea-reading',
    number: '04',
    // ⚠ Both lines print on her card receipt, so they are plain and true. Deck-wide rule:
    // the verb is never "buy".
    stripeName: 'The Turn — tea-leaf reading by Evelyn Cross',
    stripeDescription: 'Your 21-day reading, delivered within 24 hours.',
    stripeProduct: 'be_tea_reading',
    // $35 unless the server resolved her into arm B of `be_04_price_2026` — and then only a
    // price in this closed set (the checkout route passes it as `armCents`).
    pricing: { model: 'fixed', priceCents: TEA_READING_PRICE_CENTS, testCents: TEA_READING_TEST_CENTS },
    bump: {
      productKey: TEA_READING_BUMP_PRODUCT_KEY,
      cents: TEA_READING_BUMP_CENTS,
      // Prints on her card receipt — plain.
      stripeName: 'The Double Turning',
    },
    bookingPath: {
      page: '/offers/wiccan/tea-reading',
      chat: '/offers/wiccan/tea-reading/chat',
    },
    successPath: '/offers/wiccan/tea-reading/success',
    // V1's two upsells through the shared backend upsell engine, exactly as 03/06/09.
    upsellEntryPath: '/offers/upsell/welcome1',
    // A digital reading: email only, no mailing address.
    collectsShipping: false,
    // 🔴 FALSE. Flip only when the booking page, chat and receipt render, the
    //    three reading PDFs are hosted (BE04_READING_URL_*), the AWeber Campaigns on the be-04
    //    tags exist, the `be_04_price_2026` draft row has been created, and a Stripe TEST-mode
    //    order has been walked end to end — delivery email included.
    readyForMoney: false,
  },

  'pixiu-bracelet': {
    key: 'pixiu-bracelet',
    number: '06',
    // Deck-wide rule: the verb is never "buy". This label is deliberately DESCRIPTIVE
    // (material + creature + intent), not the short "The Wishing Bracelet": it is the
    // checkout line item AND the PI description ("BE 06 · …") that fulfilment reads to
    // pick the right bracelet — a short name got the wrong one shipped. Keep it specific.
    stripeName: 'Wishing Bracelet Black Agate Pixiu Wealth',
    stripeDescription: 'A black agate Pixiu bracelet with a sealed wish capsule, made and posted to you.',
    stripeProduct: 'be_pixiu_bracelet',
    pricing: { model: 'fixed', priceCents: PIXIU_BRACELET_PRICE_CENTS },
    bump: {
      productKey: PIXIU_BRACELET_BUMP_PRODUCT_KEY,
      cents: PIXIU_BRACELET_BUMP_CENTS,
      stripeName: '+ The Closed Purse instructional',
    },
    // 06 is page-only (no chat variant — a physical object has no AI conversation,
    // just five static statements). Both treatment keys point at the one booking page
    // so a Stripe cancel always returns somewhere real.
    bookingPath: {
      page: '/offers/wiccan/pixiu-bracelet',
      chat: '/offers/wiccan/pixiu-bracelet',
    },
    successPath: '/offers/wiccan/pixiu-bracelet/success',
    // Shared upsell chain (Protection Ritual → Manifestation Bracelet → receipt),
    // resolved from the booking session — same engine 03 uses. 06's upsells reuse
    // V1's products verbatim past their opening beats (HANDOVER §2).
    // ⚠ Physical-product shipping (the bracelet's own address) is collected AFTER
    // Stripe succeeds via the existing ShippingForm pattern — wired at page build.
    upsellEntryPath: '/offers/upsell/welcome1',
    // 06 is the deck's first PHYSICAL product — Stripe Checkout collects the
    // mailing address (see collectsShipping's note). This is what a paid order
    // must have before it can be fulfilled.
    collectsShipping: true,
    // 🔴 Stays false until real Stripe price IDs exist and a test order has been
    // walked end to end. A paid physical product must never fail to arrive.
    // The booking + thank-you screens render and shipping is now collected; the
    // remaining gate is the Stripe-test paid walk (HANDOVER §5).
    // ⚠ TEMP for dev testing — flipped true so checkout opens on the dev site.
    // 🔴 MUST be reverted to false for the Production merge until real launch
    // (bump deliverable + AWeber campaigns must exist first). This commit is
    // deliberately separate so it can be dropped from the prod PR.
    readyForMoney: true,
  },

  // ⭐ 07 — Marcus Daily Tarot. The deck's first RECURRING offer: what she buys is not
  // "the offer", it is ONE MORNING'S CUT at one rung, against a question she typed.
  // That is why `be_orders` carries spread_key / draw_date / tier / topic / question.
  'marcus-daily': {
    key: 'marcus-daily',
    number: '07',
    stripeName: 'Marcus Daily Tarot',
    stripeDescription: "Your question, read against this morning's cut.",
    stripeProduct: 'be_marcus_daily',
    pricing: {
      model: 'tiered',
      tiers: {
        spread: { label: 'The Spread', questions: 1, priceCents: MARCUS_DAILY_TIER_CENTS.spread },
        pattern: { label: 'The Second Question', questions: 2, priceCents: MARCUS_DAILY_TIER_CENTS.pattern },
        table: { label: 'The Third Question', questions: 3, priceCents: MARCUS_DAILY_TIER_CENTS.table },
      },
    },
    bump: {
      productKey: MARCUS_DAILY_BUMP_PRODUCT_KEY,
      cents: MARCUS_DAILY_BUMP_CENTS,
      stripeName: '+ Read first, same morning',
    },
    // ⚠ Placeholder. The 07 booking page is still a static mockup in
    // copy/07-marcus/07-C1-booking-page-h2.html whose CTA ends in alert("[mockup] →
    // Stripe"); there is no route in client/ yet. `readyForMoney: false` is what
    // actually stops a sale, so these paths cannot strand a buyer today.
    bookingPath: {
      page: '/marcus/daily',
      chat: '/marcus/daily/chat',
    },
    successPath: '/marcus/daily/success',
    //
    // 🔴 FALSE, and it is not close. Three separate reasons, any one sufficient:
    //   1. No booking page exists as a route — the chosen design is a mockup.
    //   2. NOTHING WRITES THE INTAKE COLUMNS. Without spread_key / draw_date / tier /
    //      question on the order, fulfilment cannot know which cards she bought or what
    //      she asked, and the fulfilment endpoint answers 409 rather than guessing. A
    //      guessed tier is a reading she did not buy; a guessed spread is the wrong cards.
    //   3. n8n has never been proved against a spread in the current registry — the
    //      dry-run fixture names all seven RETIRED spreads. See check-07-registry.mjs.
    // ⛔ Flip this in the same commit that closes all three, never before.
    readyForMoney: false,
  },

  // ⭐ 08 — Marcus Stone's personal tarot reading. A ONE-TIME, fixed-price reading of a
  // named edition (spread) against her full birth name and date of birth. Same persona
  // as 07, a different product: 07 sells one morning's cut to the whole list, 08 sells a
  // reading written for one woman. Plan: improve-v1/v1-one-time-BEs/docs/08-marcus/PARALLEL-PLAN.md.
  'marcus-reading': {
    key: 'marcus-reading',
    number: '08',
    // Deck-wide rule: the verb is never "buy". Stripe's own label stays a plain noun.
    stripeName: 'Marcus Stone — your personal tarot reading',
    stripeDescription: 'A tarot reading, written for you by name and sent within 24 hours.',
    // ⛔ Not `be_marcus_daily`. The webhook maps this string back to the offer, and n8n's
    //    07 filter must never see an 08 order.
    stripeProduct: 'be_marcus_reading',
    pricing: { model: 'fixed', priceCents: MARCUS_READING_PRICE_CENTS },
    bump: {
      productKey: MARCUS_READING_BUMP_PRODUCT_KEY,
      cents: MARCUS_READING_BUMP_CENTS,
      stripeName: '+ 12-hour delivery',
    },
    // ⚠ Placeholders — none of these routes exist in client/ yet (wave 2, T6/T7). The
    // booking page is edition-scoped (`/marcus/reading/:editionId`); a Stripe cancel
    // returns her to the offer root, which T6 makes real. `readyForMoney: false` is what
    // actually stops a sale, so these paths cannot strand a buyer today.
    bookingPath: {
      page: '/marcus/reading',
      chat: '/marcus/reading',
    },
    successPath: '/marcus/reading/success',
    // After payment she lands on a bridge (T7), then the audio upsell (T8), then the
    // receipt. Unlike 02/03/06 this is NOT the shared Protection-Ritual chain.
    upsellEntryPath: '/marcus/reading/bridge',
    // A digital reading: email only, no mailing address.
    collectsShipping: false,
    // D5 as AMENDED 2026-09-14 by Joel: the three personal fields (first name Marcus uses,
    // full birth name, date of birth) are collected on OUR booking page, above the pay
    // button — client/src/pages/marcus/MarcusBooking.tsx, the checkout-sim design — and
    // parked on be_order_intake by POST /checkout before Stripe. Stripe's docs prohibit
    // personal data in Checkout `custom_fields` and offer no hint text, so Stripe now
    // collects only email, card and name on card. No custom fields on this offer; the
    // generic emission below the catalog stays for a future offer that needs one.
    // The webhook (server/lib/beOrders.ts) reads the intake first and falls back to
    // `session.custom_fields` only for sessions created before this change.
    checkoutCustomFields: [],
    //
    // 🔴 FALSE. Three separate reasons, any one sufficient:
    //   1. NO POST-PAYMENT PATH. `/marcus/reading/bridge` and `/marcus/reading/success`
    //      are not routes; a paid woman would land on a 404.
    //   2. NO FULFILMENT. Nothing draws the cards on payment, nothing stamps `due_at`,
    //      and the n8n Stage 2 workflow is not wired to an order (only Stage 1's writing
    //      nodes exist, driven by a manual input node).
    //   3. THE EMAILS ARE UNPROVEN. No transactional send helper exists for any BE offer,
    //      and the four 08 letters (order confirmation, audio confirmation, written
    //      delivery, audio delivery) have not been sent to a test inbox.
    // ⛔ Flip this in the same commit that closes all three, never before.
    readyForMoney: false,
  },

  // ⭐ 09 — the Heart Cleanser Love Charm. A PHYSICAL object from our own stock, the
  // deck's second shipped product after 06, and the first whose bump is done BY HAND.
  'heart-cleanser': {
    key: 'heart-cleanser',
    number: '09',
    // Deck-wide rule: the verb is never "buy". Stripe's own label stays a plain noun.
    stripeName: 'Heart Cleanser Love Charm',
    // ⚠ Placeholder copy for operator review. "Ships within" = dispatch, not delivery.
    stripeDescription: 'Free shipping worldwide. Ships within 2 business days.',
    stripeProduct: 'be_heart_cleanser',
    pricing: { model: 'fixed', priceCents: HEART_CLEANSER_PRICE_CENTS },
    // 09-C3 — see HEART_CLEANSER_BUMP_CENTS. Rides as line item 2 on the same session; the
    // webhook reads `metadata.bump` to flag the be_shipments row and the parcel alert.
    bump: {
      productKey: HEART_CLEANSER_BUMP_PRODUCT_KEY,
      cents: HEART_CLEANSER_BUMP_CENTS,
      stripeName: '+ Reiki charging by Evelyn before packing',
      packingAlert: 'REIKI CHARGE BEFORE PACKING',
    },
    // Page treatment only (no chat). Both treatment keys point at the one booking page so
    // a Stripe cancel always returns somewhere real — the same pattern as 06.
    bookingPath: {
      page: '/offers/heart-cleanser',
      chat: '/offers/heart-cleanser',
    },
    successPath: '/offers/heart-cleanser/success',
    // V1's two upsells through the shared backend upsell engine, exactly as 03/06.
    upsellEntryPath: '/offers/upsell/welcome1',
    // Stripe Checkout collects the address; the webhook records a be_shipments row.
    collectsShipping: true,
    shippingCountries: STRIPE_CHECKOUT_SHIPPING_COUNTRIES,
    // 🔴 FALSE in committed code. Flip only after the booking + success pages render, the
    //    be_shipments migration is applied, the AWeber Campaigns on be-09-* exist, and a
    //    Stripe TEST-mode order has been walked end to end (packing alert included).
    readyForMoney: false,
  },

  // ⭐ 10 — the Soulmate Initials Reading (Evelyn VSL funnel). A DIGITAL offer, no shipping:
  // her soulmate's initials, written for her and sent by email within 24 hours.
  'soulmate-initials': {
    key: 'soulmate-initials',
    number: '10',
    stripeName: 'Soulmate Initials Reading',
    stripeDescription: "Your soulmate's initials, written for you and sent by email within 24 hours.",
    stripeProduct: 'be_soulmate_initials',
    pricing: { model: 'fixed', priceCents: SOULMATE_INITIALS_PRICE_CENTS },
    bump: {
      productKey: SOULMATE_INITIALS_BUMP_PRODUCT_KEY,
      cents: SOULMATE_INITIALS_BUMP_CENTS,
      stripeName: "+ Charge my stone under tonight's moon",
    },
    bookingPath: { page: '/evelyn/checkout', chat: '/evelyn/checkout' },
    successPath: '/evelyn/thank-you',
    // V1's two upsells through the shared backend upsell engine, exactly as 03/06/09.
    upsellEntryPath: '/offers/upsell/welcome1',
    // Spec §5 — firstName/DOB stay out of Stripe metadata; they live in intake only.
    piiOutOfStripe: true,
    // 🔴 FALSE in committed code. The operator flips this once the booking + success
    //    pages render and fulfilment exists end to end — see the note on every other
    //    offer's gate above.
    readyForMoney: false,
  },

  // ⭐ 11 — The Unsent Letter. A READING by Evelyn Cross, sold by email to past buyers: twelve
  // cards and the letter "they" never sent. Page treatment only (one-tick lock, and the two
  // fields need a form). Docs: improve-v1/v1-one-time-BEs/docs/11/11-DELIVERABLES.md.
  'unsent-letter': {
    key: 'unsent-letter',
    number: '11',
    // ⚠ Both lines print on her card receipt, so they are plain and true. Deck-wide rule:
    // the verb is never "buy". ⛔ Nothing here says what her name and date are used for.
    stripeName: 'The Unsent Letter — tarot reading by Evelyn Cross',
    stripeDescription: 'A twelve-card reading, written for you and sent within 24 hours.',
    stripeProduct: 'be_unsent_letter',
    pricing: { model: 'fixed', priceCents: UNSENT_LETTER_PRICE_CENTS },
    bump: {
      productKey: UNSENT_LETTER_BUMP_PRODUCT_KEY,
      cents: UNSENT_LETTER_BUMP_CENTS,
      // 11-C3's Stripe line item. Prints on her card receipt — plain.
      stripeName: 'Closing the Door',
    },
    // Page treatment only. Both keys point at the one booking page so a Stripe cancel
    // always returns somewhere real — the same pattern as 06, 09 and 10.
    bookingPath: {
      page: '/tarot/unsent-letter',
      chat: '/tarot/unsent-letter',
    },
    // The ESL as a standalone web page. Follow-up emails point here; its CTA carries ?fn=/?c=
    // straight through to the booking page above.
    salesPagePath: '/tarot/unsent-letter/letter',
    successPath: '/tarot/unsent-letter/success',
    // V1's two upsells through the shared backend upsell engine, exactly as 03/04/06/09.
    upsellEntryPath: '/offers/upsell/welcome1',
    // A digital reading: email only, no mailing address.
    collectsShipping: false,
    // Her birth details and first name live on be_order_intake only. Stripe metadata carries
    // `c`, never them. ⛔ Her first name then has no Stripe backstop: the upsells and the
    // receipt read it back from the intake, and with no ?fn= she is "dear" everywhere.
    piiOutOfStripe: true,
    // 🔴 FALSE. Flip only when the reading exists, the fulfilment flow and delivery exist,
    //    the AWeber Campaigns on the be-11 tags exist, the lawyer has read it (11-C), and a
    //    Stripe TEST-mode order has been walked end to end — delivery email included.
    readyForMoney: false,
  },

  // ⭐ 12 — Lucky Numbers. A READING by Evelyn Cross, sold by email to past buyers (a split test:
  // arm A ?c=1…5, arm B ?c=11…15): her 3 lucky numbers, 6 to play, a 4-digit PIN, 12 days in
  // 2027 and the number to stop using. Numbers only, no tarot. Page treatment only, 11's shape.
  // Docs: improve-v1/v1-one-time-BEs/docs/12/12-DELIVERABLES.md.
  'lucky-numbers': {
    key: 'lucky-numbers',
    number: '12',
    // ⚠ Both lines print on her card receipt, so they are plain and true. Never "buy", and
    // nothing about her name and date, and ⛔ no win.
    stripeName: 'Lucky Numbers — a reading by Evelyn Cross',
    stripeDescription: 'Your lucky numbers and days, written for you and sent within 24 hours.',
    stripeProduct: 'be_lucky_numbers',
    pricing: { model: 'fixed', priceCents: LUCKY_NUMBERS_PRICE_CENTS },
    bump: {
      productKey: LUCKY_NUMBERS_BUMP_PRODUCT_KEY,
      cents: LUCKY_NUMBERS_BUMP_CENTS,
      // 12-C3's Stripe line item. Prints on her card receipt — plain.
      stripeName: 'The Full Year',
    },
    // Page treatment only. Both keys point at the one booking page so a Stripe cancel always
    // returns somewhere real — the same pattern as 11.
    bookingPath: {
      page: '/numerology/lucky-numbers',
      chat: '/numerology/lucky-numbers',
    },
    // The standalone ESL (arm A) the follow-up emails point at. Its CTA forwards ?fn=/?c=/utm_*
    // to the booking page above, so checkout + attribution are unchanged. Same pattern as 11.
    salesPagePath: '/numerology/lucky-numbers/letter',
    successPath: '/numerology/lucky-numbers/success',
    // The shared backend upsell engine, as 11. U1 sells its OWN product: Evelyn's Wish Ritual
    // + charged citrine bracelet ($47, downsell $30 — operator 2026-11-02; 12-U1a).
    upsellEntryPath: '/offers/upsell/welcome1',
    upsell1Product: 'be_citrine_wish_ritual',
    // A digital reading: email only, no mailing address.
    collectsShipping: false,
    // Her birth details and first name live on be_order_intake only, as 11's.
    piiOutOfStripe: true,
    // 🔴 FALSE. Flip only when the reading exists, the fulfilment flow and delivery exist, the
    //    AWeber Campaigns on the be-12 tags exist, U1's product is settled, and a Stripe
    //    TEST-mode order has been walked end to end — delivery email included.
    readyForMoney: false,
  },

  // ⭐ 14 — The Twelve Words. A READING by Evelyn Cross, sold by email to past buyers: what was
  // said about her when she wasn't in the room, why it was said, and the twelve words that replace
  // it. ⛔ Never who said it (Joel, 2026-12-26). Page treatment only, 11's shape. (13 is reserved
  // for another idea.) Docs: improve-v1/v1-one-time-BEs/docs/14/0-WORKFLOW-14.md.
  'twelve-words': {
    key: 'twelve-words',
    number: '14',
    // ⚠ Both lines print on her card receipt, so they are plain and true. Never "buy", and
    // nothing about her name and date.
    stripeName: 'The Twelve Words — tarot reading by Evelyn Cross',
    stripeDescription: 'A twelve-card reading, written for you and sent in about 24 hours.',
    stripeProduct: 'be_twelve_words',
    pricing: { model: 'fixed', priceCents: TWELVE_WORDS_PRICE_CENTS },
    bump: {
      productKey: TWELVE_WORDS_BUMP_PRODUCT_KEY,
      cents: TWELVE_WORDS_BUMP_CENTS,
      // 14-C3's Stripe line item. Prints on her card receipt — plain.
      stripeName: 'The Answer',
    },
    // Page treatment only. Both keys point at the one booking page so a Stripe cancel always
    // returns somewhere real — the same pattern as 11.
    bookingPath: {
      page: '/tarot/twelve-words',
      chat: '/tarot/twelve-words',
    },
    successPath: '/tarot/twelve-words/success',
    // The shared backend upsell engine, selling 14's OWN two products (Joel, 2026-12-26):
    // U1 the New Words Ritual + clear crackle quartz bracelet, U2 the citrine bracelet.
    upsellEntryPath: '/offers/upsell/welcome1',
    upsell1Product: 'be_quartz_words_ritual',
    upsell2Product: 'be_citrine_asking',
    // A digital reading: email only, no mailing address.
    collectsShipping: false,
    // Her birth details and first name live on be_order_intake only, as 11's.
    piiOutOfStripe: true,
    // 🔴 FALSE. Flip only when the reading exists, the fulfilment flow and delivery exist, the
    //    AWeber Campaigns on the be-14 tags exist, and a Stripe TEST-mode order has been walked
    //    end to end — delivery email included.
    readyForMoney: false,
  },
};

/** ⛔ Every backend Stripe product starts with this, and nothing else in the repo does. */
export const BACKEND_STRIPE_PRODUCT_PREFIX = 'be_';

export function isBackendOfferKey(value: unknown): value is BackendOfferKey {
  return typeof value === 'string' && value in BACKEND_OFFER_CATALOG;
}

export function isBookingTreatment(value: unknown): value is BookingTreatment {
  return value === 'page' || value === 'chat';
}

/** The webhook's way back from `metadata.product` to the offer that was sold. */
export function backendOfferForStripeProduct(
  product: string | null | undefined,
): BackendOffer | null {
  if (!product) return null;
  return (
    Object.values(BACKEND_OFFER_CATALOG).find((o) => o.stripeProduct === product) ?? null
  );
}

/**
 * The Stripe Dashboard "Description" label for a backend order.
 *
 * ⚠ Operator-only — this feeds `payment_intent_data.description`, NOT the line
 * items, so it never shows on the buyer's receipt. Prefixed `BE <nn>` so a
 * backend sale is unmistakable at a glance among the six V1 funnels' orders.
 * (Decision: identify BE in the dashboard, keep the buyer's receipt clean.)
 */
export function backendOrderDescriptor(
  key: BackendOfferKey,
  bumpPurchased: boolean,
): string {
  const offer = BACKEND_OFFER_CATALOG[key];
  const base = `BE ${offer.number} · ${offer.stripeName}`;
  if (!bumpPurchased || !offer.bump) return base;
  return `${base} + ${offer.bump.stripeName.replace(/^\+\s*/, '')}`;
}

/**
 * The originating offer for a set of Stripe metadata: the explicit `offer` key if
 * it is a known offer, else the offer that owns the `product`. Null when neither
 * resolves — callers decide the fallback rather than guessing here.
 */
export function resolveOfferKey(
  meta: { offer?: string | null; product?: string | null } | null | undefined,
): BackendOfferKey | null {
  const offer = meta?.offer;
  if (isBackendOfferKey(offer)) return offer;
  return backendOfferForStripeProduct(meta?.product ?? null)?.key ?? null;
}

/** The Stripe-dashboard description for an UPSELL charge: `BE 03 · Protection Ritual`. */
export function backendUpsellDescriptor(
  key: BackendOfferKey,
  upsellName: string,
  isDownsell: boolean,
): string {
  const offer = BACKEND_OFFER_CATALOG[key];
  return `BE ${offer.number} · ${upsellName}${isDownsell ? ' (downsell)' : ''}`;
}

/**
 * Resolve the offer + build the upsell charge description in one call. Defaults to
 * twin-flame when the session metadata does not resolve, preserving the old
 * behaviour rather than failing a charge she is entitled to.
 */
export function upsellChargeFields(
  meta: { offer?: string | null; product?: string | null } | null | undefined,
  upsellName: string,
  isDownsell: boolean,
): { offer: BackendOfferKey; description: string } {
  const offer = resolveOfferKey(meta) ?? 'twin-flame';
  return { offer, description: backendUpsellDescriptor(offer, upsellName, isDownsell) };
}

// ─── What she is actually charged ──────────────────────────────────────────────

export interface BackendChargeRequest {
  offer: BackendOfferKey;
  /** Took the order bump. ⚠ Ships unchecked — opt-in only (negative-option rules). */
  bump?: boolean;
  /** Pay-what-you-want offers only. Ignored entirely on a fixed-price offer. */
  amountCents?: number | null;
  /**
   * Tiered offers only — the RUNG she picked, by name.
   *
   * ⛔ A tier KEY from the browser is fine; a tier PRICE is not. The cents are looked
   * up from the catalog, so the worst a tampered request can do is buy a different
   * rung at that rung's real price.
   */
  tier?: unknown;
  /**
   * Price-tested offers only (04) — the price of the split-test ARM the SERVER resolved for
   * her (resolveBe04Price). ⛔ Supplied by the checkout route, never by the browser, and
   * charged only when it is in the catalog's `testCents`; anything else charges `priceCents`.
   */
  armCents?: number;
}

export interface BackendChargeLine {
  name: string;
  description?: string;
  amountCents: number;
}

export type BackendChargeResult =
  | {
      ok: true;
      offer: BackendOffer;
      /**
       * Tiered offers only — the rung that was actually priced.
       * ⭐ Returned so the checkout writes `be_orders.tier` from what the SERVER decided,
       * never from what the browser said. Undefined on fixed and pay-what-you-want.
       */
      tier?: BackendTier;
      /** What the reading itself costs — the fixed price, or what she chose to give. */
      readingCents: number;
      /** 0 when she did not take the bump. */
      bumpCents: number;
      totalCents: number;
      bumpPurchased: boolean;
      lines: BackendChargeLine[];
    }
  | {
      ok: false;
      code:
        | 'unknown_offer'
        | 'not_ready'
        | 'amount_missing'
        | 'amount_below_floor'
        | 'amount_too_large'
        | 'tier_missing'
        | 'tier_unknown'
        /** She asked for a bump on an offer that has none. */
        | 'bump_unavailable';
      message: string;
    };

/**
 * Decide what Stripe is told: the offer must exist, must be open for money, and its
 * price must resolve. THE one entry point for the checkout endpoint.
 *
 * ⛔ A fixed-price offer NEVER reads `amountCents`. That is the whole defence against
 * a browser posting its own price.
 */
export function resolveBackendCharge(req: BackendChargeRequest): BackendChargeResult {
  const offer = BACKEND_OFFER_CATALOG[req.offer];
  if (!offer) {
    return { ok: false, code: 'unknown_offer', message: 'That offer does not exist.' };
  }

  // ⛔ Never take money for an offer whose after-the-money screens do not exist.
  if (!offer.readyForMoney) {
    return {
      ok: false,
      code: 'not_ready',
      message: 'This booking is not open yet. Please try again shortly.',
    };
  }

  return priceBackendOffer(offer, req);
}

/**
 * The money rules alone, for one offer.
 *
 * Split out from the readiness gate above so an offer's arithmetic stays provable
 * before it opens — 03's pay-what-you-want floor is testable today, months before its
 * intake screen lets it take a penny.
 *
 * Pure: no server, no database, no Stripe.
 */
export function priceBackendOffer(
  offer: BackendOffer,
  req: Omit<BackendChargeRequest, 'offer'>,
): BackendChargeResult {
  let readingCents: number;
  let tier: BackendTier | undefined;

  if (offer.pricing.model === 'fixed') {
    // ⛔ A split-test arm price (04) only when the catalog lists it — `armCents` comes from the
    //    server's own resolution of her arm. Every offer without `testCents` ignores it.
    readingCents = testArmCents(offer.pricing, req.armCents) ?? offer.pricing.priceCents;
  } else if (offer.pricing.model === 'tiered') {
    // ⛔ THE ONE SECURITY RULE, on the model most likely to lose it. The request may
    //    name a rung; the price comes from the catalog. `req.tier` is typed `unknown`
    //    on purpose so it cannot be used without being validated first.
    if (req.tier === null || req.tier === undefined || req.tier === '') {
      return {
        ok: false,
        code: 'tier_missing',
        message: 'Please choose how many questions you would like answered.',
      };
    }
    if (!isBackendTier(req.tier)) {
      return {
        ok: false,
        code: 'tier_unknown',
        message: 'Please choose how many questions you would like answered.',
      };
    }
    tier = req.tier;
    readingCents = offer.pricing.tiers[tier].priceCents;
  } else {
    const given = req.amountCents;
    if (given === null || given === undefined || !Number.isFinite(given)) {
      return {
        ok: false,
        code: 'amount_missing',
        message: 'Please enter the amount you would like to give.',
      };
    }
    // Cents are whole. A fractional cent is a client bug, and rounding it silently
    // would charge a number she was never shown.
    if (!Number.isInteger(given)) {
      return {
        ok: false,
        code: 'amount_missing',
        message: 'Please enter the amount you would like to give.',
      };
    }
    if (given < offer.pricing.minCents) {
      // ⛔ The floor is enforced, never printed. The message says what to do, not
      // what the number is — the screens are written on the same rule.
      return {
        ok: false,
        code: 'amount_below_floor',
        message: 'Please enter a slightly larger amount to continue.',
      };
    }
    if (given > offer.pricing.maxCents) {
      return {
        ok: false,
        code: 'amount_too_large',
        message: 'That amount looks larger than you meant. Please check it.',
      };
    }
    readingCents = given;
  }

  // ⛔ An offer with no bump REFUSES `bump: true`. Charging would take money for nothing;
  //    silently ignoring it would hide a booking page that shows a box it should not.
  if (req.bump === true && !offer.bump) {
    return {
      ok: false,
      code: 'bump_unavailable',
      message: 'That add-on is not available for this order. Please refresh the page and try again.',
    };
  }

  const bump = req.bump === true ? offer.bump : undefined;
  const bumpPurchased = Boolean(bump);
  const bumpCents = bump ? bump.cents : 0;

  const lines: BackendChargeLine[] = [
    {
      // ⭐ On a tiered offer the rung IS the product she chose, so it goes on the
      //    receipt. "Marcus Daily Tarot" alone would make $35 and $87 look identical.
      name: tier
        ? `${offer.stripeName} — ${(offer.pricing as { tiers: Record<BackendTier, BackendTierListing> }).tiers[tier].label}`
        : offer.stripeName,
      description: offer.stripeDescription,
      amountCents: readingCents,
    },
  ];
  if (bump) {
    lines.push({ name: bump.stripeName, amountCents: bumpCents });
  }

  return {
    ok: true,
    offer,
    ...(tier ? { tier } : {}),
    readingCents,
    bumpCents,
    totalCents: readingCents + bumpCents,
    bumpPurchased,
    lines,
  };
}
