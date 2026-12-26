import { Router, type Request, type Response } from 'express';
import type Stripe from 'stripe';
import { getStripe, getActiveStripeSecretKey } from '../lib/stripeAccount';
import {
  BACKEND_OFFER_CATALOG,
  TEA_READING_DELIVERY_HOURS,
  TEA_READING_PRICE_ARMS,
  UNSENT_LETTER_DELIVERY_HOURS,
  LUCKY_NUMBERS_DELIVERY_HOURS,
  TWELVE_WORDS_DELIVERY_HOURS,
  takesBirthIntake,
  backendOfferForStripeProduct,
  backendOrderDescriptor,
  isBackendOfferKey,
  isBookingTreatment,
  isTeaReadingPriceArm,
  priceBackendOffer,
  priceLabel,
  resolveBackendCharge,
  upsellChargeFields,
  SOULMATE_INITIALS_PRICE_CENTS,
  SOULMATE_INITIALS_BUMP_CENTS,
  type BackendOffer,
  type BookingTreatment,
} from '@shared/backendOffers';
import {
  STRIPE_CHECKOUT_SHIPPING_COUNTRIES,
  type StripeCheckoutShippingCountry,
} from '@shared/shippingCountries';
import type { BeShipment } from '@shared/schema';
import { getBeOrderBySession, intakeFirstName, recordBackendOrder, saveOrderIntake, writeToCustomerList } from '../lib/beOrders';
import { ensureBackendShipment, publicShipping } from '../lib/beShipments';
import { shippingFromSession, shippingParamFromSession } from '../lib/stripeShipping';
import { getBe08Edition, listPublishedBe08Editions, type Be08Edition } from '../lib/be08Editions';
import { BE_08_DECK } from '../lib/be08Draw';
import { parseDateOfBirth } from '../lib/be08Birth';
import { drawTeaCup } from '../lib/be04Draw';
import { resolveBe04Price, resolveBeBookingTreatment } from '../lib/experiments';
import { BACKEND_UPSELLS } from '../lib/backendCustomerList';
import { paidUpsellAmountCents } from '../lib/beUpsellOrders';
import { resolveUnsentLetterTyHandoff } from '../lib/unsentLetterTyGift';
import { resolveLuckyNumbersTyHandoff } from '../lib/luckyNumbersTyGift';
import { resolveTwelveWordsTyHandoff } from '../lib/twelveWordsTyGift';
import { isStone } from '@shared/evelynVsl';
import logger from '../lib/logger';
// Locale plumbing — the same helpers V1's /fb checkout uses. For an English order
// every one of these is a no-op (requestCurrency → "usd", requestStripeLocale →
// undefined, localeMetadata → {}), so an English backend order is byte-identical to
// today. A non-English order (today: French/Spanish Twin Flame) charges in its market
// currency and carries metadata.locale so n8n routes it to that language's reading flow.
import { localeMetadata, requestCurrency, requestStripeLocale } from '../lib/locale';
import { resolveLocale, type LocaleCode } from '@shared/locales';

// Stripe Checkout for the one-time backend offers (02 Twin Flame, 03 Judgement Day, …).
//
// Workflow: improve-v1/v1-one-time-BEs/docs/0-WORKFLOW.md — Phase A, assets S4/S5.
// ONE endpoint for the whole deck. Every offer's price model lives in the catalog
// (shared/backendOffers.ts), so a new offer is a catalog row, not another route.
//
// ── The one security rule ────────────────────────────────────────────────────────
// The client posts { offer, treatment, bump, amountCents?, firstName? } and NOTHING that
// sets a price. A fixed offer's price is looked up server-side; a pay-what-you-want
// amount is the only number the buyer supplies, and `resolveBackendCharge` floor-checks
// it here. If the client could send a price, anyone could buy a $35 reading for a cent.
// The price-tested offer (04) also posts `quotedArm` — the split-test arm its page PRINTED,
// not a price. Checkout re-resolves her arm on the server (resolveBe04Price) and charges that.
//
// ── Why this cannot disturb the live funnels ─────────────────────────────────────
// `metadata.product` is `be_*`, a value no branch of the shared Stripe webhook knows:
//   resolveStripeEventName() → null  ⇒ no Meta CAPI Purchase
//   gadsStepForProduct()     → null  ⇒ no Google Ads conversion
//   buildPurchaseEvent()     → null  ⇒ no PostHog purchase_completed
//   markMainPaid / bump-list / soulmate / V1 branches are all name-gated on their own
//     product strings, and the bump branch additionally requires `energy_clearing_ritual`
// Six funnels share that webhook, and none of them moves. (Same trick as `bracelet_*`.)
//
// 🔴 NEVER add `trackdeskClickId` to this metadata. The webhook's Trackdesk branch
// defaults an unrecognised product to conversionType 'sale', which would book a backend
// reading as a main-funnel affiliate sale and corrupt attribution.

const router = Router();

/** Names have spaces and apostrophes; anything past this is somebody playing with the
 *  query string, not a name. Matches the client's own cap (lib/funnel.ts). */
const MAX_FIRST_NAME = 40;

// The attribution metadata keys we carry through Stripe. All five UTMs, because Joel
// may put his tag in any one of them, plus the browser distinct id.
const PH_UTM_KEYS = ['utm_campaign', 'utm_source', 'utm_medium', 'utm_content', 'utm_term'] as const;

/** Pull the PostHog attribution fields off a request body (checkout) into a flat,
 *  length-capped metadata patch. Only present keys are emitted, so Stripe metadata
 *  stays lean and the purchase event's props are present-or-absent cleanly. */
function posthogMetaFromBody(body: unknown): Record<string, string> {
  const b = (body ?? {}) as { posthogDistinctId?: unknown; utm?: Record<string, unknown> };
  const out: Record<string, string> = {};
  if (typeof b.posthogDistinctId === 'string' && b.posthogDistinctId)
    out.posthogDistinctId = b.posthogDistinctId.slice(0, 200);
  const utm = b.utm && typeof b.utm === 'object' ? (b.utm as Record<string, unknown>) : {};
  for (const k of PH_UTM_KEYS) {
    const v = utm[k];
    if (typeof v === 'string' && v) out[k] = v.slice(0, 200);
  }
  return out;
}

/** The same keys, copied off an existing Stripe metadata bag (the booking session),
 *  so the 1-click upsell PI carries attribution without the browser re-sending it. */
function posthogMetaFromStripe(meta: Record<string, string | undefined> | null | undefined): Record<string, string> {
  const m = meta ?? {};
  const out: Record<string, string> = {};
  for (const k of ['posthogDistinctId', ...PH_UTM_KEYS]) {
    const v = m[k];
    if (typeof v === 'string' && v) out[k] = v;
  }
  return out;
}

/**
 * Countries a physical backend offer ships to. Kept identical to the funnel's
 * Manifestation Bracelet (client/src/components/upsell/ShippingForm.tsx) so the
 * main product and its shipped upsell accept the same destinations. Add codes
 * here as fulfilment expands; Stripe requires an explicit allow-list.
 */
const BACKEND_SHIPPING_COUNTRIES: Stripe.Checkout.SessionCreateParams.ShippingAddressCollection['allowed_countries'] =
  ['US', 'CA', 'GB', 'AU', 'NZ', 'IE', 'SG'];

type StripeAllowedCountry = Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry;

/**
 * Stripe's own "every country" list, proved at COMPILE time to be exactly the shared copy
 * (shared/shippingCountries.ts, which the browser bundle can import):
 *   · assigning the shared tuple to `readonly StripeAllowedCountry[]` fails if it holds a
 *     code Stripe rejects;
 *   · the conditional type turns into an object — and this line fails — if Stripe's union
 *     gains a code the shared list lacks (an SDK upgrade).
 */
type MissingFromSharedList = Exclude<StripeAllowedCountry, StripeCheckoutShippingCountry>;
const STRIPE_ALLOWED_COUNTRIES: [MissingFromSharedList] extends [never]
  ? readonly StripeAllowedCountry[]
  : { sharedShippingCountriesIsMissing: MissingFromSharedList } = STRIPE_CHECKOUT_SHIPPING_COUNTRIES;
const STRIPE_ALLOWED_COUNTRY_SET: ReadonlySet<string> = new Set<string>(STRIPE_ALLOWED_COUNTRIES);

/**
 * The countries a physical offer's Checkout accepts. An offer without its own
 * `shippingCountries` (06) keeps BACKEND_SHIPPING_COUNTRIES — the same array as always.
 * A catalog code Stripe would reject is dropped and logged rather than failing her checkout.
 */
function shippingCountriesFor(offer: BackendOffer): StripeAllowedCountry[] {
  if (!offer.shippingCountries) return BACKEND_SHIPPING_COUNTRIES;
  const valid = offer.shippingCountries.filter(
    (code): code is StripeAllowedCountry => STRIPE_ALLOWED_COUNTRY_SET.has(code),
  );
  if (valid.length !== offer.shippingCountries.length) {
    logger.error('backend/checkout: catalog shippingCountries holds codes Stripe rejects — dropped', {
      offer: offer.key,
      dropped: offer.shippingCountries.filter((code) => !STRIPE_ALLOWED_COUNTRY_SET.has(code)),
    });
  }
  return valid;
}

/**
 * The Stripe TEST-MODE checkout gate (HANDOVER §3 Step 6).
 *
 * A dev-only override that lets an offer whose `readyForMoney` is still false open a
 * Stripe TEST-mode Checkout, so its end-to-end walk can be proved before it is opened
 * for real money. It NEVER opens a real sale — two conditions, BOTH required:
 *   1. OFF by default — nothing happens unless BACKEND_CHECKOUT_TEST_MODE === 'true';
 *   2. the active Stripe secret key is a TEST key (`sk_test_`).
 *
 * 🔴 We do NOT gate on NODE_ENV. The deployed dev site runs `NODE_ENV=production` (the
 * `start` script forces it), so a NODE_ENV check would make this switch impossible to use
 * on dev — which is the one place it is meant for. The real safety is the TEST-KEY check:
 * a `sk_test_` key runs Stripe in test mode and cannot charge a real card, and production
 * uses a LIVE key (`sk_live_`), so the gate stays shut there even if the env var were set.
 * `readyForMoney: true` remains the only way to take live money — this only lifts the
 * `not_ready` refusal, and only for test cards.
 */
