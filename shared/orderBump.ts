// V1 ORDER BUMP — "double reading" ($12.77)
//
// One extra chat turn wedged between the buy CTA and the Stripe redirect: Evelyn
// offers a SECOND reading on a paired topic, which rides the same checkout session
// as the main offer (one PaymentIntent, two line items).
//
// SHARED deliberately. The client renders the offer copy and the server validates
// what comes back + prices the line item, and if those two ever disagreed about
// which topic was offered, the buyer would be charged for a reading other than the
// one she said yes to. One table, imported by both.

import { msg, translate } from './i18n';
import { localeDef, type LocaleCode } from './locales';
import { formatNewCurrency } from './moneyFormat';

/** The four topics the V1 funnel reads on. Mirrors the client `Bucket` union. */
export type BumpBucket = 'love' | 'money' | 'purpose' | 'someone';

/** The bump price, in cents. Single source of truth for client copy + Stripe. */
export const V1_BUMP_CENTS = 1277;

/** `$12.77` — formatted once so copy and the mockup can't drift from the charge. */
export const V1_BUMP_PRICE_LABEL = `$${(V1_BUMP_CENTS / 100).toFixed(2)}`;

/**
 * Downsell-path bump price, under test as `v1_downsell_bump_price_2026`.
 *
 * WHY A SECOND PRICE. $12.77 is 36.5% of a $35 order but 51.1% of a $25 one, and she
 * only reaches the downsell by saying $35 was too much — so the same absolute bump is a
 * much larger ask of a buyer who has already flinched. $9.77 restores near-parity at
 * 39.1%. (Exact parity is $9.12; $9.77 keeps the `.77` shape used everywhere else.)
 */
export const V1_BUMP_CENTS_DOWNSELL = 977;

/** Which checkout the bump is riding on. */
export type BumpTier = 'main' | 'downsell';

/**
 * The prices a bump line is EVER allowed to carry.
 *
 * 🔴 A closed set, not a range. This value reaches a Stripe line item, and the arm it
 * comes from is read off an experiment payload — so it is validated here the same way
 * `bumpBucket` and `bumpCopy` are, and for the same reason: an arbitrary number flowing
 * from a payload to a charge is how a buyer gets billed something nobody chose.
 */
const ALLOWED_BUMP_CENTS: readonly number[] = [V1_BUMP_CENTS, V1_BUMP_CENTS_DOWNSELL];

/**
 * Coerce an experiment payload's `bumpCents` to something chargeable.
 *
 * Anything not in the closed set — absent, junk, a client-supplied bargain — falls back
 * to the tier's default rather than throwing, so a draft/OFF experiment or a malformed
 * arm charges today's price instead of failing a checkout she has already committed to.
 */
export function resolveBumpCents(raw: unknown, tier: BumpTier = 'main'): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  return ALLOWED_BUMP_CENTS.includes(n) ? n : bumpCents(tier);
}

/** Default price for a tier, before any experiment arm is applied. */
export function bumpCents(tier: BumpTier = 'main'): number {
  return tier === 'downsell' ? V1_BUMP_CENTS_DOWNSELL : V1_BUMP_CENTS;
}

/**
 * `$12.77` / `$9.77` — formatted from whatever will actually be charged.
 *
 * Takes CENTS rather than a tier so the card, the copy and the Stripe line all render
 * from one resolved number. Passing the tier instead would let the label and the charge
 * disagree the moment an arm overrides the default.
 */
export function bumpPriceLabel(cents: number = V1_BUMP_CENTS, locale: LocaleCode = 'en'): string {
  // New currencies defer to Intl (symbol + placement, "150 Kč"); usd/eur keep the exact
  // hand-rolled strings below (asserted byte-for-byte, nbsp and all).
  const currency = localeDef(locale).market.currency;
  if (currency !== 'usd' && currency !== 'eur') return formatNewCurrency(cents, locale);
  const amount = bumpAmount(cents, locale);
  return localeDef(locale).market.currency === 'eur' ? `${amount}\u00a0€` : `$${amount}`;
}

