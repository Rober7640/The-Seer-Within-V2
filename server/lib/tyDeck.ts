// Thank-you page deck (v1_ty_deck_2026): a free Classic Rider-Waite tarot deck, $9.99
// postage, charged 1-tap to the card she just used. Spec:
// docs/superpowers/specs/2026-12-07-v1-ty-deck-2026.md.
//
// A = today's thank-you page (no box), payload {}. B = the deck box, payload {deck: true}.
// The routes in server/routes.ts (GET /api/ty-deck, POST /api/ty-deck/charge) are thin
// wrappers around tyDeckForOrder() and chargeTyDeck() below.
//
// WHO SEES IT — read off HER ORDER ROW and HER STRIPE SESSION on the server, never the
// client:
//   · the Evelyn voucher shows: an /fb order (price_variant carries `_fb`,
//     isEvelynTyConversation — EVELYN_TY_FUNNEL in evelynThankyouGift.ts). The box ends
//     "Your 15 minutes are waiting", true only next to the Evelyn card;
//   · a Stripe order (`cs_…`, not a Payments.AI `txn_…` row);
//   · English and charged in USD (the Stripe session's metadata.locale / currency — the
//     same session the off-session charge reads its currency from);
//   · not already bought — a reload after buying shows the confirmed state instead.
//
// ⛔ Every failure path answers A (no box), and only an enrolled arm is logged.
// ⛔ CHARGE ONCE PER ORDER. 2026-12-03: four live orders were charged twice for an upsell
//    when she came back and pressed Yes again. Three layers here, as on the upsells:
//      1. one request per order at a time (acquireTyDeckTurn);
//      2. an order already stamped bought is answered with its payment id, NOT charged;
//      3. a Stripe idempotency key per order, so even a request that slips past 1 and 2
//         (another server instance, a lost DB write) returns the first charge.

import type Stripe from 'stripe';
import type { Conversation } from '@shared/schema';
import { resolveLocale } from '@shared/locales';
import { assign, hashEmail, type Assignment } from './experiments';
import { isEvelynTyConversation } from './evelynThankyouGift';

export const V1_TY_DECK_EXPERIMENT_KEY = 'v1_ty_deck_2026';
/** experiment_conversions.event for a deck sale (scored by tallyEvent, conversion type 'event'). */
export const TY_DECK_CONVERSION_EVENT = 'ty_deck_purchased';
export const TY_DECK_PRICE_CENTS = 999;
export const TY_DECK_PRODUCT = 'ty_tarot_deck';
export const TY_DECK_DESCRIPTION = 'Classic Rider-Waite Tarot Deck (free, $9.99 postage)';
export const TY_DECK_FUNNEL = 'v1-fb';

/** Which box the deck goes in: the stone's (Upsell 1), the bracelet's (Upsell 2), or its own. */
export type TyDeckShip = 'u1' | 'u2' | 'fe';

export type TyDeckAnswer =
  | { deck: false }
  | { deck: true; ship: TyDeckShip; purchased: boolean };

export const TY_DECK_TODAY: TyDeckAnswer = { deck: false };

// A Stripe checkout session id. Payments.AI orders (`txn_…`) are out for now; they can be
// added later the way chargeUpsell2Pai was.
const STRIPE_ORDER_RE = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;

export function isStripeOrderId(id: unknown): id is string {
  return typeof id === 'string' && STRIPE_ORDER_RE.test(id);
}

export type TyDeckRow = Pick<
  Conversation,
  | 'id'
  | 'email'
  | 'firstName'
  | 'priceVariant'
  | 'paymentGateway'
  | 'stripeSessionId'
  | 'stripeAccount'
  | 'upsellPurchased'
  | 'upsell2Purchased'
  | 'shippingName'
  | 'shippingLine1'
  | 'shippingLine2'
  | 'shippingCity'
  | 'shippingState'
  | 'shippingPostal'
  | 'shippingCountry'
  | 'shipping2Name'
  | 'shipping2Line1'
  | 'shipping2Line2'
  | 'shipping2City'
  | 'shipping2State'
  | 'shipping2Postal'
  | 'shipping2Country'
  | 'tyDeckPurchased'
  | 'tyDeckPaymentId'
  | 'tyDeckShipsWith'
>;

/** What the order's Stripe checkout session says (only the fields eligibility needs). */
export interface TyDeckSessionFacts {
  paid: boolean;
  /** metadata.locale — absent on every English order. */
  locale: string | null | undefined;
  currency: string | null | undefined;
}