function backendCheckoutTestModeOpen(): boolean {
  if (process.env.BACKEND_CHECKOUT_TEST_MODE !== 'true') return false;
  const key = getActiveStripeSecretKey();
  return typeof key === 'string' && key.startsWith('sk_test_');
}

/**
 * Strict `YYYY-MM-DD` date-of-birth check for the Evelyn VSL (soulmate-initials) intake —
 * distinct from `parseDateOfBirth` (be08Birth.ts), which accepts many free-text shapes and
 * a 13+ floor for the 08 booking form. This offer's intake is a single `<input type=date>`
 * box, so the shape is fixed, and the floor here is 18, not 13.
 */
function isAdultISODate(dob: unknown): boolean {
  if (typeof dob !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return false;
  const [y, m, d] = dob.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(date.getTime())) return false;
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return false;
  const now = new Date();
  if (date.getTime() > now.getTime()) return false;
  let age = now.getUTCFullYear() - y;
  const birthdayNotYet = now.getUTCMonth() + 1 < m || (now.getUTCMonth() + 1 === m && now.getUTCDate() < d);
  if (birthdayNotYet) age--;
  return age >= 18;
}

/**
 * 04's price-test attribution, copied off the BOOKING session onto an upsell charge, so the
 * webhook can credit upsell revenue to the arm she booked under (logBe04UpsellConversion) and
 * PostHog can break it down by `price_arm`. Empty unless the booking carried `priceExp` —
 * every other offer's upsell metadata is exactly what it was.
 */
function priceTestMetaFromStripe(meta: Record<string, string | undefined> | null | undefined): Record<string, string> {
  const m = meta ?? {};
  if (typeof m.priceExp !== 'string' || !m.priceExp) return {};
  const out: Record<string, string> = { priceExp: m.priceExp };
  if (typeof m.priceArm === 'string' && m.priceArm) out.priceArm = m.priceArm;
  if (typeof m.expSubject === 'string' && m.expSubject) out.expSubject = m.expSubject;
  return out;
}

function baseUrl(req: Request): string {
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
  const host = req.get('host');
  return `${proto}://${host}`;
}

// Which booking treatment (page vs chat) to show this visitor. The browser sends a
// stable per-browser `subject` id; the A/B assignment is sticky to it and the
// exposure is logged here. Always resolves to something ('page' on any miss), so a
// booking screen never blocks on it.
router.get('/booking-treatment', async (req: Request, res: Response) => {
  const subject = typeof req.query.subject === 'string' ? req.query.subject : null;
  const result = await resolveBeBookingTreatment(subject);
  res.json(result);
});

// The 1-click upsell page loads with the BOOKING session id and asks for what it
// needs to render + charge: the buyer's name, her email, the price, and whether a
// saved card is on file. Reads the Stripe session DIRECTLY (the be_orders row may
// not be written yet on the redirect) and only answers for a PAID backend order.
//
// ⛔ Unlike V1's /api/upsell/user-data, this does NO conversations lookup and NO
// paid-list write and fires NO tracking — the backend funnel is walled off from
// V1, and the customer-list write already happened at booking.
router.get('/upsell/user-data', async (req: Request, res: Response) => {
  const sessionId = typeof req.query.session_id === 'string' ? req.query.session_id : '';
  if (!sessionId) return res.status(400).json({ error: 'Missing session_id' });

  const stripe = getStripe();
  if (!stripe) return res.status(503).json({ error: 'Temporarily unavailable.' });

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['payment_intent'],
    });
    const product = session.metadata?.product;
    if (!product || !product.startsWith('be_') || session.payment_status !== 'paid') {
      return res.status(404).json({ error: 'Order not found' });
    }

    const pi = typeof session.payment_intent === 'string' ? null : session.payment_intent;
    const customerId =
      typeof session.customer === 'string' ? session.customer : session.customer?.id ?? null;
    const paymentMethodId =
      pi && typeof pi.payment_method === 'string'
        ? pi.payment_method
        : (pi?.payment_method as { id?: string } | null | undefined)?.id ?? null;

    // Did she already buy Upsell 1 (Protection Ritual), and did she give a shipping
    // address there? If so, Upsell 2 reuses it and does NOT ask again — V1's Path A.
    // The address lives on the Upsell 1 PaymentIntent (see /upsell/shipping).
    // U1's product for the offer she booked: the catalog's `upsell1Product` (12's Wish Ritual),
    // else the Protection Ritual, as every offer before 12. ⛔ An unknown key falls back too.
    const bookedOffer = backendOfferForStripeProduct(product);
    const u1Key =
      bookedOffer?.upsell1Product && BACKEND_UPSELLS[bookedOffer.upsell1Product]
        ? bookedOffer.upsell1Product
        : 'be_protection_ritual';
    const u1Listing = BACKEND_UPSELLS[u1Key];
    // U2's product, the same way: the catalog's `upsell2Product` (14's citrine), else the
    // Manifestation Bracelet, as every offer before 14.
    const u2Key =
      bookedOffer?.upsell2Product && BACKEND_UPSELLS[bookedOffer.upsell2Product]
        ? bookedOffer.upsell2Product
        : 'be_bracelet';
    const u2Listing = BACKEND_UPSELLS[u2Key];
    let upsellPurchased = false;
    let shipping:
      | { name: string; line1: string; line2?: string; city: string; state: string; postal: string; country: string }
      | null = null;
    if (customerId) {
      const pis = await stripe.paymentIntents.list({ customer: customerId, limit: 10 });
      const u1 = pis.data.find(
        (p) => p.metadata?.product === u1Key && p.status === 'succeeded',
      );
      if (u1) {
        upsellPurchased = true;
        const s = u1.shipping;
        if (s?.address?.line1) {
          shipping = {
            name: s.name || '',
            line1: s.address.line1,
            ...(s.address.line2 ? { line2: s.address.line2 } : {}),
            city: s.address.city || '',
            state: s.address.state || '',
            postal: s.address.postal_code || '',
            country: s.address.country || '',
          };
        }
      }
    }

    // ⭐ A PHYSICAL offer (the catalog's `collectsShipping` — 09, 06) took her address on
    // Stripe Checkout BEFORE she paid, so the upsells must not ask for it again
    // (Joel, 2026-09-16: "skip"). Reporting it here is what makes `hasShipping` true and
    // lets Upsell 2's "already has an address" path run for a woman who never saw a form.
    // ⛔ A FALLBACK only: an address she typed on the Upsell 1 form above is the one she
    //    chose most recently, and it still wins.
    // ⛔ Never the billing address — often just a country and a postcode.
    if (!shipping) {
      const bookingOffer = backendOfferForStripeProduct(product);
      if (bookingOffer?.collectsShipping) {
        const { address } = shippingFromSession(session, { billingFallback: false });
        if (address.line1 && address.country) {
          shipping = {
            name: address.name || '',
            line1: address.line1,
            ...(address.line2 ? { line2: address.line2 } : {}),
            city: address.city || '',
            state: address.state || '',
            postal: address.postal || '',
            country: address.country,
          };
        }
      }
    }

    // 11 and 12 keep her first name off Stripe (`piiOutOfStripe`), so it is read back from the
    // intake. ⛔ Never the name on the card: 11-U1a's rule is her ?fn= name, or "dear".
    const firstName =
      takesBirthIntake(backendOfferForStripeProduct(product)?.key)
        ? (await intakeFirstName(sessionId)) || 'Friend'
        : session.metadata?.firstName || session.customer_details?.name || 'Friend';

    return res.json({
      firstName,
      email:
        session.customer_details?.email ||
        session.customer_email ||
        session.metadata?.email ||
        null,
      offer: session.metadata?.offer ?? null,
      // ⭐ Evelyn VSL (Task 11, spec §7): the ONLY `funnel` value any booking session
      // metadata carries today (set at checkout — see the `piiOutOfStripe` branch
      // above). Surfaced here, additively, so the shared upsell page can gate its
      // Meta Purchase fire to this one funnel without broadening to every be_
      // offer. `null` for every other offer, which never set this key.
      funnel: session.metadata?.funnel ?? null,
      // Evelyn VSL's main-reading price + optional stone bump, for that same gated
      // Purchase fire. Both are fixed catalog constants, not session-derived, so
      // they are safe to return even when `funnel` is null (unused by the caller).
      mainPriceCents: SOULMATE_INITIALS_PRICE_CENTS,
      bumpAmountCents: session.metadata?.bump === '1' ? SOULMATE_INITIALS_BUMP_CENTS : 0,
      // 02 collects no bucket / person — the twin-flame upsell copy needs neither.
      bucket: null,
      personName: null,
      upsell1PriceCents: u1Listing.priceCents,
      // Only for an offer with its own U1 product (12). Absent ⇒ the U1 chat posts its lean
      // body (the Protection Ritual) and offers no downsell, byte-identical to before 12.
      ...(u1Key !== 'be_protection_ritual'
        ? { upsell1Product: u1Key, upsell1DownsellCents: u1Listing.downsellCents ?? null }
        : {}),
      // Only for an offer with its own U2 product (14). Absent ⇒ the U2 chat charges be_bracelet.
      ...(u2Key !== 'be_bracelet' ? { upsell2Product: u2Key } : {}),
      upsell2PriceCents: u2Listing.priceCents,
      upsell2DownsellCents: u2Listing.downsellCents,
      // Upsell 2 (Path A): she bought U1 and has an address → reuse it, don't re-ask.
      upsellPurchased,
      hasShipping: Boolean(shipping),
      shipping,
      // The 1-click charge can only run with both. If false, the page should offer a
      // hosted checkout rather than a button that silently does nothing.
      hasSavedCard: Boolean(customerId && paymentMethodId),
    });
  } catch (err) {
    logger.error('backend/upsell/user-data failed', {
      session: sessionId,
      err: err instanceof Error ? err.message : String(err),
    });
    return res.status(404).json({ error: 'Order not found' });
  }
});

