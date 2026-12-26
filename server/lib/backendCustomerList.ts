// The backend deck's ONE customer list, and the tags that drive it.
//
// Decided 2026-08-09 (operator): one AWeber list for every backend offer, with a
// tag per offer — not a list per offer. Rationale: a woman who buys 02 and then
// 03 is one customer, in one place, counted once against the AWeber bill. The
// per-offer behaviour comes from tags instead of from list membership.
//
// ⛔ THESE STRINGS ARE AN API. Three things exact-match them and none of them
// live in this repo:
//   1. the AWeber Campaign that sends each offer's thank-you (trigger: "tag
//      applied", the offer tag below);
//   2. the AWeber Campaign that sends each offer's delivery email (trigger: the
//      delivered tag);
//   3. n8n's fulfilment filter, which already exact-matches product keys the
//      same way (see the order bump's `unburdening`).
// Renaming a tag here silently stops an automation in a system with no test
// suite. Add tags; do not rename them.
//
// ⚠ The list itself is created BY HAND in AWeber's web UI, like every other list
// on this account. Our tooling reads lists and writes subscribers; it has never
// created one. Its id then lands in AWEBER_BE_CUSTOMER_LIST_ID.

// 🔴 RE-EXPORTED, NOT REDECLARED. This file used to carry its own copy of the union —
// `'twin-flame' | 'judgement-day'` — which is two definitions of one fact, and they had
// already drifted apart by the time 07 was added: shared/ knew about a third offer and
// this file did not, so `beOrders.ts` failed to typecheck on a key that was perfectly
// valid. One definition, imported.
export type { BackendOfferKey } from '@shared/backendOffers';
import type { BackendOffer, BackendOfferKey } from '@shared/backendOffers';
import type { LocaleCode } from '@shared/locales';

export interface BackendOfferListing {
  /** The deck's number for the offer, as every doc cites it. */
  // ⛔ Derived, not restated — the same drift that made BackendOfferKey wrong here.
  number: BackendOffer['number'];
  /** Human name, for logs. */
  name: string;
  /** Applied to every buyer of this offer. Fires her thank-you email. */
  tag: string;
  /** Also applied when she took the order bump. UNDEFINED ⇒ the offer has no bump. */
  bumpTag?: string;
  /**
   * Applied when her READING is out. Fires the delivery email. UNDEFINED ⇒ nothing to
   * read (09 is an object, not a reading), and markBackendReadingDelivered refuses.
   */
  deliveredTag?: string;
  /**
   * PHYSICAL offers: applied when the parcel is marked shipped (POST
   * /api/admin/shipments/:id/shipped). Fires the tracking email, which merges the
   * `tracking_url` custom field. A SEPARATE field from `deliveredTag` on purpose: a
   * reading's delivery and a parcel's dispatch are different Campaigns with different
   * merge fields. UNDEFINED ⇒ markBackendOrderShipped refuses (no Campaign to fire).
   */
  shippedTag?: string;
  /**
   * The AWeber list a reading buyer lands on, and where the delivery email fires.
   * ⚠ Created BY HAND in the AWeber UI; this is the id it was given.
   * Unset → falls back to AWEBER_BE_CUSTOMER_LIST_ID (the pre-per-product model).
   */
  initialListId?: string;
  /**
   * The separate AWeber list an ORDER-BUMP buyer also lands on. When set, a bump
   * buyer gets a second write here; when unset, the bump tag is folded into the
   * single initial write (the old one-list behaviour).
   */
  bumpListId?: string;
  /**
   * The name of the ONE AWeber custom field these lists carry for the order id
   * (08 Marcus: `order_id`, holding the Stripe checkout session id). When set, the
   * deck's default fields (`stripe_order_id`, `offer`, `entry_url`) are NOT sent —
   * these lists do not have them, and AWeber drops the whole subscriber on an
   * unknown field — and this one field is written on EVERY list (reading, bump AND
   * the audio upsell) so all of a customer's writes share one id. Unset → the
   * default per-offer fields on the initial list only (02/03/06).
   */
  orderIdField?: string;
  /**
   * When true, the order-bump tag (`bumpTag`) is ALSO applied to the reading (initial)
   * list write for a bump buyer — 08 Marcus. It lets the reading list's delivery campaign
   * detect a 12-hour customer (an if-condition on the tag) and STOP its own 24-hour
   * delivery, so only the faster order-bump-list delivery sends. Off for offers whose bump
   * is a product, not a delivery-speed upgrade.
   */
  bumpTagOnInitial?: boolean;
  /**
   * 14: a second or third order gets its own purchase and delivered tags (`<tag>-2`, `<tag>-3`)
   * on the reading list, because a Campaign started by a tag she already has may not run again.
   * ⚠ Each one needs its own AWeber Campaign. n8n adds the delivered ones (docs/14/n8n).
   */
  repeatOrderTags?: boolean;
}