/** The bare number as the buyer's market writes it: `12.77`, `12,77` in euros, or a
 *  whole unit (`150`) in a new currency that shows no subunit. The symbol is added by
 *  bumpPriceLabel; the "{total} total" line is deliberately symbol-less, so a bare
 *  number is what it wants in every currency. */
export function bumpAmount(cents: number, locale: LocaleCode = 'en'): string {
  const currency = localeDef(locale).market.currency;
  if (currency === 'eur') return (cents / 100).toFixed(2).replace('.', ',');
  if (currency === 'usd') return (cents / 100).toFixed(2);
  return (cents / 100).toFixed(0);
}

/**
 * Which SECOND topic to offer, given the topic she already chose. Static — no AI
 * call — so the offer is instant and identical every time.
 *
 * Love is the second topic in 3 of the 4 pairings because it is the funnel's
 * strongest pull; the exception is a love-bucket buyer, who gets money. This is
 * also why `metadata.bumpProduct` is the bucket-AGNOSTIC `double_reading` rather
 * than anything money-flavoured — a "money path" name would be wrong 3 times in 4.
 */
export const BUMP_PAIRINGS: Record<BumpBucket, BumpBucket> = {
  love: 'money',
  money: 'love',
  purpose: 'love',
  someone: 'love',
};

/** How the paired topic is NAMED in the offer copy ("your Money path"). */
export const BUMP_TOPIC_LABELS: Record<BumpBucket, string> = {
  love: msg('Love'),
  money: msg('Money'),
  purpose: msg('Purpose'),
  someone: msg('Love'),
};

// Copy below is built from msg() templates through translate(): for English
// (the default locale argument) that is plain interpolation, so every string is
// byte-identical to the template literals it replaced.
const topicLabel = (paired: BumpBucket, locale: LocaleCode) => translate(locale, BUMP_TOPIC_LABELS[paired]);

/** True when `v` is one of the four buckets. Guards untrusted client input. */
export function isBumpBucket(v: unknown): v is BumpBucket {
  return v === 'love' || v === 'money' || v === 'purpose' || v === 'someone';
}

/**
 * The paired second topic for a bucket. Unknown/missing bucket ⇒ 'love', which is
 * the modal pairing — so a buyer with no recorded bucket still gets a coherent
 * offer rather than no bump at all.
 */
export function pairedBumpBucket(bucket: unknown): BumpBucket {
  return isBumpBucket(bucket) ? BUMP_PAIRINGS[bucket] : 'love';
}

/**
 * The customer-facing line item on the Stripe checkout page + receipt.
 *
 * ⭐ THE LEADING "+" IS DELIBERATE (Lewis, 2026-08-04). On the hosted checkout the
 * two lines otherwise read as two unrelated products — "Energy Clearing Ritual —
 * PALM" and then a second thing she doesn't recognise. The "+" makes the second
 * line read as an ADDITION to the first at a glance, without touching the main
 * line's name (which carries the " - PALM" / " - TAROT" suffix fulfilment routes
 * on, so it is not safe to edit for this).
 *
 * 🔴 FIXED AND BUCKET-AGNOSTIC ON PURPOSE. Naming it per topic ("Money Path
 * Reading") would produce four different product names for Mike's fulfilment flow
 * to branch on, for what is one product. Which topic she actually bought is
 * carried by `metadata.bumpBucket`, and shown to HER in the line description.
 *
 * ⚠ PLACEHOLDER WORDING — pending Joel's sign-off (see the mockup). Changing it
 * is safe: nothing matches on this string. What must NOT change is
 * `metadata.product`, which Mike's n8n filter exact-matches.
 */
export const V1_BUMP_PRODUCT_NAME = '+ Double Your Reading Add-On';