// 1-click upsell charge — off-session, on the card saved at booking, for the BE
// upsell product. Mirrors V1's /api/upsell/charge, but the product is a `be_` key
// so it is invisible to V1's webhook branches (no Meta CAPI / Google / Trackdesk),
// and it routes to the BE lists. Any miss (no card, decline, unpaid) returns
// `{ fallback: true }` so the page can send her to a hosted checkout instead of a
// button that silently does nothing. Physical item → the shipping address rides on
// the PaymentIntent, where the manual shipper reads it.
router.post('/upsell/charge', async (req: Request, res: Response) => {
  const sessionId =
    typeof req.body?.checkoutSessionId === 'string' ? req.body.checkoutSessionId : '';
  if (!sessionId) return res.status(400).json({ success: false, error: 'Missing checkoutSessionId' });

  const email = typeof req.body?.email === 'string' ? req.body.email : null;
  // Which upsell + tier. Defaults to Protection Ritual at full price, so U1's lean
  // body ({checkoutSessionId,email}) keeps working; U2 sends product + optional
  // tier:'downsell'. An unknown product falls back to U1 rather than 500-ing.
  const productKey =
    typeof req.body?.product === 'string' && BACKEND_UPSELLS[req.body.product]
      ? (req.body.product as string)
      : 'be_protection_ritual';
  const upsell = BACKEND_UPSELLS[productKey];
  const isDownsell = req.body?.tier === 'downsell' && typeof upsell.downsellCents === 'number';
  const amountCents = isDownsell ? (upsell.downsellCents as number) : upsell.priceCents;

  const stripe = getStripe();
  if (!stripe) return res.json({ success: false, fallback: true });

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['payment_intent', 'payment_intent.payment_method'],
    });

    // Must be a PAID backend order — never charge off a V1 session or an unpaid one.
    if (!session.metadata?.product?.startsWith('be_') || session.payment_status !== 'paid') {
      return res.json({ success: false, fallback: true, error: 'not a paid backend order' });
    }

    // Ownership: the email the page holds must match the one on the paid session.
    const sessionEmail = session.customer_details?.email || session.customer_email || null;
    // Same name fallback as the order recorder: the letter's ?fn=, else the name
    // Stripe collected on the card — so the upsell list write is never nameless.
    const buyerName = session.metadata?.firstName || session.customer_details?.name || '';
    if (email && sessionEmail && sessionEmail.toLowerCase() !== email.toLowerCase()) {
      return res.status(403).json({ success: false, error: 'ownership check failed' });
    }

    if (!session.customer || !session.payment_intent) {
      return res.json({ success: false, fallback: true });
    }
    const customerId =
      typeof session.customer === 'string' ? session.customer : session.customer.id;
    const pi = session.payment_intent as import('stripe').Stripe.PaymentIntent;
    if (pi.status !== 'succeeded') return res.json({ success: false, fallback: true });
    const paymentMethodId =
      typeof pi.payment_method === 'string' ? pi.payment_method : pi.payment_method?.id ?? null;
    if (!paymentMethodId) return res.json({ success: false, fallback: true });

    // Shipping (physical product). Collected on the page; ride it on the PI so the
    // manual shipper reads it from the payment. Optional — a missing address must
    // not block the charge; fulfilment can chase it, a failed charge cannot.
    const s = req.body?.shipping;
    const shipping =
      s && typeof s === 'object' && typeof s.line1 === 'string' && typeof s.name === 'string'
        ? {
            name: String(s.name).slice(0, 200),
            address: {
              line1: String(s.line1).slice(0, 200),
              ...(s.line2 ? { line2: String(s.line2).slice(0, 200) } : {}),
              ...(s.city ? { city: String(s.city).slice(0, 100) } : {}),
              ...(s.state ? { state: String(s.state).slice(0, 100) } : {}),
              ...(s.postal ? { postal_code: String(s.postal).slice(0, 20) } : {}),
              ...(s.country ? { country: String(s.country).slice(0, 2) } : {}),
            },
          }
        : undefined;

    // ⭐ Nothing posted by the page? For an offer that already collected her address at
    // checkout (09, 06) copy the BOOKING address onto this charge, so the manual shipper
    // still reads it off the upsell payment — the chat no longer asks for it
    // (Joel, 2026-09-16: "skip"). ⛔ A digital offer (02, 03) gets nothing invented for it,
    // so its upsell keeps asking. ⚠ Optional either way: a missing address must never block
    // a charge she asked for — fulfilment can chase an address, not a lost sale.
    const bookingOffer = backendOfferForStripeProduct(session.metadata?.product);
    const shippingParam =
      shipping ??
      (bookingOffer?.collectsShipping ? shippingParamFromSession(session) ?? undefined : undefined);

    // Attribute the upsell to the offer she actually booked (from the booking
    // session), not a hardcoded '02'. Defaults to twin-flame if unresolved.
    const { offer: chargeOffer, description: chargeDescription } = upsellChargeFields(
      session.metadata,
      upsell.name,
      isDownsell,
    );

    // The upsell charges in the ORIGINAL order's currency and language, never the live
    // cookie (which can be stale or English if she resumed in a new tab). Read both off
    // the booking session — exactly as V1's upsell paths do.
    const inheritCurrency = session.currency ?? 'usd';
    const inheritLocale = resolveLocale(session.metadata?.locale);

    const charge = await stripe.paymentIntents.create({
      amount: amountCents,
      currency: inheritCurrency,
      customer: customerId,
      payment_method: paymentMethodId,
      off_session: true,
      confirm: true,
      description: chargeDescription,
      ...(shippingParam ? { shipping: shippingParam } : {}),
      metadata: {
        // ⛔ The `be_` key. Unknown to every V1 webhook branch → no Meta CAPI, no
        // Google Ads, no Trackdesk. The BE webhook branch routes it to the offer's
        // own list (be_protection_ritual→6972555, be_bracelet→6972556).
        product: upsell.productKey,
        offer: chargeOffer,
        originalSession: sessionId,
        flow: '1click',
        ...(isDownsell ? { type: 'downsell' } : {}),
        // Carried so the webhook's payment_intent.succeeded can write her to the
        // upsell list without re-fetching the booking session.
        ...(sessionEmail ? { email: sessionEmail } : {}),
        ...(buyerName ? { firstName: buyerName } : {}),
        // Attribution copied off the booking session so payment_intent.succeeded can
        // fire the BE revenue event with the same distinct id + UTM as the booking.
        ...posthogMetaFromStripe(session.metadata),
        // ⭐ Evelyn VSL (Task 11, spec §7) ONLY: `funnel` is undefined on every other
        // be_ offer's booking session, so this is a no-op for them. Carried here so
        // the webhook's payment_intent.succeeded can gate fireStripePurchaseEvent's
        // resolveStripeEventName on `metadata.funnel === 'evelyn_vsl'` for the U1/U2
        // charge — without it, this 1-click PI would report `funnel: undefined` and
        // the Purchase/Upsell/Upsell2 fire would wrongly fall through to null (skipped).
        ...(session.metadata?.funnel ? { funnel: session.metadata.funnel } : {}),
        // 04: the price arm she booked under (+ its visitor subject), so this upsell's
        // revenue lands on that arm. Absent for every other offer.
        ...priceTestMetaFromStripe(session.metadata),
        // The order's language, inherited from the booking so n8n routes this upsell's
        // fulfilment to the same reading flow. Absent on an English order.
        ...localeMetadata(inheritLocale),
      },
    });

    return res.json({ success: true, paymentIntentId: charge.id });
  } catch (err) {
    // Off-session declines (card_declined / authentication_required) throw here —
    // return fallback so the page can retry via a hosted checkout, not a dead button.
    logger.warn('backend/upsell/charge fell back', {
      session: sessionId,
      err: err instanceof Error ? err.message : String(err),
    });
    return res.json({ success: false, fallback: true });
  }
});