/** One AWeber write a purchase produces: which list, which tags, and its role. */
export interface BackendListWrite {
  listId: string;
  tags: string[];
  role: 'initial' | 'bump';
}

/** Applied to every backend buyer, whatever she bought. */
export const BE_CUSTOMER_TAG = 'be-customer';

export const BACKEND_OFFERS: Record<BackendOfferKey, BackendOfferListing> = {
  'twin-flame': {
    number: '02',
    name: 'Twin Flame Tarot',
    tag: 'be-02-twin-flame',
    bumpTag: 'be-02-bump',
    deliveredTag: 'be-02-delivered',
    // Per-product lists (operator, 2026-08-26): reading buyers to _be_customers,
    // order-bump buyers also to _be_ob. Upsell lists exist too (6972555/6972556)
    // but are NOT wired here — the upsells reuse V1 products; routing them is a
    // separate decision. See docs/BE-offer-02-aweber-lists-spec.md.
    initialListId: '6972552',
    bumpListId: '6972554',
  },
  'judgement-day': {
    number: '03',
    name: 'Judgement Day',
    tag: 'be-03-judgement-day',
    bumpTag: 'be-03-bump',
    deliveredTag: 'be-03-delivered',
    // Operator (2026-09-02): 03 REUSES 02's AWeber lists — initial 6972552, bump
    // 6972554 — and is distinguished only by TAG (be-03-*). The 03 Campaigns are set
    // up on those lists, filtered on the be-03 tag, manually. Shared lists, per-offer tags.
    initialListId: '6972552',
    bumpListId: '6972554',
  },
  // ⭐ 04 — The Turn (tea-leaf reading). REUSES 02's lists — initial 6972552, bump 6972554 —
  // told apart only by the be-04 tags, exactly as 03 does. Campaign triggers: the purchase
  // tag (thank-you) and the delivered tag (delivery email, `reading_url` merged), which the
  // in-app delivery job applies (server/lib/be04Delivery.ts).
  // ⛔ A Campaign on 6972554 must trigger on `be-04-bump`, never on `be-04-tea-reading`: the
  //    purchase tag rides the bump-list write too, so it would send the thank-you twice.
  // ⭐ 04's bump (the Double Turning, operator 2026-10-11) is INTANGIBLE — nothing to deliver,
  //    so there is no bump Campaign. `be-04-bump` + the bump list stay as a segment only.
  'tea-reading': {
    number: '04',
    name: 'The Turn',
    tag: 'be-04-tea-reading',
    bumpTag: 'be-04-bump',
    deliveredTag: 'be-04-delivered',
    initialListId: '6972552',
    bumpListId: '6972554',
  },
  'pixiu-bracelet': {
    number: '06',
    name: 'Wishing Bracelet',
    tag: 'be-06-pixiu-bracelet',
    bumpTag: 'be-06-bump',
    deliveredTag: 'be-06-delivered',
    // Operator model (HANDOVER §4.4 Phase C): 06 REUSES the shared BE lists —
    // initial 6972552, bump 6972554 — distinguished only by TAG (be-06-*), exactly
    // as 03 does. The 06 Campaigns get set up on those lists, filtered on the be-06
    // tag, by hand. ⚠ 06's delivered email (06-T4) is a real SHIPMENT-tracking email,
    // fired on the be-06-delivered tag when the physical unit is posted, not on a
    // reading being ready.
    initialListId: '6972552',
    bumpListId: '6972554',
  },
  // ⭐ 07 — the deck's first RECURRING offer. Tags only for now: no per-product AWeber
  // list has been created for it, and ⚠ an unset `initialListId` folds the write into
  // the shared customer list, which is the right default until one exists.
  'marcus-daily': {
    number: '07',
    name: 'Marcus Daily Tarot',
    tag: 'be-07-marcus-daily',
    bumpTag: 'be-07-bump',
    deliveredTag: 'be-07-delivered',
  },
  // ⭐ 08 — Marcus Stone's one-time personal reading. NOT 07: its own tags, so the 07
  // Campaigns (filtered on be-07-*) never fire for an 08 buyer.
  //
  // Lists: 08 has its OWN per-product AWeber lists (unlike 03/06, which reuse the shared
  // BE lists) — the reading list 6975749 and the order-bump list 6975750. Each carries a
  // single custom field, `order_id`, holding the Stripe checkout session id (see
  // `orderIdField`); it does NOT have the deck's stripe_order_id/offer fields. The audio
  // upsell has its own list too (be_08_marcus_audio → 6975753, in BACKEND_UPSELLS).
  'marcus-reading': {
    number: '08',
    name: 'Marcus Personal Reading',
    tag: 'be-08',
    bumpTag: 'be-08-speed',
    deliveredTag: 'be-08-delivered',
    initialListId: '6975749',
    bumpListId: '6975750',
    orderIdField: 'order_id',
    bumpTagOnInitial: true,
  },
  // ⭐ 09 — the Heart Cleanser Love Charm. A physical object with NO reading, so no delivered
  // tag. Campaign triggers: the purchase tag (thank-you), the SHIPPED tag (tracking email,
  // `tracking_url` merged) and — since 09-C3 (Joel, 2026-09-15) — the BUMP tag for Reiki
  // charging before packing. Lists: the same initial (6972552) and bump (6972554) lists as 06,
  // told apart only by the be-09 tags.
  // ⛔ A Campaign on 6972554 must trigger on `be-09-bump`, never on `be-09-heart-cleanser`:
  //    the purchase tag rides the bump-list write too, so it would send the thank-you twice.
  'heart-cleanser': {
    number: '09',
    name: 'Heart Cleanser Love Charm',
    tag: 'be-09-heart-cleanser',
    bumpTag: 'be-09-bump',
    shippedTag: 'be-09-shipped',
    initialListId: '6972552',
    bumpListId: '6972554',
  },
  'soulmate-initials': {
    number: '10',
    name: 'Soulmate Initials Reading',
    tag: 'evelyn-soulmate',
    bumpTag: 'evelyn-soulmate-bump',
    deliveredTag: 'evelyn-soulmate-delivered',
    // Standalone Evelyn front-end funnel: its OWN paid list (theseerwithin_soulmate_initials_paid,
    // 6980769) + Evelyn-branded tags, separate from the shared customer list the other offers use.
    // No bumpListId: the "charge my stone" bump has no separate deliverable, so its tag folds
    // onto the reading-list write (same subscriber, evelyn-soulmate-bump added) rather than a
    // second list. Campaign triggers (operator): evelyn-soulmate (thank-you), evelyn-soulmate-delivered
    // (reading ready, merges soulmate_reading_url).
    initialListId: '6980769',
  },
  // ⭐ 11 — The Unsent Letter. REUSES 02's lists — initial 6972552, bump 6972554 — told apart
  // only by the be-11 tags, exactly as 03/04 do. Campaign triggers: the purchase tag (T3) and
  // the delivered tag (T4). ⭐ The bump is the last page of her PDF, so it has no Campaign of
  // its own: `be-11-bump` + the bump list are a segment only.
  // ⛔ A Campaign on 6972554 must never trigger on `be-11-unsent-letter`: the purchase tag rides
  //    the bump-list write too, so it would send the thank-you twice.
  'unsent-letter': {
    number: '11',
    name: 'The Unsent Letter',
    tag: 'be-11-unsent-letter',
    bumpTag: 'be-11-bump',
    deliveredTag: 'be-11-delivered',
    initialListId: '6972552',
    bumpListId: '6972554',
  },
  // ⭐ 12 — Lucky Numbers. REUSES 02's lists — initial 6972552, bump 6972554 — told apart only
  // by the be-12 tags, exactly as 03/04/11 do. Campaign triggers (none built yet, code only): the
  // purchase tag (T3) and the delivered tag (T4). ⭐ The bump (The Full Year) is the last page of
  // her PDF, so `be-12-bump` + the bump list are a segment only.
  // ⛔ A Campaign on 6972554 must never trigger on `be-12-lucky-numbers`: the purchase tag rides
  //    the bump-list write too, so it would send the thank-you twice.
  'lucky-numbers': {
    number: '12',
    name: 'Lucky Numbers',
    tag: 'be-12-lucky-numbers',
    bumpTag: 'be-12-bump',
    deliveredTag: 'be-12-delivered',
    initialListId: '6972552',
    bumpListId: '6972554',
  },
  // ⭐ 14 — The Twelve Words. REUSES 02's lists — initial 6972552, bump 6972554 — told apart only
  // by the be-14 tags, exactly as 03/04/11/12 do. Campaign triggers (none built yet, code only):
  // the purchase tag (T3) and the delivered tag (T4). ⭐ The bump (The Answer) is the last page of
  // her PDF, so `be-14-bump` + the bump list are a segment only.
  // ⛔ A Campaign on 6972554 must never trigger on `be-14-twelve-words`: the purchase tag rides
  //    the bump-list write too, so it would send the thank-you twice.
  'twelve-words': {
    number: '14',
    name: 'The Twelve Words',
    tag: 'be-14-twelve-words',
    bumpTag: 'be-14-bump',
    deliveredTag: 'be-14-delivered',
    initialListId: '6972552',
    bumpListId: '6972554',
    repeatOrderTags: true,
  },
};