/**
 * The bump's line-item name for a given funnel — the base name plus the SAME
 * funnel suffix the main line already carries (" - PALM" / " - TAROT").
 *
 * 🔑 Lewis, 2026-08-04: the bump ships to fb-palm AND fb-tarot, so its line item
 * must say which funnel it came from exactly as the main product does. Without
 * this, every bump order across both funnels would arrive under one
 * indistinguishable name — and the funnel suffix is what fulfilment routes on.
 *
 * Pass the suffix in (from `funnelDefForParam(funnel).productSuffix`) rather than
 * resolving it here: `shared/` must not depend on the funnel registry, and this
 * keeps the bump name derived from the very same value the main line uses, so the
 * two can never drift apart.
 *
 * Still bucket-agnostic — the funnel varies, the TOPIC never appears here.
 */
export function bumpProductName(
  funnelSuffix: string,
  variant: BumpCopyVariant = 'control',
): string {
  // Defaulted so every pre-existing caller keeps its exact behaviour, and so an
  // un-seeded experiment renders the shipped name. Only variation A carries a
  // different one — it sells a stronger clearing, not a second reading.
  return `${bumpCopy(variant, 'love').productName}${funnelSuffix}`;
}

/**
 * The line-item DESCRIPTION under the name, e.g. "Your second reading — Money
 * path". Naming the topic here (rather than in the product name) is what stops
 * her wondering what the extra charge is for, while keeping the product NAME
 * fixed and generic for fulfilment. Nothing matches on this string.
 */
export function bumpLineDescription(paired: BumpBucket, locale: LocaleCode = 'en'): string {
  return translate(locale, msg('Your second reading — {topic} path'), { topic: topicLabel(paired, locale) });
}

/** `metadata.bumpProduct` — the value Mike's n8n branches on. Bucket-agnostic. */
export const V1_BUMP_PRODUCT_KEY = 'double_reading';

/**
 * `metadata.bumpProduct` for a bump bought on one of the eleven /fb-tarot
 * MONEY-BLOCK landers (Lewis, 2026-08-20).
 *
 * 🔴 WHY A DIFFERENT VALUE AT ALL: Mike's n8n branches on `bumpProduct` and
 * generates the second-reading PDF from it. These eleven landers have no
 * second-reading product yet, so they must NOT reach that branch. Giving those
 * orders a value his condition does not match is what keeps them out of it.
 *
 * 🔴 WHY IT DOES NOT CONTAIN `double_reading`: an equality filter and a CONTAINS
 * filter must BOTH fail. `double_reading_money` would still match a contains-check
 * and the PDF would generate anyway — the exact outcome this exists to prevent — so
 * the string is deliberately disjoint from the key above. Never rename this to
 * anything with `double_reading` inside it; tests/money-lander-isolation.test.ts
 * fails if you do.
 *
 * 🔴 AND NOT `..._money`: on a money lander the bump she buys is a LOVE reading —
 * BUMP_PAIRINGS maps money → love — so a money-flavoured product name would
 * misdescribe the thing sold. This names the LANDER, not the topic.
 *
 * ⚠️ Money-lander bump buyers are charged V1_BUMP_CENTS and receive no second
 * reading until fulfilment for them is built (Lewis's explicit call, 2026-08-20,
 * after the delivery gap was raised). `product` stays `energy_clearing_ritual`, so
 * her MAIN reading is unaffected.
 */
export const V1_BUMP_PRODUCT_KEY_MONEY_LANDER = 'money_lander_addon';