export function tyDeckSessionFacts(session: Pick<Stripe.Checkout.Session, 'payment_status' | 'metadata' | 'currency'>): TyDeckSessionFacts {
  return {
    paid: session.payment_status === 'paid',
    locale: session.metadata?.locale ?? null,
    currency: session.currency ?? null,
  };
}

/** Which box: Upsell 1 bought (with or without U2) → the stone's; Upsell 2 only → the bracelet's; else its own. */
export function tyDeckShipsWith(row: Pick<TyDeckRow, 'upsellPurchased' | 'upsell2Purchased'>): TyDeckShip {
  if (row.upsellPurchased === true) return 'u1';
  if (row.upsell2Purchased === true) return 'u2';
  return 'fe';
}

/** The ship recorded at purchase, else the one the row implies now. */
function recordedShip(row: TyDeckRow): TyDeckShip {
  const s = row.tyDeckShipsWith;
  return s === 'u1' || s === 'u2' || s === 'fe' ? s : tyDeckShipsWith(row);
}

/** The deck's payment id when this order already bought it, else null. The charge-once check. */
export function tyDeckAlreadyBought(
  row: Pick<TyDeckRow, 'tyDeckPurchased' | 'tyDeckPaymentId'> | null | undefined,
): string | null {
  if (!row) return null;
  return row.tyDeckPurchased === true && row.tyDeckPaymentId ? row.tyDeckPaymentId : null;
}

/**
 * Why this order is NOT shown the deck, from the row alone, or null when it may be.
 *   no_order · no_email · not_stripe (no `cs_` session, or a Payments.AI row) ·
 *   not_fb (not an /fb order, so the Evelyn voucher is not the card she sees)
 */
export function tyDeckRowIneligible(row: TyDeckRow | null | undefined): string | null {
  if (!row) return 'no_order';
  if (typeof row.email !== 'string' || !row.email.trim()) return 'no_email';
  if (!isStripeOrderId(row.stripeSessionId) || row.paymentGateway === 'paymentsai') return 'not_stripe';
  if (!isEvelynTyConversation(row.priceVariant)) return 'not_fb';
  return null;
}

/** Why the order's Stripe session rules it out, or null. English + USD + paid. */
export function tyDeckSessionIneligible(facts: TyDeckSessionFacts | null | undefined): string | null {
  if (!facts) return 'no_session';
  if (!facts.paid) return 'not_paid';
  if (resolveLocale(facts.locale ?? undefined) !== 'en') return 'not_english';
  if ((facts.currency ?? 'usd').toLowerCase() !== 'usd') return 'not_usd';
  return null;
}

/** Pure part of resolveTyDeck: only an applied `{deck: true}` arm shows the box. */
export function tyDeckArm(
  a: Assignment | null | undefined,
): { deck: boolean; variant: string | null; enrolled: boolean } {
  if (!a) return { deck: false, variant: null, enrolled: false };
  return { deck: a.applied && a.payload?.deck === true, variant: a.variant, enrolled: a.enrolled };
}

/**
 * Which arm is this buyer in? Subject = the normalised email (as v1_fb_u1_copy_2026), so a
 * draft / paused test, a missing email or a malformed payload all answer A. `enrolled`
 * tells the caller to log the exposure.
 */
export async function resolveTyDeck(
  email: string | null | undefined,
  key: string = V1_TY_DECK_EXPERIMENT_KEY, // overridable so tests never touch the live experiment
): Promise<{ deck: boolean; variant: string | null; enrolled: boolean }> {
  const subject = typeof email === 'string' && email.trim() ? email.trim().toLowerCase() : null;
  return tyDeckArm(await assign(key, subject, { funnel: TY_DECK_FUNNEL }));
}

// ── page load: assign + log + answer ─────────────────────────────────────────

export interface TyDeckDeps {
  findOrder(orderId: string): Promise<TyDeckRow | null>;
  /** The order's Stripe session facts; null (or a throw) means "unknown" ⇒ A. */
  sessionFacts(row: TyDeckRow): Promise<TyDeckSessionFacts | null>;
  resolveArm(email: string): Promise<{ deck: boolean; variant: string | null; enrolled: boolean }>;
  logExposure(
    subjectId: string,
    variant: string,
    context: { conversationId: string; funnel: typeof TY_DECK_FUNNEL; ship: TyDeckShip },
  ): Promise<void>;
}