// Hosted-checkout FALLBACK for a BE upsell (A7). The 1-click OFF-SESSION charge on the
// card saved at booking is declined by cards that reject off-session PIs — Indian cards
// outright, and any card that needs 3DS/SCA, which cannot be authenticated off-session.
// Without this she loops on "that didn't go through" forever. This mirrors V1's
// /api/upsell/fallback-checkout: build a HOSTED Stripe Checkout Session for the SAME
// `be_` upsell product, where she authenticates and pays. On success the webhook's
// checkout.session.completed `be_` branch records the sale + fires PostHog (already
// built — no webhook change). ⛔ Still a `be_` product → invisible to Meta/Google/
// Trackdesk; 🔴 NEVER carry trackdeskClickId here.
router.post('/upsell/fallback-checkout', async (req: Request, res: Response) => {
  const sessionId =
    typeof req.body?.checkoutSessionId === 'string' ? req.body.checkoutSessionId : '';
  if (!sessionId) return res.status(400).json({ error: 'Missing checkoutSessionId' });

  const bodyEmail = typeof req.body?.email === 'string' ? req.body.email : null;

  // Same product/tier resolution as /upsell/charge: U1's lean body defaults to the
  // Protection Ritual at full price; U2 sends product:'be_bracelet' + optional tier.
  const productKey =
    typeof req.body?.product === 'string' && BACKEND_UPSELLS[req.body.product]
      ? (req.body.product as string)
      : 'be_protection_ritual';
  const upsell = BACKEND_UPSELLS[productKey];
  const isDownsell = req.body?.tier === 'downsell' && typeof upsell.downsellCents === 'number';
  const amountCents = isDownsell ? (upsell.downsellCents as number) : upsell.priceCents;

  const stripe = getStripe();
  if (!stripe) return res.status(503).json({ error: 'Checkout is temporarily unavailable.' });

  try {
    const booking = await stripe.checkout.sessions.retrieve(sessionId);
    // Must be a PAID backend booking — never build a fallback off a V1 or unpaid session.
    if (!booking.metadata?.product?.startsWith('be_') || booking.payment_status !== 'paid') {
      return res.status(404).json({ error: 'not a paid backend order' });
    }

    // Ownership: the email the page holds must match the one on the paid session
    // (mirrors /upsell/charge). A mismatch means someone else's session id was supplied.
    const sessionEmail = booking.customer_details?.email || booking.customer_email || null;
    if (bodyEmail && sessionEmail && sessionEmail.toLowerCase() !== bodyEmail.toLowerCase()) {
      return res.status(403).json({ error: 'ownership check failed' });
    }
    const email = bodyEmail || sessionEmail || '';
    const firstName = booking.metadata?.firstName || booking.customer_details?.name || 'Friend';
    const offer = isBackendOfferKey(booking.metadata?.offer) ? booking.metadata.offer : 'twin-flame';
    const catalog = BACKEND_OFFER_CATALOG[offer];
    if (!catalog.upsellEntryPath) {
      return res.status(400).json({ error: 'offer has no upsell chain' });
    }

    // The upsell chain lives under the offer's upsell entry (…/welcome1); welcome2 is
    // its sibling. After U1 she flows on to U2 (welcome2); after U2 she reaches the
    // receipt. The next page reads the BOOKING session_id, exactly as the 1-click path.
    const upsellBase = catalog.upsellEntryPath.replace(/\/welcome1$/, '');
    // 14's U2 is its own product (`upsell2Product`), so it too must go on to the receipt.
    const isUpsell2 =
      productKey === 'be_bracelet' ||
      (catalog.upsell2Product !== undefined && productKey === catalog.upsell2Product);
    // 08 Marcus's chain is bridge → welcome1 → success — there is NO welcome2, and its
    // upsellEntryPath is the bridge, so welcome1 can't be derived from upsellBase. Derive
    // the reading root from the receipt path instead; buy AND decline both land on the
    // receipt (which reads `s`), decline routing back to welcome1.
    const isMarcusAudio = offer === 'marcus-reading';
    const marcusRoot = catalog.successPath.replace(/\/success$/, '');
    const origin = baseUrl(req);
    const sid = encodeURIComponent(sessionId);
    const successUrl = isMarcusAudio
      ? `${origin}${catalog.successPath}?s=${sid}&fallback_session_id={CHECKOUT_SESSION_ID}`
      : isUpsell2
      // The two offers' thank-you pages read different params by design — Judgement Day
      // reads `s`, Twin Flame reads `session_id`. Carry BOTH so either resolves the order.
      ? `${origin}${catalog.successPath}?s=${sid}&session_id=${sid}&fallback_session_id={CHECKOUT_SESSION_ID}`
      : `${origin}${upsellBase}/welcome2?session_id=${sid}&fallback_session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = isMarcusAudio
      ? `${origin}${marcusRoot}/welcome1?session_id=${sid}&declined=true`
      : isUpsell2
      ? `${origin}${upsellBase}/welcome2?session_id=${sid}&declined=true`
      : `${origin}${upsellBase}/welcome1?session_id=${sid}&declined=true`;

    const { description } = upsellChargeFields(booking.metadata, upsell.name, isDownsell);
    // Inherit PostHog attribution (distinct id + UTM) off the booking session so a
    // fallback purchase still attributes to her originating link. Reuses the helper the
    // booking + 1-click paths already use.
    const phMeta = posthogMetaFromStripe(booking.metadata);
    // 04: the price arm she booked under, read back off this session by the webhook's hosted-
    // upsell branch so the upsell's revenue lands on that arm. Empty for every other offer.
    const priceTestMeta = priceTestMetaFromStripe(booking.metadata);

    // The fallback charges in the ORIGINAL order's currency and language, read off the
    // booking session (never the live cookie). Mirrors V1's fallback-checkout path.
    const inheritCurrency = booking.currency ?? 'usd';
    const inheritLocale = resolveLocale(booking.metadata?.locale);

    const beMeta: Record<string, string> = {
      product: productKey,
      offer,
      originalSession: sessionId,
      ...(isDownsell ? { type: 'downsell' } : {}),
      ...(email ? { email } : {}),
      ...(firstName ? { firstName } : {}),
      // ⭐ Evelyn VSL (Task 11, spec §7) ONLY — see the matching comment in
      // /upsell/charge above. Undefined on every other be_ offer's booking.
      ...(booking.metadata?.funnel ? { funnel: booking.metadata.funnel } : {}),
      // The order's language, inherited from the booking so the webhook + n8n route this
      // fallback upsell to the same reading flow. Absent on an English order.
      ...localeMetadata(inheritLocale),
    };

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      // Render the hosted page in the original order's language. undefined for English.
      locale: requestStripeLocale(inheritLocale),
      ...(email ? { customer_email: email } : {}),
      line_items: [
        {
          price_data: {
            currency: inheritCurrency,
            product_data: { name: upsell.name },
            unit_amount: amountCents,
          },
          quantity: 1,
        },
      ],
      // Physical items collect a shipping address on the hosted page; the manual shipper
      // reads it off the Stripe payment (same as the 1-click path's shipping). The 08 audio
      // is DIGITAL — no address, so it is skipped for that product. 09 ships worldwide
      // (Joel, 2026-09-16), so the physical branch uses the full country list — the same one
      // the 09 booking checkout uses.
      ...(isMarcusAudio
        ? {}
        : {
            shipping_address_collection: {
              allowed_countries: STRIPE_ALLOWED_COUNTRIES as StripeAllowedCountry[],
            },
          }),
      success_url: successUrl,
      cancel_url: cancelUrl,
      payment_intent_data: { description, metadata: beMeta },
      // ⛔ `be_` product → unknown to every V1 webhook branch. 🔴 NEVER trackdeskClickId.
      metadata: { app: 'the-seer-within', ...beMeta, ...phMeta, ...priceTestMeta },
    });

    if (!session.url) {
      logger.error('backend/upsell/fallback-checkout: Stripe returned no url', { offer, productKey });
      return res.status(502).json({ error: 'Checkout could not be started. Please try again.' });
    }
    return res.json({ url: session.url });
  } catch (err) {
    logger.error('backend/upsell/fallback-checkout failed:', err);
    return res.status(500).json({ error: 'Checkout failed' });
  }
});

// The shipping address for a 1-click upsell, collected AFTER the charge (like V1's
// flow). We stamp it onto the PaymentIntent so the manual shipper reads it straight
// off the Stripe payment — no DB table, no n8n. Non-fatal: she has already paid, so
// a save failure returns success:false but the client still completes; the address
// can be chased. Verifies the PI is a `be_` order before touching it.
router.post('/upsell/shipping', async (req: Request, res: Response) => {
  const paymentIntentId =
    typeof req.body?.paymentIntentId === 'string' ? req.body.paymentIntentId : '';
  const a = req.body?.address;
  if (!paymentIntentId || !a || typeof a !== 'object' || typeof a.line1 !== 'string') {
    return res.status(400).json({ error: 'Missing paymentIntentId or address' });
  }

  const stripe = getStripe();
  if (!stripe) return res.status(503).json({ error: 'Temporarily unavailable.' });

  try {
    const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (!pi.metadata?.product?.startsWith('be_')) {
      return res.status(404).json({ error: 'not a backend order' });
    }

    await stripe.paymentIntents.update(paymentIntentId, {
      shipping: {
        name: String(a.name || '').slice(0, 200),
        address: {
          line1: String(a.line1).slice(0, 200),
          ...(a.line2 ? { line2: String(a.line2).slice(0, 200) } : {}),
          city: String(a.city || '').slice(0, 100),
          state: String(a.state || '').slice(0, 100),
          postal_code: String(a.postal || '').slice(0, 20),
          // Stripe wants ISO alpha-2. Include only when it looks like one, so a full
          // country name never rejects the whole update and loses the address.
          ...(typeof a.country === 'string' && a.country.trim().length === 2
            ? { country: a.country.trim().toUpperCase() }
            : {}),
        },
      },
    });

    return res.json({ success: true });
  } catch (err) {
    logger.error('backend/upsell/shipping failed (buyer paid; address can be chased)', {
      pi: paymentIntentId,
      err: err instanceof Error ? err.message : String(err),
    });
    return res.json({ success: false });
  }
});

// ── 08 · the editions the booking page sells ─────────────────────────────────────
// An edition is one named spread (server/lib/be08Editions.ts). The booking page at
// /marcus/reading/:editionId renders the turned cards, the face-down positions and the
// edition's own booking copy from this — nothing else.
//
// ⛔ `publicEdition` is a WHITELIST. `freeEmailText` (the daily letter's body) and any
//    future field the page does not render stay server-side. The face-up cards get their
//    name from BE_08_DECK so the client never carries a deck; `image` is the asset id the
//    client resolves through marcusAsset().

const BE_08_DECK_BY_ID = new Map(BE_08_DECK.map((card) => [card.id, card]));

/** Only the id shape a booking URL can carry — the same alphabet the edition ids use. */
const BE_08_EDITION_ID = /^[a-z0-9][a-z0-9-]{0,99}$/;

function publicEdition(edition: Be08Edition) {
  return {
    id: edition.id,
    version: edition.version,
    slug: edition.slug,
    question: edition.question,
    theme: edition.theme,
    spread: edition.spread,
    positions: edition.positions.map((p) => {
      const card = p.fixedCard ? BE_08_DECK_BY_ID.get(p.fixedCard.cardId) : undefined;
      return {
        id: p.id,
        number: p.number,
        label: p.label,
        visibility: p.visibility,
        ...(p.visibility === 'free' && p.fixedCard
          ? {
              card: {
                id: p.fixedCard.cardId,
                name: card?.name ?? p.fixedCard.cardId,
                image: p.fixedCard.cardId,
              },
            }
          : {}),
      };
    }),
    bookingCopy: edition.bookingCopy ?? null,
  };
}

router.get('/marcus/editions', async (_req: Request, res: Response) => {
  try {
    const editions = await listPublishedBe08Editions();
    return res.json({ editions: editions.map(publicEdition) });
  } catch (err) {
    logger.error('backend/marcus/editions failed:', err);
    return res.status(500).json({ error: 'Please try again.' });
  }
});

router.get('/marcus/editions/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id || '');
    if (!BE_08_EDITION_ID.test(id)) return res.status(404).json({ error: 'Edition not found.' });
    const edition = await getBe08Edition(id);
    if (!edition) return res.status(404).json({ error: 'Edition not found.' });
    return res.json({ edition: publicEdition(edition) });
  } catch (err) {
    logger.error('backend/marcus/editions/:id failed:', err);
    return res.status(500).json({ error: 'Please try again.' });
  }
});

// ── The price-tested offer (04) · her arm's price, for the booking page to PRINT ─────
// GET /api/backend/offers/tea-reading/price?subject=<visitorId> → { offer, arm, cents, label, preview? }
//
// The page shows this price and posts `arm` back to /checkout as `quotedArm`. Checkout
// re-resolves her arm itself (resolveBe04Price), so nothing this route answers can change what
// she is charged. This call is also where she is ENROLLED: an exposure is logged when the
// `be_04_price_2026` test is running. Draft (as shipped), paused or any failure ⇒ arm A, $35.
// `no-store`: a cached arm is a wrong price the moment the test starts or stops.
//
// `?arm=A|B` is a PREVIEW aid — display only, honoured only while the offer is NOT open for
// money (`readyForMoney: false`), flagged `preview: true`, and it enrols nobody.
// ⛔ Checkout never reads it: a previewed arm-B page is charged the server's own arm.
router.get('/offers/:offer/price', async (req: Request, res: Response) => {
  const key = String(req.params.offer || '');
  if (!isBackendOfferKey(key)) return res.status(404).json({ error: 'That offer does not exist.' });
  if (key !== 'tea-reading') return res.status(404).json({ error: 'That offer has no price test.' });
  const offer = BACKEND_OFFER_CATALOG[key];

  res.set('Cache-Control', 'no-store');
  const rawArm = typeof req.query.arm === 'string' ? req.query.arm.trim().toUpperCase() : '';
  if (!offer.readyForMoney && isTeaReadingPriceArm(rawArm)) {
    const cents = TEA_READING_PRICE_ARMS[rawArm];
    return res.json({ offer: offer.key, arm: rawArm, cents, label: priceLabel(cents), preview: true });
  }

  const subject = typeof req.query.subject === 'string' ? req.query.subject : null;
  const price = await resolveBe04Price(subject);
  return res.json({ offer: offer.key, arm: price.arm, cents: price.cents, label: priceLabel(price.cents) });
});

router.post('/checkout', async (req: Request, res: Response) => {
  try {
    const stripe = getStripe();
    if (!stripe) {
      logger.error('backend/checkout: Stripe is not configured');
      return res.status(503).json({ error: 'Checkout is temporarily unavailable.' });
    }

    const offerKey = req.body?.offer;
    if (!isBackendOfferKey(offerKey)) {
      return res.status(404).json({ error: 'That offer does not exist.' });
    }

    const treatment: BookingTreatment = isBookingTreatment(req.body?.treatment)
      ? req.body.treatment
      : 'page';

    // ── 08's edition ─────────────────────────────────────────────────────────────────
    // She books an EDITION (one named spread). The id comes from the booking URL; the
    // VERSION is pinned here from the row we resolved — never from the browser — so a
    // re-cut edition published between her page load and her payment cannot change what
    // she was sold. Unknown, unpublished or missing → refused before Stripe is touched.
    let edition: Be08Edition | null = null;
    if (offerKey === 'marcus-reading') {
      const rawEdition = typeof req.body?.editionId === 'string' ? req.body.editionId.trim() : '';
      edition = BE_08_EDITION_ID.test(rawEdition) ? await getBe08Edition(rawEdition) : null;
      if (!edition) {
        logger.info('backend/checkout: refused', { offer: offerKey, code: 'edition_unknown' });
        return res.status(400).json({ error: 'Choose a valid reading.', code: 'edition_unknown' });
      }
    }

    // ── 08's three personal fields ────────────────────────────────────────────────────
    // D5 as amended 2026-09-14: the booking page collects what Marcus needs before he can
    // read her — the first name he uses, her full birth name and her date of birth — and
    // POSTs them here. They are parked on be_order_intake (below) and NEVER on Stripe
    // metadata (PII). The date arrives as YYYY-MM-DD from the three boxes; it still goes
    // through the be08Birth parser so the calendar + age rules apply here, before money.
    // Missing or unusable → 400 with a plain message, before Stripe is touched.
    // ⚠ A non-ASCII birth name is NOT refused — the lens stage routes it to support.
    let be08Person: { displayFirstName: string; fullBirthName: string; dateOfBirth: string } | null = null;
    if (offerKey === 'marcus-reading') {
      const trimmed = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
      const displayFirstName = trimmed(req.body?.displayFirstName).slice(0, 60);
      const fullBirthName = trimmed(req.body?.fullBirthName).slice(0, 200);
      const dobRaw = trimmed(req.body?.dateOfBirth);
      const refuse = (code: string, error: string) => {
        logger.info('backend/checkout: refused', { offer: offerKey, code });
        return res.status(400).json({ error, code });
      };
      if (!displayFirstName) return refuse('first_name_missing', 'Please enter your first name.');
      if (!fullBirthName) return refuse('birth_name_missing', 'Please enter your first and last name as it is on your birth certificate.');
      if (!dobRaw) return refuse('dob_missing', 'Please enter your date of birth.');
      const dob = parseDateOfBirth(dobRaw);
      if (!dob.ok) return refuse('dob_invalid', 'That is not a real date of birth, so please look at the month, day and year again.');
      be08Person = { displayFirstName, fullBirthName, dateOfBirth: dob.iso };
    }

    // ── 11's (and 12's) two personal fields ──────────────────────────────────────────────────────
    // Her full birth name and date of birth, from the booking page. Same rules and same words
    // as 08's above, plus two: the name must have two parts (11-C1's first error), and she
    // must be 18, as the terms say and as 10 refuses. Parked on be_order_intake below, NEVER on
    // Stripe metadata. Her first name is not here: it is the letter's ?fn=, with no field.
    // 12 Lucky Numbers and 14 The Twelve Words take the same two fields under the same rules (takesBirthIntake).
    let be11Person: { fullBirthName: string; dateOfBirth: string } | null = null;
    if (takesBirthIntake(offerKey)) {
      const trimmed = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
      const fullBirthName = trimmed(req.body?.fullBirthName).slice(0, 200);
      const dobRaw = trimmed(req.body?.dateOfBirth);
      const refuse = (code: string, error: string) => {
        logger.info('backend/checkout: refused', { offer: offerKey, code });
        return res.status(400).json({ error, code });
      };
      const NAME_ERROR = 'Please enter your first and last name as it is on your birth certificate.';
      if (!fullBirthName) return refuse('birth_name_missing', NAME_ERROR);
      if (!/\S\s+\S/.test(fullBirthName)) return refuse('birth_name_invalid', NAME_ERROR);
      if (!dobRaw) return refuse('dob_missing', 'Please enter your date of birth.');
      const dob = parseDateOfBirth(dobRaw);
      const UNDER_18 = 'You need to be 18 or over to book this reading.';
      if (!dob.ok && dob.reason === 'too_young') return refuse('dob_underage', UNDER_18);
      if (!dob.ok) {
        return refuse('dob_invalid', 'That is not a real date of birth, so please look at the month, day and year again.');
      }
      if (!isAdultISODate(dob.iso)) return refuse('dob_underage', UNDER_18);
      be11Person = { fullBirthName, dateOfBirth: dob.iso };
    }

    // The pay-what-you-want amount, in cents, as the screen computed it. Absent and
    // ignored on a fixed-price offer. ⚠ Absent must stay absent — `Number(null)` is 0,
    // which would come back as "give a little more" instead of "tell us the amount".
    const rawAmount = req.body?.amountCents;
    const amountCents =
      rawAmount === null || rawAmount === undefined || rawAmount === ''
        ? null
        : Number(rawAmount);

    // ── 04's price arm ───────────────────────────────────────────────────────────────
    // RE-RESOLVED here, on the server, for the same visitor subject the price endpoint saw
    // (the browser posts it as `expSubject`). ⛔ Never a price from the request: `quotedArm`
    // below only proves the page printed this arm. Draft / paused / any failure ⇒ A, $35.
    const be04Price = offerKey === 'tea-reading' ? await resolveBe04Price(req.body?.expSubject) : null;

    const chargeReq = {
      offer: offerKey,
      bump: req.body?.bump === true,
      amountCents: amountCents !== null && Number.isFinite(amountCents) ? amountCents : null,
      // ⛔ A tier KEY, never a tier price. `resolveBackendCharge` validates it against the
      //    catalog and looks the cents up server-side; an unknown rung is refused outright.
      tier: req.body?.tier,
      // ⛔ 04 only: the SERVER's arm price, honoured only if it is in the catalog's closed
      //    `testCents` set. Undefined (and ignored) for every other offer.
      ...(be04Price ? { armCents: be04Price.cents } : {}),
    };
    let charge = resolveBackendCharge(chargeReq);

    // 🔬 TEST-MODE gate (HANDOVER §3 Step 6): if the ONLY reason the offer was refused is
    // that it is not yet open for money (`not_ready`), and the dev-only test-mode gate is
    // open (env var on + non-prod + a Stripe TEST key), price it anyway with the SAME
    // pure rules — so its end-to-end walk can be proved on test cards. Every OTHER refusal
    // (unknown offer, bad amount/tier, bump on a bumpless offer) still stands. This lifts
    // nothing in production and nothing on a live key.
    if (!charge.ok && charge.code === 'not_ready' && backendCheckoutTestModeOpen()) {
      logger.warn('backend/checkout: TEST-MODE gate opened a not-ready offer', { offer: offerKey });
      charge = priceBackendOffer(BACKEND_OFFER_CATALOG[offerKey], chargeReq);
    }

    if (!charge.ok) {
      // 400 with her own message — a checkout that silently does nothing is worse than
      // one that says what to change. ⛔ The floor message never names the floor.
      if (charge.code === 'not_ready') {
        // Somebody has a live booking screen pointed at an offer that cannot be
        // fulfilled. That is a wiring mistake, not a buyer mistake — say so loudly.
        logger.warn('backend/checkout: offer is not open for money yet', { offer: offerKey });
      } else {
        logger.info('backend/checkout: refused', { offer: offerKey, code: charge.code });
      }
      return res.status(400).json({ error: charge.message, code: charge.code });
    }

    const { offer } = charge;

    // 04: the arm her page PRINTED must be the arm the server charges. They differ when the
    // test was started, paused or re-weighted while her page was open, on a `?arm=` preview,
    // or when a page sent no arm at all. 409, not 400: her request was fine when the page made
    // it. `current` is the server's price, so the page shows it and asks her to press again —
    // ⛔ nobody is ever charged a price she was not shown. Before the cup draw: a refusal draws nothing.
    if (be04Price && req.body?.quotedArm !== be04Price.arm) {
      logger.info('backend/checkout: refused — the page printed another price arm', {
        offer: offer.key,
        code: 'price_changed',
        quotedArm: typeof req.body?.quotedArm === 'string' ? req.body.quotedArm.slice(0, 8) : null,
        arm: be04Price.arm,
      });
      return res.status(409).json({
        error: 'The price has changed since this page was opened. Please check it and press the button again.',
        code: 'price_changed',
        current: { arm: be04Price.arm, cents: charge.readingCents, label: priceLabel(charge.readingCents) },
      });
    }

    // ── 04's cup ─────────────────────────────────────────────────────────────────────
    // DRAWN here, uniformly at random — she does not pick (operator 2026-10-11). It decides
    // which of three readings she is sent. ⛔ `req.body.cup` is IGNORED: an old cached booking
    // page may still send one, so it is accepted (never a 400) and never read. Short and
    // fixed-shape, so it rides Stripe metadata — which is where the delivery job reads it back
    // (server/lib/be04Delivery.ts; no intake column).
    const teaCup = offer.key === 'tea-reading' ? drawTeaCup() : null;

    // 08: what Marcus calls her is the booking form's first-name box, not a letter ?fn=.
    const rawName = be08Person
      ? be08Person.displayFirstName
      : typeof req.body?.firstName === 'string' ? req.body.firstName : '';
    const firstName = rawName.trim().slice(0, MAX_FIRST_NAME);

    // ── Evelyn VSL's intake (soulmate-initials, 10) ─────────────────────────────────
    // Spec §5: her date of birth and first name are PII and NEVER ride Stripe metadata —
    // they are parked on be_order_intake only (below). dateOfBirth is REQUIRED here (a
    // real YYYY-MM-DD, 18+) because the reading is read from it; stone is OPTIONAL — the
    // funnel tolerates a stone-less checkout ("your stone") so a present-but-invalid stone
    // is refused, but an absent one is not. Refused before Stripe is touched.
    const dateOfBirth = typeof req.body?.dateOfBirth === 'string' ? req.body.dateOfBirth.trim() : undefined;
    const rawStone = req.body?.stone;
    const stone = typeof rawStone === 'string' && rawStone ? rawStone : undefined;
    const email = typeof req.body?.email === 'string' && req.body.email.trim() ? req.body.email.trim().slice(0, 200) : undefined;
    // ⛔ 10's own: its stone, its `funnel` key and this refusal. 11 is `piiOutOfStripe` too, but
    //    checks its fields above, and `funnel: 'evelyn_vsl'` on a session fires a Meta Purchase.
    const isEvelynVsl = offer.key === 'soulmate-initials';
    if (isEvelynVsl) {
      if (!isAdultISODate(dateOfBirth)) {
        logger.info('backend/checkout: refused', { offer: offerKey, code: 'invalid_intake' });
        return res.status(400).json({ error: 'invalid_intake' });
      }
      if (stone !== undefined && !isStone(stone)) {
        logger.info('backend/checkout: refused', { offer: offerKey, code: 'invalid_intake' });
        return res.status(400).json({ error: 'invalid_intake' });
      }
    }

    // The sales letter's ?c=, as the booking screen read it. Each backend letter's CTAs use
    // their own range (02-E2/v1: 1..6, 02-E3/v2: 21..26), so fulfilment can tell WHICH letter
    // she bought from and pay that letter's promises. ⛔ Digits only, and absent stays absent —
    // n8n treats a missing `c` as letter 1, which every buyer has read.
    const rawCode = typeof req.body?.letterCode === 'string' ? req.body.letterCode.trim() : '';
    const letterCode = /^\d{1,4}$/.test(rawCode) ? rawCode : '';

    // ── 07's intake ────────────────────────────────────────────────────────────────
    // ⛔ HER QUESTIONS CANNOT RIDE STRIPE METADATA. A metadata value caps at 500
    //    characters and Stripe truncates silently, so a long question would arrive cut in
    //    half and be read out as if it were what she asked. They go to `be_order_intake`
    //    below; only the short, fixed-shape fields go on the session.
    const str = (v: unknown, max: number) =>
      typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null;
    // ⛔ Must be a FULL registry key. A short slug (`undertow` for `the-undertow`) makes
    //    the fulfilment guard fail silently, which is why the shape is checked here.
    //    ⚠ Membership in the registry is NOT checked — the registry is a build-script
    //    JSON outside the server's tree. Add that check before `readyForMoney` is flipped.
    const rawSpread = str(req.body?.spreadKey, 100);
    const spreadKey = rawSpread && /^[a-z0-9][a-z0-9-]*$/.test(rawSpread) ? rawSpread : null;
    const rawDate = str(req.body?.drawDate, 10);
    const drawDate = rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : null;
    const topic = ['love', 'money'].includes(String(req.body?.topic)) ? String(req.body.topic) : null;
    // ⛔ No cap she can hit. This is the column's entire reason for existing.
    const question = str(req.body?.question, 4000);
    const question2 = str(req.body?.question2, 4000);
    const question3 = str(req.body?.question3, 4000);

    const origin = baseUrl(req);
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      // Render Stripe's hosted page in the order's language. undefined for English
      // (Stripe auto-detects, exactly as today); "fr" for a French order.
      locale: requestStripeLocale(),
      // Physical offers (06+) collect a mailing address on Stripe's own checkout
      // page, after the commitment ladder. Stripe stamps it onto the session /
      // PaymentIntent — the record fulfilment ships from. Digital offers (02, 03)
      // skip this and collect only the email. 06 matches the countries the funnel's
      // Manifestation Bracelet already ships to (ShippingForm.tsx); 09 ships worldwide
      // (its catalog `shippingCountries`).
      ...(offer.collectsShipping
        ? { shipping_address_collection: { allowed_countries: shippingCountriesFor(offer) } }
        : {}),
      // Generic: an offer may ask short, NON-personal questions on Stripe's own page. All
      // required, all free text. ⛔ Keys are read back by the webhook — see the catalog.
      // No live offer uses this today (08 moved its three personal fields onto the booking
      // page, 2026-09-14 — Stripe forbids personal data in custom fields).
      ...(offer.checkoutCustomFields?.length
        ? {
            custom_fields: offer.checkoutCustomFields.map((f) => ({
              key: f.key,
              label: { type: 'custom' as const, custom: f.label },
              type: 'text' as const,
              optional: false,
              text: {
                maximum_length: f.maxLength,
                ...(f.minLength ? { minimum_length: f.minLength } : {}),
              },
            })),
          }
        : {}),
      // Prefill the email the booking page already collected, so she doesn't retype
      // it on Stripe's page. Only funnels that collect email before checkout (e.g. the
      // Evelyn VSL pop-up) send it; offers that don't pass nothing here and are
      // unchanged. Compatible with customer_creation (unlike `customer`).
      ...(email ? { customer_email: email } : {}),
      // Create a Customer and save the card for OFF-SESSION reuse, exactly as V1's
      // main checkout does — this is what lets the post-purchase upsells charge in
      // one click.
      customer_creation: 'always',
      line_items: charge.lines.map((line) => ({
        price_data: {
          currency: requestCurrency(),
          product_data: line.description
            ? { name: line.name, description: line.description }
            : { name: line.name },
          // The price the SERVER decided, from the catalog. Never from the request.
          unit_amount: line.amountCents,
        },
        quantity: 1,
      })),
      // Digital deliverable — no address to collect. Stripe still collects the email,
      // which is the one field fulfilment cannot do without.
      //
      // If the offer has an upsell chain, land her on Upsell 1 with `?session_id=`
      // (the param the upsell + thank-you pages read) — she then flows welcome1 →
      // welcome2 → success. Otherwise straight to the receipt.
      success_url: offer.upsellEntryPath
        ? `${origin}${offer.upsellEntryPath}?session_id={CHECKOUT_SESSION_ID}`
        : `${origin}${offer.successPath}?s={CHECKOUT_SESSION_ID}`,
      // ⚠ Back to the treatment she came from, with the door the booking copy expects.
      // Its resume copy is written for exactly this round-trip, and says that nothing
      // has been taken — which is her live question at that moment.
      // 08's booking page is edition-scoped, and the catalog's static path cannot carry
      // the id — so an edition cancel goes back to the edition she was on, not the root.
      cancel_url: edition
        ? `${origin}${offer.bookingPath[treatment]}/${encodeURIComponent(edition.id)}?cancelled=1`
        : `${origin}${offer.bookingPath[treatment]}?cancelled=1`,
      metadata: {
        app: 'the-seer-within',
        // ⛔ Deliberately NOT one of the funnel's product names — see the header.
        product: offer.stripeProduct,
        offer: offer.key,
        treatment,
        readingCents: String(charge.readingCents),
        bump: charge.bumpPurchased ? '1' : '0',
        // ⛔ The bump's own code. n8n exact-matches this to decide what to fulfil, so a
        // reused code sends her the wrong thing. Absent entirely when she declined.
        ...(charge.bumpPurchased && offer.bump ? { bumpProduct: offer.bump.productKey } : {}),
        // ⛔ PII OUT OF STRIPE (Evelyn VSL / soulmate-initials): firstName and dateOfBirth
        // NEVER ride this metadata for a `piiOutOfStripe` offer — they live on
        // be_order_intake only. funnel + stone are short, fixed-shape and safe here.
        ...(isEvelynVsl
          ? { funnel: 'evelyn_vsl', ...(stone ? { stone } : {}) }
          : firstName && !offer.piiOutOfStripe
            ? { firstName }
            : {}),
        // Which sales letter she bought from — read by the fulfilment workflow's draw node.
        ...(letterCode ? { c: letterCode } : {}),
        // The booking-treatment A/B visitor subject, echoed back on the webhook so the
        // purchase can be attributed to the arm she saw. ⚠ Not a funnel product key —
        // nothing keys behaviour on it; it is read only by logBeBookingConversion.
        ...(typeof req.body?.expSubject === 'string' && req.body.expSubject
          ? { expSubject: req.body.expSubject.slice(0, 64) }
          : {}),
        // PostHog attribution — distinct id + link UTM, read back by the webhook's
        // BE revenue event. NOT a product/behaviour key; nothing branches on these.
        ...posthogMetaFromBody(req.body),

        // ⭐ Short and fixed-shape, so they are safe on metadata and give the webhook a
        //    backstop if the intake table write failed. ⛔ The questions are NOT here.
        ...(charge.tier ? { tier: charge.tier } : {}),
        ...(spreadKey ? { spreadKey } : {}),
        ...(drawDate ? { drawDate } : {}),
        ...(topic ? { topic } : {}),
        // 08: the edition she booked, pinned to the version the SERVER resolved. Short and
        // fixed-shape; a backstop for the intake row. ⛔ Her birth name and birth date are
        // NOT here (PII) — they live on be_order_intake only.
        ...(edition ? { editionId: edition.id, editionVersion: String(edition.version) } : {}),
        // 04: the price experiment and the arm the SERVER charged ('A' $35 / 'B' $45) — read by
        // the webhook (conversions + PostHog `price_arm`) and copied onto every upsell charge —
        // and her cup: the delivery job sends the reading named by `cup`; `cupDrawn: '1'` says
        // the server drew it (no pick).
        ...(be04Price ? { priceExp: be04Price.key, priceArm: be04Price.arm } : {}),
        ...(teaCup ? { cup: teaCup, cupDrawn: '1' } : {}),
        // The order's language. `{ locale: 'fr-FR' }` on a non-English order; ABSENT on
        // an English one (localeMetadata), so English orders keep exactly the keys they
        // have today. n8n's Stripe router reads it to send the order to that language's
        // reading flow (the English flow matches on `product`, which never changes).
        ...localeMetadata(),
      },
      payment_intent_data: {
        // The Stripe Dashboard's Description column, prefixed `BE <nn>` so a backend
        // order is unmistakable among the six V1 funnels. The bump is named here too
        // so a two-product order reads at a glance instead of only by amount. NOT
        // customer-facing: the line items above are what her receipt shows.
        description: backendOrderDescriptor(offer.key, charge.bumpPurchased),
        // Save the card against the new Customer so the 1-click upsell can charge it
        // off-session. Same setting V1's main checkout uses (server/routes.ts).
        setup_future_usage: 'off_session',
        metadata: {
          product: offer.stripeProduct,
          offer: offer.key,
          // Mirror the session's language onto the PI so a webhook reading either the
          // session or the payment intent routes correctly. Absent on English.
          ...localeMetadata(),
        },
      },
    });

    if (!session.url) {
      // The soulmate upsell once shipped a catch that returned no url and trapped the
      // buyer on a dead button. Fail loudly instead.
      logger.error('backend/checkout: Stripe returned a session with no url', {
        offer: offer.key,
      });
      return res.status(502).json({ error: 'Checkout could not be started. Please try again.' });
    }

    // ⛔ AFTER the session, because the session id is the key. Non-fatal: a failure here
    //    must not deny a checkout to a woman who is ready to pay — it costs a 409 at
    //    fulfilment, which a human can fix, instead of a lost sale, which nobody can.
    if (question || spreadKey || charge.tier || edition || offer.piiOutOfStripe) {
      await saveOrderIntake({
        stripeSessionId: session.id,
        offer: offer.key,
        spreadKey,
        drawDate,
        tier: charge.tier ?? null,
        topic,
        question,
        question2,
        question3,
        // 08 (D5 as amended 2026-09-14): the edition, the bump flag AND the three personal
        // fields the booking page collected. The webhook reads these first and falls back
        // to Stripe's custom_fields only for sessions created before the change.
        ...(edition
          ? { editionId: edition.id, editionVersion: edition.version, speedBump: charge.bumpPurchased }
          : {}),
        ...(be08Person ? be08Person : {}),
        // Evelyn VSL (soulmate-initials, 10): her stone, DOB, first name and email —
        // never on Stripe metadata (PII). Spec §5.
        ...(isEvelynVsl
          ? { stone: stone ?? null, dateOfBirth: dateOfBirth ?? null, firstName: firstName ?? null, email: email ?? null }
          : {}),
        // 11: her birth name and date, validated above, and the letter's first name. Never on
        // Stripe metadata (PII). ⛔ Never `req.body.dateOfBirth`: only the parsed one.
        ...(be11Person ? { ...be11Person, firstName: firstName || null } : {}),
      });
    }

    logger.info('backend/checkout: session created', {
      offer: offer.key,
      treatment,
      readingCents: charge.readingCents,
      bump: charge.bumpPurchased,
      totalCents: charge.totalCents,
      session: session.id,
      ...(charge.tier ? { tier: charge.tier, spreadKey, drawDate } : {}),
      ...(edition ? { editionId: edition.id, editionVersion: edition.version } : {}),
      ...(be04Price ? { priceArm: be04Price.arm, priceEnrolled: be04Price.enrolled } : {}),
      ...(teaCup ? { cup: teaCup } : {}),
    });

    return res.json({ url: session.url });
  } catch (err) {
    logger.error('backend/checkout failed:', err);
    return res.status(500).json({ error: 'Checkout could not be started. Please try again.' });
  }
});

/**
 * Order lookup for the thank-you page.
 *
 * The webhook is authoritative — it writes the row and puts her on the customer list.
 * But her redirect frequently beats the webhook, so if the row isn't there yet we
 * retrieve the session from Stripe and record it ourselves. The write is an idempotent
 * upsert keyed on stripe_session_id, so whichever lands first there is exactly one row.
 *
 * ⚡ It also RETRIES the customer-list write when the webhook's attempt failed. That
 * write is her thank-you email; this is the one moment a buyer it failed for is standing
 * in front of us again, and the retry costs nothing (AWeber upserts).
 *
 * `payment_status` is verified against Stripe rather than trusted — a session id in a
 * query string proves nothing.
 *
 * `?offer=<key>` (optional): the receipt names the offer it renders. When present, an
 * order or session belonging to any OTHER offer is a 404 and no work is done for it, so
 * one offer's success page can never render — or retry writes for — another offer's order.
 * Without the param the lookup behaves exactly as before.
 *
 * PHYSICAL offers (collectsShipping): the lookup also makes sure the parcel is on record
 * (be_shipments) and its operator alert went — even when the be_orders write failed — and
 * the receipt carries the shipping address. Digital receipts are unchanged.
 */
// Offer 11's receipt → Evelyn's 15 free minutes. Same job as /api/luna-ty/handoff, for a be_orders
// buyer: the email comes from the paid order, never the client. A POST, and not a field on the
// order lookup below, because this mints a login token and that lookup is polled.
router.post('/unsent-letter/gift-handoff', async (req: Request, res: Response) => {
  try {
    const sessionId = req.body?.sessionId;
    if (!sessionId || typeof sessionId !== 'string') {
      return res.status(400).json({ error: 'Missing sessionId' });
    }
    const handoff = await resolveUnsentLetterTyHandoff(await getBeOrderBySession(sessionId));
    if (!handoff) return res.status(404).json({ error: 'Order not found' });
    return res.json(handoff);
  } catch (err: any) {
    logger.error('Unsent Letter gift handoff error', { error: err?.message });
    return res.status(500).json({ error: 'Failed to build the handoff' });
  }
});

// Offer 12's receipt → Evelyn's 15 free minutes (operator 2026-11-03). 11's handoff, for a paid
// lucky-numbers order only.
router.post('/lucky-numbers/gift-handoff', async (req: Request, res: Response) => {
  try {
    const sessionId = req.body?.sessionId;
    if (!sessionId || typeof sessionId !== 'string') {
      return res.status(400).json({ error: 'Missing sessionId' });
    }
    const handoff = await resolveLuckyNumbersTyHandoff(await getBeOrderBySession(sessionId));
    if (!handoff) return res.status(404).json({ error: 'Order not found' });
    return res.json(handoff);
  } catch (err: any) {
    logger.error('Lucky Numbers gift handoff error', { error: err?.message });
    return res.status(500).json({ error: 'Failed to build the handoff' });
  }
});

// Offer 14's receipt → Evelyn's 15 free minutes (Joel 2026-12-26). 12's handoff, for a paid
// twelve-words order only.
router.post('/twelve-words/gift-handoff', async (req: Request, res: Response) => {
  try {
    const sessionId = req.body?.sessionId;
    if (!sessionId || typeof sessionId !== 'string') {
      return res.status(400).json({ error: 'Missing sessionId' });
    }
    const handoff = await resolveTwelveWordsTyHandoff(await getBeOrderBySession(sessionId));
    if (!handoff) return res.status(404).json({ error: 'Order not found' });
    return res.json(handoff);
  } catch (err: any) {
    logger.error('Twelve Words gift handoff error', { error: err?.message });
    return res.status(500).json({ error: 'Failed to build the handoff' });
  }
});

router.get('/order/:sessionId', async (req: Request, res: Response) => {
  try {
    const sessionId = String(req.params.sessionId || '');
    if (!sessionId.startsWith('cs_')) {
      return res.status(400).json({ error: 'Invalid session.' });
    }

    const expectedOffer = typeof req.query.offer === 'string' ? req.query.offer : null;
    if (expectedOffer !== null && !isBackendOfferKey(expectedOffer)) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const belongsElsewhere = (offerKey: string | null | undefined) =>
      expectedOffer !== null && offerKey !== expectedOffer;

    const existing = await getBeOrderBySession(sessionId);
    if (existing) {
      if (belongsElsewhere(existing.offer)) {
        return res.status(404).json({ error: 'Order not found.' });
      }
      // The retry write (only acts if the webhook's write failed) must still route a
      // localized order to her language's lists. The be_orders row holds no locale, so
      // read it off the booking session — only when there is a write still to do.
      let retryLocale: LocaleCode | undefined;
      if (!existing.customerListWrittenAt) {
        const stripe = getStripe();
        if (stripe) {
          retryLocale = await stripe.checkout.sessions
            .retrieve(sessionId)
            .then((s) => resolveLocale(s.metadata?.locale))
            .catch(() => undefined);
        }
      }
      const row = await writeToCustomerList(existing, undefined, retryLocale);
      const shipment = collectsShipping(row.offer)
        ? await ensureBackendShipment({
            sessionId,
            offerKey: row.offer,
            beOrderId: row.id,
            retrieveSession: async () => (await getStripe()?.checkout.sessions.retrieve(sessionId)) ?? null,
          })
        : null;
      return res.json({ order: await publicOrder(row, shipment) });
    }

    const stripe = getStripe();
    if (!stripe) return res.status(503).json({ error: 'Unavailable.' });

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== 'paid') {
      return res.status(402).json({ error: 'This order has not been paid.' });
    }
    if (!session.metadata?.product?.startsWith('be_')) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const sessionOffer = backendOfferForStripeProduct(session.metadata.product)?.key ?? null;
    if (belongsElsewhere(sessionOffer)) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const recorded = await recordBackendOrder(session);

    // ⭐ Independent of `recorded`: a parcel that was paid for is recorded (and the
    //    operator told) even when the be_orders write failed. The receipt still answers
    //    exactly as before below.
    const shipment =
      sessionOffer && collectsShipping(sessionOffer)
        ? await ensureBackendShipment({
            sessionId,
            offerKey: sessionOffer,
            beOrderId: recorded?.id ?? null,
            session,
          })
        : null;

    if (!recorded) return res.status(404).json({ error: 'Order not found.' });

    return res.json({ order: await publicOrder(recorded, shipment) });
  } catch (err) {
    logger.error('backend/order lookup failed:', err);
    return res.status(500).json({ error: 'Could not load your order.' });
  }
});

/** Does this offer key name a physical offer (a parcel to post)? */
function collectsShipping(offerKey: string): boolean {
  return isBackendOfferKey(offerKey) && Boolean(BACKEND_OFFER_CATALOG[offerKey].collectsShipping);
}

/** A Date column as ISO, or null. Rows arrive as Date objects from drizzle; a string
 *  (a mocked row, a JSON round-trip) is passed through unchanged. */
function isoOrNull(value: unknown): string | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString();
  return typeof value === 'string' && value ? value : null;
}

/**
 * Only what the thank-you screens need. No payment ids, no internal columns.
 *
 * Shared by every offer's receipt (02/03/06) and by 08's bridge + receipt
 * (client/src/pages/marcus/). The 08 fields are additive: `edition` resolves only for
 * `marcus-reading`, everything else gets `null` there. ⛔ Never add the lens card, the
 * birth name, the date of birth, `fulfilmentNote` or any Stripe id to this shape — it
 * is readable by anyone holding the session id.
 *
 * PHYSICAL offers only (06, 09): `shipping` — the address as ONE newline-separated string,
 * the shape 06's thank-you page already types and renders — and `shippingAddress`, the
 * same parts structured, plus the parcel's status. ⚠ That is her address, readable by
 * whoever holds the session id; no phone, email or Stripe id rides with it. Both keys are
 * ABSENT on a digital offer's receipt, so 02/03/07/08 receipts are unchanged.
 *
 * 04: nothing extra. ⛔ Her drawn cup is NOT on the receipt — the reading itself is the reveal
 * (operator 2026-10-11), and this shape is readable by anyone holding the session id. The
 * receipt adds a one-line P.S. when `bumpPurchased` is true (the Double Turning — intangible,
 * nothing to link).
 */
async function publicOrder(
  row: Awaited<ReturnType<typeof getBeOrderBySession>>,
  shipment: BeShipment | null = null,
) {
  if (!row) return null;

  // 12h with 08's '+ 12-hour delivery' bump, 24h without — the same rule that stamps
  // `due_at` (server/lib/beOrders.ts, prepareBe08). ⛔ 04's Double Turning is NOT a speed bump,
  // so 04 is always TEA_READING_DELIVERY_HOURS. 11's Closing the Door, 12's The Full Year
  // and 14's The Answer are not one either. Every
  // other offer keeps the rule it had.
  const deliveryHours =
    row.offer === 'tea-reading'
      ? TEA_READING_DELIVERY_HOURS
      : row.offer === 'unsent-letter'
        ? UNSENT_LETTER_DELIVERY_HOURS
        : row.offer === 'lucky-numbers'
          ? LUCKY_NUMBERS_DELIVERY_HOURS
          : row.offer === 'twelve-words'
          ? TWELVE_WORDS_DELIVERY_HOURS
          : row.bumpPurchased
          ? 12
          : 24;

  // 08 · the edition she booked, pinned to the version on the order. A lookup failure
  // (table not migrated yet, DB hiccup, retired row) must never break the receipt.
  let edition: { id: string; version: number; slug: string; question: string; theme: string } | null = null;
  if (row.offer === 'marcus-reading' && row.editionId) {
    try {
      const found = await getBe08Edition(row.editionId, row.editionVersion);
      if (found) {
        edition = {
          id: found.id,
          version: found.version,
          slug: found.slug,
          question: found.question,
          theme: found.theme,
        };
      }
    } catch (err) {
      logger.warn('backend/order: 08 edition lookup failed, receipt renders without it', {
        session: row.stripeSessionId,
        editionId: row.editionId,
        err: err instanceof Error ? err.message : String(err),
      });
      edition = null;
    }
  }

  // 08 · the $17 audio recording — a SEPARATE upsell PaymentIntent, linked to this
  // booking by booking_session_id (be_upsell_orders). Read the real entitlement so the
  // receipt itemises what she actually paid; the exact charge wins over the catalog
  // guess. Only 08 sells it; every other offer keeps the honest "not bought". A lookup
  // miss is swallowed inside the helper, so the receipt never breaks on it.
  const audioProductKey = BACKEND_UPSELLS.be_08_marcus_audio?.productKey ?? 'be_08_marcus_audio';
  const audioCatalogCents = BACKEND_UPSELLS.be_08_marcus_audio?.priceCents ?? 1700;
  let audioPaidCents: number | null = null;
  if (row.offer === 'marcus-reading') {
    audioPaidCents = await paidUpsellAmountCents(row.stripeSessionId, audioProductKey);
  }

  return {
    reference: row.stripeSessionId.slice(-8).toUpperCase(),
    offer: row.offer,
    offerNumber: row.offerNumber,
    firstName: row.firstName,
    email: row.email,
    amountCents: row.amountCents,
    bumpPurchased: row.bumpPurchased,
    status: row.status,

    // ── additive (08 bridge + receipt; harmless on 02/03/06) ──────────────────────
    readingCents: row.readingCents,
    bumpCents: row.bumpCents,
    bumpProductKey: row.bumpProductKey ?? null,
    deliveryHours,
    dueAt: isoOrNull(row.dueAt),
    deliveredAt: isoOrNull(row.deliveredAt),
    createdAt: isoOrNull(row.createdAt),
    editionId: row.editionId ?? null,
    editionVersion: row.editionVersion ?? null,
    edition,
    // T8: the real entitlement — be_upsell_orders for this booking session, product =
    // the $17 recording. `purchased` is true only when such a row exists; `priceCents`
    // is what she actually paid for it (falling back to the catalog price for the
    // display-only "available" state). Price floor = PARALLEL-PLAN D3 ($17).
    audio: {
      available: false,
      priceCents: audioPaidCents ?? audioCatalogCents,
      purchased: audioPaidCents !== null,
    },

    // ── additive (physical offers only) ───────────────────────────────────────────
    ...(collectsShipping(row.offer) ? publicShipping(shipment) : {}),
  };
}

export default router;