/**
 * `metadata.bumpProduct` for a bump bought on one of the nineteen /fb-tarot
 * SOULMATE landers (Lewis, 2026-08-21).
 *
 * The money key's reasoning, applied a second time — read
 * V1_BUMP_PRODUCT_KEY_MONEY_LANDER above for the full version. In short:
 *
 * 🔴 DISJOINT FROM BOTH EXISTING KEYS. It must fail an EQUALS on `double_reading`
 * (Mike confirmed 2026-08-20 that is what his filter is) AND a CONTAINS, so it
 * cannot have `double_reading` anywhere inside it. It must also be distinguishable
 * from the money key, because the whole point of a third value is that the two
 * lander families can be routed apart later without another deploy. Never rename
 * this to anything containing `double_reading`; the isolation tests fail if you do.
 *
 * 🔴 THIS NAMES THE LANDER, NOT THE TOPIC. The bump sold on a soulmate lander is a
 * MONEY reading — BUMP_PAIRINGS maps love -> money — so a love-flavoured product
 * name would misdescribe the thing sold, exactly as `..._money` would have on the
 * money landers.
 *
 * WARNING: same delivery gap as the money landers — soulmate-lander bump buyers are
 * charged V1_BUMP_CENTS and receive no second reading until fulfilment for them
 * exists. `product` stays `energy_clearing_ritual`, so her MAIN reading is unaffected.
 */
export const V1_BUMP_PRODUCT_KEY_SOULMATE_LANDER = 'soulmate_lander_addon';

/**
 * `metadata.bumpProduct` for a bump bought on the /fb-read bridge (Lewis, 2026-09-01).
 *
 * WHY /fb-read GETS ITS OWN KEY. The winning copy arm sells a double-STRENGTH
 * clearing ("twice the depth on tonight's clearing"), not a second reading, and Lewis
 * asked for this funnel's buyers to be kept off `theseerwithin_money_ob_paid` — a list
 * whose follow-up sequence promises a second reading. Same posture, and the same
 * mechanism, as the money and soulmate lander keys.
 *
 * 🔴 IT DELIBERATELY DOES NOT CONTAIN `double_reading`. An EQUALS and a CONTAINS
 * filter must BOTH fail, exactly as for the three keys above: a value like
 * `double_reading_read` would still satisfy a contains-check and generate the PDF.
 *
 * 🔴 KEYED ON THE FUNNEL, SO IT COVERS EVERY /fb-read DEVICE. There is no
 * per-device bump routing and this deliberately does not add one — `tea` is the only
 * device live (Joel, 2026-09-01 call: dream is built but not launching), so
 * funnel-level and device-level are the same set today. A future device inherits this
 * key; if one ever needs its own, thread the device in here rather than adding a
 * second place that believes it owns the answer.
 *
 * NO ENV SWITCH, unlike money and soulmate. Theirs exists to make a cutover
 * reversible on a funnel that already had live buyers mid-flight. /fb-read has none —
 * it ships with this key from its first bump order — so a switch would only add a
 * half-on state that cannot occur.
 *
 * ⚠️ FULFILMENT CONSEQUENCE, KNOWN AND ACCEPTED (Lewis, 2026-09-01, after the
 * trade-off was put to him). Mike's filter is an EQUALS on `double_reading`, so an
 * /fb-read bump buyer reaches no branch and receives NO second-reading PDF until Mike
 * adds one for this key. `product` stays `energy_clearing_ritual`, so her MAIN reading
 * is unaffected. ▶️ MIKE MUST BE TOLD THIS KEY NAME.
 */
export const V1_BUMP_PRODUCT_KEY_READ_LANDER = 'read_lander_addon';