/**
 * The thank-you page's one call: is the box shown for this order, and in which form?
 * Eligible buyers are assigned and their exposure logged in the same call (last, once
 * everything else is known). A bought order answers the confirmed state without being
 * re-assigned.
 */
export async function tyDeckForOrder(orderId: unknown, deps: TyDeckDeps): Promise<TyDeckAnswer> {
  try {
    if (!isStripeOrderId(orderId)) return TY_DECK_TODAY;
    const row = await deps.findOrder(orderId);
    if (!row || tyDeckRowIneligible(row)) return TY_DECK_TODAY;
    if (tyDeckAlreadyBought(row)) return { deck: true, ship: recordedShip(row), purchased: true };

    const facts = await deps.sessionFacts(row);
    if (tyDeckSessionIneligible(facts)) return TY_DECK_TODAY;

    const arm = await deps.resolveArm(row.email);
    const ship = tyDeckShipsWith(row);
    if (arm.enrolled && arm.variant) {
      await deps.logExposure(hashEmail(row.email), arm.variant, {
        conversationId: row.id,
        funnel: TY_DECK_FUNNEL,
        ship,
      });
    }
    return arm.deck ? { deck: true, ship, purchased: false } : TY_DECK_TODAY;
  } catch {
    return TY_DECK_TODAY;
  }
}

// ── the address ──────────────────────────────────────────────────────────────

export interface TyDeckAddress {
  name: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postal: string;
  country: 'US';
}

// US only: the 50 states + DC (USPS codes).
export const US_STATE_CODES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN',
  'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH',
  'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT',
  'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
] as const;

function field(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const s = v.replace(/\s+/g, ' ').trim();
  return s.length > 0 && s.length <= max ? s : null;
}

/** A complete US address, normalised, or null. line2 is the only optional field. */
export function parseTyDeckAddress(raw: unknown): TyDeckAddress | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const name = field(r.name, 120);
  const line1 = field(r.line1, 200);
  const line2 = r.line2 == null || r.line2 === '' ? '' : field(r.line2, 200);
  const city = field(r.city, 100);
  const state = field(r.state, 2)?.toUpperCase() ?? null;
  const postal = field(r.postal, 10);
  const country = r.country == null || r.country === '' ? 'US' : field(r.country, 2)?.toUpperCase();
  if (!name || !line1 || line2 === null || !city || !state || !postal) return null;
  if (!(US_STATE_CODES as readonly string[]).includes(state)) return null;
  if (!/^\d{5}(-\d{4})?$/.test(postal)) return null;
  if (country !== 'US') return null;
  return { name, line1, line2, city, state, postal, country: 'US' };
}

/** The address the deck ships to: the stone's box, the bracelet's box, or her own form. */
export function tyDeckShipTo(row: TyDeckRow, ship: TyDeckShip, own: TyDeckAddress | null): Record<string, string> {
  const pick = (p: 'shipping' | 'shipping2') => ({
    shipping_name: (p === 'shipping' ? row.shippingName : row.shipping2Name) ?? '',
    shipping_line1: (p === 'shipping' ? row.shippingLine1 : row.shipping2Line1) ?? '',
    shipping_line2: (p === 'shipping' ? row.shippingLine2 : row.shipping2Line2) ?? '',
    shipping_city: (p === 'shipping' ? row.shippingCity : row.shipping2City) ?? '',
    shipping_state: (p === 'shipping' ? row.shippingState : row.shipping2State) ?? '',
    shipping_postal: (p === 'shipping' ? row.shippingPostal : row.shipping2Postal) ?? '',
    shipping_country: (p === 'shipping' ? row.shippingCountry : row.shipping2Country) ?? '',
  });
  if (ship === 'u1') return row.shippingLine1 ? pick('shipping') : pick('shipping2');
  if (ship === 'u2') return row.shipping2Line1 ? pick('shipping2') : pick('shipping');
  return {
    shipping_name: own?.name ?? '',
    shipping_line1: own?.line1 ?? '',
    shipping_line2: own?.line2 ?? '',
    shipping_city: own?.city ?? '',
    shipping_state: own?.state ?? '',
    shipping_postal: own?.postal ?? '',
    shipping_country: own?.country ?? '',
  };
}

// ── one request per order at a time ──────────────────────────────────────────
const QUEUES = new Map<string, Promise<void>>();
const MAX_HOLD_MS = 60_000;