/** The purchase or delivered tag for her nth order of an offer: `be-14-delivered`, then `be-14-delivered-2`. */
export function repeatOrderTag(tag: string, orderNth = 1): string {
  return orderNth > 1 ? `${tag}-${orderNth}` : tag;
}

/** Tags to apply at the moment she pays. */
export function purchaseTags(offer: BackendOfferKey, bumpPurchased = false): string[] {
  const listing = BACKEND_OFFERS[offer];
  const tags = [BE_CUSTOMER_TAG, listing.tag];
  // An offer with no bump tag has no bump to tag, whatever the flag says.
  if (bumpPurchased && listing.bumpTag) tags.push(listing.bumpTag);
  return tags;
}

/**
 * The AWeber write(s) a purchase produces.
 *
 * An offer with its own `bumpListId` puts a bump buyer on TWO lists — the reading
 * list and the order-bump list — each with its own tags. An offer without one
 * keeps the original single write, with the bump tag folded in, so nothing about
 * an un-split offer changes.
 */
export function purchaseListWrites(
  offer: BackendOfferKey,
  bumpPurchased = false,
  // The order's resolved locale. Undefined/'en' → English list ids, byte-identical to
  // today. A localized Twin Flame order routes the reading + bump writes to that
  // language's lists (ONLY the list id changes; tags/fields are untouched).
  locale?: LocaleCode,
  // Her nth order of this offer. Only an offer with `repeatOrderTags` (14) looks at it.
  orderNth = 1,
): BackendListWrite[] {
  const listing = BACKEND_OFFERS[offer];
  const englishReadingListId =
    listing.initialListId || process.env.AWEBER_BE_CUSTOMER_LIST_ID || '';
  const readingListId = localizedBackendListId(offer, 'customer', locale, englishReadingListId);
  const writes: BackendListWrite[] = [
    {
      listId: readingListId,
      tags: [BE_CUSTOMER_TAG, listing.repeatOrderTags ? repeatOrderTag(listing.tag, orderNth) : listing.tag],
      role: 'initial',
    },
  ];
  if (bumpPurchased && listing.bumpTag) {
    if (listing.bumpListId) {
      writes.push({
        listId: localizedBackendListId(offer, 'bump', locale, listing.bumpListId),
        tags: [BE_CUSTOMER_TAG, listing.tag, listing.bumpTag],
        role: 'bump',
      });
      // 08 Marcus: also stamp the bump tag on the reading-list entry so its delivery
      // campaign can detect a 12-hour customer and suppress its own 24-hour send.
      if (listing.bumpTagOnInitial) writes[0].tags.push(listing.bumpTag);
    } else {
      writes[0].tags.push(listing.bumpTag);
    }
  }
  return writes;
}