/**
 * `metadata.bumpProduct` for a bump bought on the DOWNSELL checkout (Lewis,
 * 2026-08-21).
 *
 * 🔴 DOWNSELL ONLY. The main path keeps V1_BUMP_PRODUCT_KEY untouched — that value
 * is what Mike's n8n EQUALS-matches to generate the second-reading PDF, and every
 * main-path bump must keep firing it exactly as it does today.
 *
 * WHY THE DOWNSELL NEEDS ITS OWN VALUE: the live copy arm sells a DOUBLE-STRENGTH
 * CLEARING ("twice the depth on tonight's clearing"), not a second reading, and the
 * downsell bump is the first place that is being fulfilled as its own thing. Giving
 * it its own key is what lets Mike route it to its own branch later without another
 * deploy.
 *
 * ⚠️ FULFILMENT CONSEQUENCE, KNOWN AND ACCEPTED. Mike's filter is an EQUALS on
 * `double_reading` (confirmed 2026-08-20), so from the moment this ships a downsell
 * bump buyer no longer reaches that branch and receives NO second-reading PDF until
 * he adds one. Same posture as the money and soulmate lander keys, which ship with
 * the identical gap by explicit decision. `product` stays `energy_clearing_ritual`,
 * so her MAIN reading is unaffected either way.
 *
 * 🔴 IT DELIBERATELY DOES NOT CONTAIN `double_reading`. An EQUALS and a CONTAINS
 * filter must BOTH fail — the same rule the money and soulmate keys follow, and for
 * the same reason: a value like `double_reading_downsell` would still satisfy a
 * contains-check and generate the PDF anyway.
 *
 * ⚠️ IT IS IN BUMP_PAID_LIST_EXCLUDED_KEYS (Lewis, 2026-08-25). The downsell bump is
 * a double-STRENGTH clearing, not a second reading, so its buyers are kept OFF
 * `theseerwithin_money_ob_paid` — a list that follows up on a second reading they do
 * not receive (Mike's EQUALS filter on `double_reading` does not match this key, so
 * no second-reading PDF is sent either).
 */
export const V1_BUMP_PRODUCT_KEY_DOWNSELL = 'double_strength_reading_ob';


/**
 * INTERNAL marker appended to the PaymentIntent description on a bump order, so
 * the Stripe Dashboard's Description column shows at a glance that the payment
 * covers two products (Lewis, 2026-08-04). Without it a bump order is
 * indistinguishable from a normal one in the payments list except by amount.
 *
 * NOT customer-facing: `product_data.name` is what appears on the checkout page
 * and the receipt, and it is untouched by this. Mirrors the existing " - No
 * email" marker the no-optin arm already appends to the same field.
 */
export const V1_BUMP_DESCRIPTION_MARKER = ' + Double Reading';

/**
 * INTERNAL marker for an order that came back through an emailed recovery link
 * (`/chat?resume=<id>&src=recovery`), so the Stripe Dashboard's Description column
 * shows at a glance which sales the abandoned-reading sequence actually produced.
 * Without it, recovered revenue is indistinguishable from ordinary traffic except
 * by exporting AWeber click reports and matching them to Stripe by email by hand.
 *
 * NOT customer-facing, exactly like the bump marker above: `product_data.name` is
 * what appears on the checkout page and the receipt, and it is untouched by this.
 *
 * The machine-readable half is `metadata.src = 'recovery'`, which is what should be
 * filtered/reported on. This string is for eyeballing the payments list.
 */
export const V1_RECOVERY_DESCRIPTION_MARKER = ' - Recovery';

/**
 * INTERNAL marker for an order placed from the /fb-tarot RETARGETING page
 * (`/fb-tarot/b?src=retarget`, or any checkout carrying that marker). Same job and same
 * rules as the recovery marker above: Stripe Dashboard eyeballing only, never on
 * the receipt. The machine-readable half is `metadata.src = 'retarget'`.
 */
export const V1_RETARGET_DESCRIPTION_MARKER = ' - Retarget';

/**
 * The internal PaymentIntent description — what the Stripe Dashboard shows in its
 * Description column. Built here rather than inline so the "a normal order is
 * unchanged" guarantee is actually covered by a test: with every flag false this
 * returns `productName` untouched, exactly as it has always been.
 *
 * `noemail` stays last so the pre-existing " - No email" marker keeps its
 * position on the no-optin arm. `recovery` therefore slots in ahead of it — and in
 * practice the two can never co-occur, since the no-optin arm captures no email and
 * so can never be sent a recovery link in the first place.
 */