/** Wait for any earlier request for `key`, then hold the queue until the returned release(). */
export async function acquireTyDeckTurn(key: string): Promise<() => void> {
  const prior = QUEUES.get(key) ?? Promise.resolve();
  let release!: () => void;
  const mine = new Promise<void>((resolve) => {
    release = resolve;
  });
  const tail = prior.then(() => mine);
  QUEUES.set(key, tail);
  await prior;
  let released = false;
  const timer = setTimeout(() => done(), MAX_HOLD_MS);
  timer.unref?.();
  function done() {
    if (released) return;
    released = true;
    clearTimeout(timer);
    release();
    if (QUEUES.get(key) === tail) QUEUES.delete(key);
  }
  return done;
}

// ── the charge ───────────────────────────────────────────────────────────────

/** The Stripe idempotency key: one per order, so a repeat within 24h returns the first charge. */
export function tyDeckIdempotencyKey(orderId: string): string {
  return `ty-deck-${orderId}-${TY_DECK_PRICE_CENTS}`;
}

export interface TyDeckChargeBody {
  success: boolean;
  paymentIntentId?: string;
  alreadyPurchased?: boolean;
  ship?: TyDeckShip;
  /** The card was refused (or needs her bank's approval): nothing was charged. */
  declined?: boolean;
  error?: string;
}

export interface TyDeckPurchase {
  row: TyDeckRow;
  paymentIntentId: string;
  amountCents: number;
  currency: string;
  ship: TyDeckShip;
  address: TyDeckAddress | null;
  shipTo: Record<string, string>;
}

export interface TyDeckChargeDeps {
  findOrder(orderId: string): Promise<TyDeckRow | null>;
  resolveArm(email: string): Promise<{ deck: boolean; variant: string | null; enrolled: boolean }>;
  /** The order's checkout session, expanded with payment_intent.payment_method. */
  retrieveSession(row: TyDeckRow): Promise<Stripe.Checkout.Session>;
  /** Charged on the same Stripe account as the order's session (its customer and card live there). */
  createPaymentIntent(
    row: TyDeckRow,
    params: Stripe.PaymentIntentCreateParams,
    idempotencyKey: string,
  ): Promise<Pick<Stripe.PaymentIntent, 'id' | 'status'>>;
  markBought(orderId: string, p: TyDeckPurchase): Promise<void>;
  /** Tracking, AWeber tag, experiment conversion. Fire-and-forget; must never throw. */
  afterPurchase(p: TyDeckPurchase): void;
  log?: (msg: string, meta?: Record<string, unknown>) => void;
}

const DECLINED: TyDeckChargeBody = { success: false, declined: true };