/** The list a reading buyer lands on — and where her delivery email fires. */
export function initialListId(offer: BackendOfferKey): string {
  return BACKEND_OFFERS[offer].initialListId || process.env.AWEBER_BE_CUSTOMER_LIST_ID || '';
}

// ── Backend upsells: their OWN products, their OWN lists ──────────────────────
// The BE upsells (Protection Ritual, Bracelet) are NEW products, deliberately NOT
// V1's `protection_ritual` / `manifestation_bracelet`. So V1's webhook branches
// never match them and the live V1 upsell flow is untouched; they route to their
// own lists and fire no Facebook tracking. The physical items ship MANUALLY from
// the saved shipping address, so a new product key costs no fulfilment change.
export interface BackendUpsellListing {
  /** The `be_` Stripe product key. ⛔ Never one of V1's keys. */
  productKey: string;
  name: string;
  listId: string;
  tag: string;
  /** The product half of the tag (`upsell1-protection`), joined to the offer's
   *  number to make a per-offer tag: `be-03-upsell1-protection`. */
  tagSuffix: string;
  /** Full price in cents. Same as V1's ($47 / $47). */
  priceCents: number;
  /** The downsell price in cents, where the offer has one (Bracelet: $30). */
  downsellCents?: number;
}

export const BACKEND_UPSELLS: Record<string, BackendUpsellListing> = {
  be_protection_ritual: {
    productKey: 'be_protection_ritual',
    name: 'Protection Ritual',
    listId: '6972555',
    tag: 'be-02-upsell1-protection',
    tagSuffix: 'upsell1-protection',
    priceCents: 4700,
  },
  be_bracelet: {
    productKey: 'be_bracelet',
    name: 'Manifestation Bracelet',
    listId: '6972556',
    tag: 'be-02-upsell2-bracelet',
    tagSuffix: 'upsell2-bracelet',
    priceCents: 4700,
    downsellCents: 3000,
  },
  // ⭐ 12 — Evelyn's Wish Ritual + charged citrine bracelet (12-U1a). 12's U1 in place of the
  // Protection Ritual, named by the catalog's `upsell1Product`. $47, downsell $30 (operator,
  // 2026-11-02). Physical: the citrine bracelet is in stock and ships manually from the saved
  // address with the lava stone's instruction card, exactly as be_protection_ritual does.
  // ⚠ listId reuses the Protection Ritual list (6972555) as a PLACEHOLDER: no AWeber list was
  // made for it. The per-offer tag `be-12-upsell1-wish-ritual` tells the two apart. Settle the
  // list (and its confirmation email) before 12 takes money.
  be_citrine_wish_ritual: {
    productKey: 'be_citrine_wish_ritual',
    name: "Evelyn's Wish Ritual + Citrine Bracelet",
    listId: '6972555',
    tag: 'be-12-upsell1-wish-ritual',
    tagSuffix: 'upsell1-wish-ritual',
    priceCents: 4700,
    downsellCents: 3000,
  },
  // ⭐ 14 — The Twelve Words' own two bracelets (Joel, 2026-12-26), named by the catalog's
  // `upsell1Product` / `upsell2Product`. $47, downsell $30 each. Physical, shipped manually from
  // the address on the Stripe payment. The product key, name and Stripe description tell the
  // shipper which bracelet to send.
  // ⛔ U2 is the same citrine bracelet 12 ships, but never `be_citrine_wish_ritual`: that name and
  // tag would send a 14 buyer 12's Wish Ritual wording.
  // ⚠ Both listIds are PLACEHOLDERS (the Protection Ritual and Bracelet lists), as 12's is: no
  // AWeber lists were made. The be-14 tags tell them apart. Settle the lists and their
  // confirmation emails before 14 takes money.
  be_quartz_words_ritual: {
    productKey: 'be_quartz_words_ritual',
    name: 'New Words Ritual + Clear Crackle Quartz Bracelet',
    listId: '6972555',
    tag: 'be-14-upsell1-quartz',
    tagSuffix: 'upsell1-quartz',
    priceCents: 4700,
    downsellCents: 3000,
  },
  be_citrine_asking: {
    productKey: 'be_citrine_asking',
    name: 'Citrine Bracelet, Set by Evelyn',
    listId: '6972556',
    tag: 'be-14-upsell2-citrine',
    tagSuffix: 'upsell2-citrine',
    priceCents: 4700,
    downsellCents: 3000,
  },
  // ⭐ 08 — the audio recording of Marcus's personal reading. A DIGITAL product
  // (no shipping), unlike the two physical be_ upsells above. Its own `be_`
  // product key so it is invisible to every V1 webhook branch, and — as with the
  // reading itself — n8n fulfils it by exact-matching this key on the Stripe event.
  // Its OWN AWeber list, 6975753 (theseerwithin_be_marcus_audio), carrying the single
  // `order_id` custom field — the Stripe booking session id, the SAME value written to
  // the reading + bump lists, so a customer's three writes share one id (the offer's
  // `orderIdField` drives this). Price $17 (Joel 2026-09-13) — the T8 catalog price.
  be_08_marcus_audio: {
    productKey: 'be_08_marcus_audio',
    name: 'Marcus Audio Reading',
    listId: '6975753',
    tag: 'be-08-upsell1-audio',
    tagSuffix: 'upsell1-audio',
    priceCents: 1700,
  },
};