export function paymentIntentDescription(
  productName: string,
  opts: { bump?: boolean; recovery?: boolean; retarget?: boolean; noemail?: boolean } = {},
): string {
  return (
    productName +
    (opts.bump ? V1_BUMP_DESCRIPTION_MARKER : '') +
    (opts.recovery ? V1_RECOVERY_DESCRIPTION_MARKER : '') +
    // `src` is ONE value, so recovery and retarget can never both be set.
    (opts.retarget ? V1_RETARGET_DESCRIPTION_MARKER : '') +
    (opts.noemail ? ' - No email' : '')
  );
}

/**
 * The one accepted value of the `?src=` param, and the only string ever written to
 * `metadata.src`. A closed check rather than a pass-through because this arrives
 * from the client and lands in Stripe metadata, which Mike's n8n flow reads — the
 * same rule the bump bucket follows in /api/checkout.
 */
export function isRecoverySrc(value: unknown): boolean {
  return normaliseSrc(value) === 'recovery';
}

/**
 * The closed set of `?src=` markers that may reach Stripe metadata. `'recovery'` is
 * the emailed abandoned-reading link; `'retarget'` (added 2026-10-16) is the
 * /fb-tarot retargeting page. Anything else — absent, junk, a different case, an
 * object — is null, so a client string can never flow through to Mike's n8n flow.
 */
export type CheckoutSrc = 'recovery' | 'retarget';

export function normaliseSrc(value: unknown): CheckoutSrc | null {
  if (value === 'recovery') return 'recovery';
  if (value === 'retarget') return 'retarget';
  return null;
}

/**
 * `{ src }` to spread into a Stripe / Payments.AI metadata block, or `{}` when the
 * value is not a recognised marker. Used where an upsell INHERITS the marker from
 * the main order. For `'recovery'` this yields exactly the `{ src: 'recovery' }` the
 * inline checks used to write, so recovered orders are byte-identical.
 */
export function srcMetadata(value: unknown): { src?: CheckoutSrc } {
  const src = normaliseSrc(value);
  return src ? { src } : {};
}

/**
 * Evelyn's offer line. `topic` is the PAIRED bucket, not her original one.
 *
 * ⚠ PLACEHOLDER COPY, from Joel's own wording on the 7/27 call — directional until
 * he approves the mockup.
 */
export function bumpOfferCopy(paired: BumpBucket, cents: number = V1_BUMP_CENTS, locale: LocaleCode = 'en'): string {
  return translate(
    locale,
    msg("Before I prepare your clearing… I'm also sensing something blocking your {topic} path. Want me to reveal that too? Just {price} more for the double reading."),
    { topic: topicLabel(paired, locale), price: bumpPriceLabel(cents, locale) },
  );
}

export const BUMP_ACCEPT_LABEL = msg('Yes, double it');
export const BUMP_DECLINE_LABEL = msg('No, just my reading');

// ─── COPY SPLIT TEST (2026-08-11) ────────────────────────────────────────────
// Spec: docs/superpowers/specs/2026-08-11-order-bump-copy-test.md
//
// The bump ships live at 30%+ take rate, so this is a test to BEAT a strong
// control, not to repair a broken one. Three arms:
//
//   control — today's copy, untouched. What 30%+ was measured on.
//   A       — bumps the ACT. The $35 product is an Energy Clearing Ritual (a
//             thing Evelyn DOES tonight); the emailed 5-7 pages are its receipt.
//             A sells a stronger clearing and retires the second reading.
//   B       — bumps NOTHING. Same offer as control, same buttons, same Stripe
//             line. Only the description changes, so a win is attributable to
//             the copy alone.
//
// 🔴 ONE TABLE, TWO READERS — the same reason this module is shared at all. The
// CLIENT renders the offer from this and the SERVER prices the Stripe line item
// from it. If the arm resolved differently on the two sides, a buyer would see
// one offer and be billed for another.