/** POST /api/ty-deck/charge. Never throws; returns the HTTP status and body. */
export async function chargeTyDeck(
  body: unknown,
  deps: TyDeckChargeDeps,
): Promise<{ status: number; body: TyDeckChargeBody }> {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const orderId = b.checkoutSessionId;
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  if (!isStripeOrderId(orderId) || !email) {
    return { status: 400, body: { success: false, error: 'invalid_request' } };
  }

  const release = await acquireTyDeckTurn(orderId);
  try {
    const row = await deps.findOrder(orderId);
    if (!row) return { status: 404, body: { success: false, error: 'order_not_found' } };

    // ONCE PER ORDER: a second Yes (a double tap, a reload, another tab) gets the first
    // payment id back and is NOT charged again.
    const bought = tyDeckAlreadyBought(row);
    if (bought) {
      deps.log?.('ty-deck repeat: already bought, NOT charged again', { orderId });
      return {
        status: 200,
        body: { success: true, paymentIntentId: bought, alreadyPurchased: true, ship: recordedShip(row) },
      };
    }

    if ((row.email ?? '').trim().toLowerCase() !== email) {
      return { status: 403, body: { success: false, error: 'Session ownership verification failed' } };
    }
    if (tyDeckRowIneligible(row)) return { status: 403, body: { success: false, error: 'not_eligible' } };
    const arm = await deps.resolveArm(row.email);
    if (!arm.deck) return { status: 403, body: { success: false, error: 'not_offered' } };

    const ship = tyDeckShipsWith(row);
    let address: TyDeckAddress | null = null;
    if (ship === 'fe') {
      address = parseTyDeckAddress(b.address);
      if (!address) return { status: 400, body: { success: false, error: 'address_required' } };
    }

    const session = await deps.retrieveSession(row);
    if (tyDeckSessionIneligible(tyDeckSessionFacts(session))) {
      return { status: 403, body: { success: false, error: 'not_eligible' } };
    }
    if (session.customer_email && session.customer_email.trim().toLowerCase() !== email) {
      return { status: 403, body: { success: false, error: 'Session ownership verification failed' } };
    }
    if (!session.customer || !session.payment_intent) return { status: 200, body: DECLINED };
    const customerId = typeof session.customer === 'string' ? session.customer : session.customer.id;
    const mainPi = session.payment_intent as Stripe.PaymentIntent;
    if (typeof mainPi === 'string' || mainPi.status !== 'succeeded') return { status: 200, body: DECLINED };
    const pm = mainPi.payment_method;
    const paymentMethodId = typeof pm === 'string' ? pm : pm?.id ?? null;
    if (!paymentMethodId) return { status: 200, body: DECLINED };

    const shipTo = tyDeckShipTo(row, ship, address);
    const currency = session.currency ?? 'usd';
    let pi: Pick<Stripe.PaymentIntent, 'id' | 'status'>;
    try {
      pi = await deps.createPaymentIntent(
        row,
        {
          amount: TY_DECK_PRICE_CENTS,
          // The ORIGINAL order's currency (USD — checked above), never the request's.
          currency,
          customer: customerId,
          payment_method: paymentMethodId,
          off_session: true,
          confirm: true,
          description: TY_DECK_DESCRIPTION,
          metadata: {
            product: TY_DECK_PRODUCT,
            originalSession: orderId,
            // The 1-click marker: the webhook fires the server-side Purchase for it.
            flow: '1click',
            funnel: TY_DECK_FUNNEL,
            // Which box it goes in (u1 = stone, u2 = bracelet, fe = its own), and where.
            ships_with: ship,
            ...shipTo,
          },
        },
        tyDeckIdempotencyKey(orderId),
      );
    } catch (err: any) {
      deps.log?.('ty-deck charge refused', {
        orderId,
        code: err?.code ?? null,
        decline: err?.decline_code ?? null,
      });
      return { status: 200, body: DECLINED };
    }

    if (pi.status !== 'succeeded') {
      deps.log?.('ty-deck charge not completed', { orderId, status: pi.status });
      return { status: 200, body: DECLINED };
    }

    const purchase: TyDeckPurchase = {
      row,
      paymentIntentId: pi.id,
      amountCents: TY_DECK_PRICE_CENTS,
      currency,
      ship,
      address,
      shipTo,
    };
    await deps.markBought(orderId, purchase);
    try {
      deps.afterPurchase(purchase);
    } catch {
      /* side effects never fail a paid order */
    }
    return { status: 200, body: { success: true, paymentIntentId: pi.id, ship } };
  } catch (err: any) {
    deps.log?.('ty-deck charge error', { orderId, error: err?.message ?? String(err) });
    return { status: 200, body: DECLINED };
  } finally {
    release();
  }
}

// ── the TSW TY Deck AWeber list (our addition, 9 Dec; not in the 7 Dec brief) ─────────────
// Every deck buyer is ALSO added to one dedicated list, whose welcome email tells her the
// deck is on its way, and which gives support one place to see every deck order and its
// address. The list id comes from AWEBER_TY_DECK_LIST_ID; unset ⇒ skipped, so the code can
// deploy before the list exists. The `ty-deck` tag on her U1 / U2 / paid list stays as is.

export const TY_DECK_LIST_ENV = 'AWEBER_TY_DECK_LIST_ID';

export interface TyDeckListSubscriber {
  email: string;
  name?: string;
  listId: string;
  tags: string[];
  customFields: Record<string, string>;
}

/**
 * Who to add to the TY Deck list for this purchase, or null (no list id, no email).
 * Tags: `ty-deck` plus where it ships (`ty-deck-ships-u1` = stone's box, `-u2` = bracelet's
 * box, `-fe` = on its own). Only non-empty address fields are sent (AWeber's wipe guard).
 */
export function tyDeckListSubscriber(p: TyDeckPurchase, listId: string | undefined | null): TyDeckListSubscriber | null {
  const id = (listId ?? '').trim();
  const email = (p.row.email ?? '').trim();
  if (!id || !/^\d+$/.test(id) || !email) return null;
  const customFields: Record<string, string> = {};
  for (const [k, v] of Object.entries(p.shipTo ?? {})) {
    if (typeof v === 'string' && v.trim()) customFields[k] = v.trim();
  }
  return {
    email,
    name: p.row.firstName ?? undefined,
    listId: id,
    tags: ['ty-deck', `ty-deck-ships-${p.ship}`],
    customFields,
  };
}