/** The BE upsell for a Stripe product key, or null when it is not a BE upsell. */
export function backendUpsellFor(
  productKey: string | null | undefined,
): BackendUpsellListing | null {
  if (!productKey) return null;
  return BACKEND_UPSELLS[productKey] ?? null;
}

/** Tags for a BE upsell buyer: the shared tag, her ORIGINATING offer's tag, and the
 *  per-offer product tag (`be-03-upsell1-protection`). */
export function upsellPurchaseTags(offer: BackendOfferKey, productKey: string): string[] {
  const listing = BACKEND_UPSELLS[productKey];
  if (!listing) return [];
  const offerListing = BACKEND_OFFERS[offer];
  return [BE_CUSTOMER_TAG, offerListing.tag, `be-${offerListing.number}-${listing.tagSuffix}`];
}

/** Tag to apply when her reading has been produced and can be linked. Undefined for an
 *  offer with no reading (09). */
export function deliveredTag(offer: BackendOfferKey): string | undefined {
  return BACKEND_OFFERS[offer].deliveredTag;
}

/** Tag to apply when a physical order's parcel is marked shipped. Undefined when the
 *  offer has no shipped Campaign configured (every offer except 09 today). */
export function shippedTag(offer: BackendOfferKey): string | undefined {
  return BACKEND_OFFERS[offer].shippedTag;
}