export const BUMP_COPY_VARIANTS = ['control', 'A', 'B'] as const;
export type BumpCopyVariant = (typeof BUMP_COPY_VARIANTS)[number];

/** True when `v` is a known arm. Guards the experiment payload, which is config. */
export function isBumpCopyVariant(v: unknown): v is BumpCopyVariant {
  return typeof v === 'string' && (BUMP_COPY_VARIANTS as readonly string[]).includes(v);
}

/**
 * Which copy arm an experiment payload selects.
 *
 * 🔴 NOT THE SAME THING AS `assignment.variant`. The experiment's own arms are
 * named 'A'/'B' and decide whether the bump is OFFERED AT ALL; this reads a
 * separate `copy` key inside the payload and decides WHICH WORDS she sees. Two
 * namespaces that both use the letters A and B — always source the copy arm
 * from here, never from the assignment's variant id.
 *
 * An absent or malformed `copy` key ⇒ 'control'. That is what keeps this safe to
 * merge: the live payload today is `{ bump: true }` with no `copy` key, so every
 * enrolled lead keeps rendering the copy the 30%+ take rate was measured on
 * until someone deliberately seeds an arm.
 */
export function bumpCopyFromPayload(payload: unknown): BumpCopyVariant {
  const copy = (payload as { copy?: unknown } | null | undefined)?.copy;
  return isBumpCopyVariant(copy) ? copy : 'control';
}

/**
 * The experiment key `resolveV1Bump` reads.
 *
 * `v1_order_bump_2026` (2026-08-04 → 2026-08-11) answered "bump or no bump" and
 * concluded with winner B. `v1_bump_copy_2026` succeeds it: BOTH arms show the
 * bump, only the wording differs, so its arm A is today's shipped copy and the
 * bump can never disappear by landing on the control.
 *
 * 🔴 SEED BEFORE YOU DEPLOY. `resolveV1Bump` returns `bump: false` for any key
 * that resolves to no RUNNING experiment, so deploying this constant while
 * `v1_bump_copy_2026` is absent, draft or paused turns the bump off for every
 * buyer and silently deletes a 30%+ take rate. The row is inert until this code
 * ships (nothing reads the key before then), so: seed it `running` on that
 * environment's DB first, deploy second. Same two steps on dev and production —
 * they have separate databases, so each needs its own row.
 *
 * 🔴 STOP THE TEST WITH WEIGHTS, NEVER WITH PAUSE. Pausing makes the key resolve
 * to nothing → no bump at all. To end it, set the losing arm's weight to 0 from
 * /admin/experiments: everyone then gets arm A, which is today's exact copy.
 * That works because the row carries scope.freezeAssignment, which is what lets
 * weights be edited on a running test.
 */
export const V1_BUMP_EXPERIMENT_KEY_DEFAULT = 'v1_bump_copy_2026';

/**
 * Which experiment key `resolveV1Bump` reads, given `process.env
 * .V1_BUMP_EXPERIMENT_KEY`. Unset/blank ⇒ the default above, which is the
 * intended production path — the var is NOT set on any environment.
 *
 * It stays as a local/QA escape hatch: point a dev box or a test at a different
 * experiment key without touching code. Setting it in Railway is not part of any
 * deploy procedure; ordering (seed → deploy) is what makes the cutover safe.
 */
export function resolveBumpExperimentKey(envValue: string | undefined): string {
  return (envValue ?? '').trim() || V1_BUMP_EXPERIMENT_KEY_DEFAULT;
}

/** Everything an arm needs to render. `productName` carries NO funnel suffix. */
export interface BumpCopyPack {
  /** Evelyn's offer line. May contain `\n\n` — the card renders one <p> each. */
  offer: string;
  accept: string;
  decline: string;
  /** Base Stripe product name; pass through `bumpProductName()` for the suffix. */
  productName: string;
  lineDescription: string;
}