// ── Localized AWeber lists: Twin Flame only ───────────────────────────────────
// A localized Twin Flame buyer lands on the language's OWN AWeber lists, not the
// English ones, so her thank-you / delivery / upsell Campaigns send in her language.
// ⛔ ONLY the LIST ID changes by locale — every tag, the order_id field and all other
// behaviour stay exactly as English. Confirmed by Pauline 2026-12-18.
//
// 🔴 Twin Flame is the ONLY offer with localized lists. Every other backend offer has
//    no translation, so its buyers stay on the English lists regardless of locale, and
//    an English (absent / "en") locale ALWAYS returns today's exact English ids — the
//    English path is byte-identical.
//
// ⚠ These lists are created BY HAND in AWeber's web UI, like every other list on this
//    account; these are the ids they were given. Add locales here as they launch.

/** The AWeber-write role a localized list id is keyed by. */
export type LocalizedListRole = 'customer' | 'bump' | 'upsell1' | 'upsell2';

/** The localized Twin Flame lists, keyed by locale then by role. English is NOT here:
 *  the English ids live on BACKEND_OFFERS / BACKEND_UPSELLS and are the fallback. */
const LOCALIZED_TWIN_FLAME_LISTS: Partial<
  Record<LocaleCode, Record<LocalizedListRole, string>>