/**
 * Variation A's offer. Bucket-agnostic on purpose: it sells depth on the ONE
 * block Evelyn already found, so there is no second topic to name.
 *
 * ⚠ MUST NOT PROMISE DURABILITY. Upsell 1 (Protection Ritual, $47) sells exactly
 * that gap — "removal is only half the work, your field rebuilds raw for 30 days
 * and shadows creep back". A bump that says "so it won't come back" leaves U1
 * with nothing to sell. Hence "nothing gets left in you": depth, tonight. A test
 * asserts this.
 *
 * `firstName` is optional and the copy closes over its absence cleanly — a lead
 * can reach the CTA without a captured name on the no-optin arm.
 */
function variationAOffer(firstName?: string, cents: number = V1_BUMP_CENTS, locale: LocaleCode = 'en'): string {
  const name = (firstName ?? '').trim();
  const address = name
    ? translate(locale, msg('Before I begin, {name} — one thing.'), { name })
    : translate(locale, msg('Before I begin — one thing.'));
  return [
    address,
    translate(locale, msg("A shadow this old has roots. Three hours gets its hold. It doesn't always get the root.")),
    translate(locale, msg("For {price} I'll go twice as deep tonight. Six hours instead of three, double the force, all the way down."), { price: bumpPriceLabel(cents, locale) }),
    translate(locale, msg('It drains me more. But nothing gets left in you.')),
  ].join('\n\n');
}

/**
 * Variation B's offer. Same OFFER as control — a second reading on the paired
 * topic — reworded to answer the two questions control leaves open: why the
 * price is small (the channel is already open) and why not later (tomorrow is a
 * new sitting). It deliberately does NOT argue *why that topic*; read a win
 * accordingly.
 */
function variationBOffer(paired: BumpBucket, cents: number = V1_BUMP_CENTS, locale: LocaleCode = 'en'): string {
  return translate(
    locale,
    msg(
      "I'm already in your energy tonight — the channel's open, and I can see a second thread " +
        'pulling at your {topic} side. Reading it now costs {price} ' +
        "because I don't have to open the way twice. Tomorrow it's a new reading at full price.",
    ),
    { topic: topicLabel(paired, locale), price: bumpPriceLabel(cents, locale) },
  );
}

/**
 * Resolve one arm's full copy set.
 *
 * An UNRECOGNISED arm falls back to control rather than throwing or rendering
 * blank: this value arrives from experiment config, and a typo in a payload must
 * degrade to the shipped copy, never to an empty offer card mid-checkout.
 */
export function bumpCopy(
  variant: BumpCopyVariant,
  paired: BumpBucket,
  firstName?: string,
  // The price actually being charged. Defaulted to the main-path constant so every
  // pre-existing caller — including bumpProductName() above, which only wants the
  // product name — keeps byte-identical output without being touched.
  cents: number = V1_BUMP_CENTS,
  // The buyer's locale (client: currentLocale(), server: requestLocale()). The
  // Stripe productName stays English in every locale — fulfilment reads it.
  locale: LocaleCode = 'en',
): BumpCopyPack {
  const control: BumpCopyPack = {
    offer: bumpOfferCopy(paired, cents, locale),
    accept: translate(locale, BUMP_ACCEPT_LABEL),
    decline: translate(locale, BUMP_DECLINE_LABEL),
    productName: V1_BUMP_PRODUCT_NAME,
    lineDescription: bumpLineDescription(paired, locale),
  };

  switch (variant) {
    case 'A':
      return {
        offer: variationAOffer(firstName, cents, locale),
        accept: translate(locale, msg('Yes — go all the way down')),
        decline: translate(locale, msg('No, the standard clearing is enough')),
        productName: '+ Double-Strength Clearing',
        lineDescription: translate(locale, msg("Twice the depth on tonight's clearing")),
      };
    case 'B':
      // Description-only by design — everything else is control's, by reference.
      return { ...control, offer: variationBOffer(paired, cents, locale) };
    default:
      return control;
  }
}