> = {
  'fr-FR': { customer: '6991240', bump: '6991242', upsell1: '6991243', upsell2: '6991244' },
  'es-US': { customer: '6991245', bump: '6991246', upsell1: '6991248', upsell2: '6991249' },
};

/** The English list id for a Twin Flame role — today's exact ids, from the shared config. */
function englishTwinFlameListId(role: LocalizedListRole): string {
  switch (role) {
    case 'customer':
      return BACKEND_OFFERS['twin-flame'].initialListId!;
    case 'bump':
      return BACKEND_OFFERS['twin-flame'].bumpListId!;
    case 'upsell1':
      return BACKEND_UPSELLS.be_protection_ritual.listId;
    case 'upsell2':
      return BACKEND_UPSELLS.be_bracelet.listId;
  }
}

/**
 * The AWeber list id for a Twin Flame write in a given locale.
 *
 * Returns the locale's own list when offer==='twin-flame' AND the locale has localized
 * lists (fr-FR / es-US); otherwise the English id — which covers English (en / absent),
 * every non-twin-flame offer, and any unknown locale. English is byte-identical to today.
 *
 * Returns `undefined` only when the offer is twin-flame but `englishId` is undefined
 * (i.e. Twin Flame has no English id for that role — it always does, but this keeps the
 * fallback honest for a caller that passes no English id to override).
 */
export function localizedBackendListId(
  offer: BackendOfferKey,
  role: LocalizedListRole,
  locale: LocaleCode | undefined,
  englishId?: string,
): string {
  const fallback = englishId ?? englishTwinFlameListId(role);
  if (offer !== 'twin-flame' || !locale || locale === 'en') return fallback;
  return LOCALIZED_TWIN_FLAME_LISTS[locale]?.[role] ?? fallback;
}

/** The product→upsell-role map (be_protection_ritual → upsell1, be_bracelet → upsell2).
 *  Null for any other product (08 audio, 12 citrine), which has no localized list. */
export function localizedUpsellRole(productKey: string): 'upsell1' | 'upsell2' | null {
  if (productKey === 'be_protection_ritual') return 'upsell1';
  if (productKey === 'be_bracelet') return 'upsell2';
  return null;
}
