// Thank-you page deck (v1_ty_deck_2026): who sees it, the one call that assigns + logs +
// answers, and the charge-once 1-tap charge. No DB, no Stripe: every dependency is
// injected, so every path, failures included, is proven here.
//
//   npx vitest run server/lib/tyDeck.test.ts

import { describe, expect, it } from 'vitest';
import type Stripe from 'stripe';
import {
  TY_DECK_DESCRIPTION,
  TY_DECK_PRICE_CENTS,
  TY_DECK_PRODUCT,
  TY_DECK_TODAY,
  chargeTyDeck,
  parseTyDeckAddress,
  tyDeckAlreadyBought,
  tyDeckArm,
  tyDeckForOrder,
  tyDeckIdempotencyKey,
  tyDeckRowIneligible,
  tyDeckSessionIneligible,
  tyDeckShipTo,
  tyDeckShipsWith,
  type TyDeckChargeDeps,
  type TyDeckDeps,
  type TyDeckRow,
  type TyDeckSessionFacts,
} from './tyDeck';
import { hashEmail } from './experiments';

const ORDER = 'cs_test_a1B2c3D4e5F6g7H8i9J0';

function row(over: Partial<TyDeckRow> = {}): TyDeckRow {
  return {
    id: 'conv-1',
    email: 'Buyer@Example.com',
    firstName: 'Sarah',
    priceVariant: '35_fb',
    paymentGateway: 'stripe',
    stripeSessionId: ORDER,
    stripeAccount: null,
    upsellPurchased: false,
    upsell2Purchased: false,
    shippingName: null,
    shippingLine1: null,
    shippingLine2: null,
    shippingCity: null,
    shippingState: null,
    shippingPostal: null,
    shippingCountry: null,
    shipping2Name: null,
    shipping2Line1: null,
    shipping2Line2: null,
    shipping2City: null,
    shipping2State: null,
    shipping2Postal: null,
    shipping2Country: null,
    tyDeckPurchased: null,
    tyDeckPaymentId: null,
    tyDeckShipsWith: null,
    ...over,
  };
}

const EN_USD: TyDeckSessionFacts = { paid: true, locale: null, currency: 'usd' };

type Logged = { subjectId: string; variant: string; context: Record<string, unknown> };

function pageDeps(opts: {
  r?: TyDeckRow | null;
  facts?: TyDeckSessionFacts | null;
  arm?: { deck: boolean; variant: string | null; enrolled: boolean };
  throwIn?: 'findOrder' | 'sessionFacts' | 'resolveArm';
}) {
  const logged: Logged[] = [];
  let armCalls = 0;
  const deps: TyDeckDeps = {
    findOrder: async () => {
      if (opts.throwIn === 'findOrder') throw new Error('db down');
      return opts.r === undefined ? row() : opts.r;
    },
    sessionFacts: async () => {
      if (opts.throwIn === 'sessionFacts') throw new Error('stripe down');
      return opts.facts === undefined ? EN_USD : opts.facts;
    },
    resolveArm: async () => {
      armCalls++;
      if (opts.throwIn === 'resolveArm') throw new Error('exp down');
      return opts.arm ?? { deck: true, variant: 'B', enrolled: true };
    },
    logExposure: async (subjectId, variant, context) => {
      logged.push({ subjectId, variant, context });
    },
  };
  return { deps, logged, armCalls: () => armCalls };
}

describe('who sees it (eligibility)', () => {
  it('an English USD /fb Stripe order is eligible', () => {
    expect(tyDeckRowIneligible(row())).toBeNull();
    expect(tyDeckSessionIneligible(EN_USD)).toBeNull();
  });

  it('only /fb (the Evelyn voucher): /fb2, /fb-tarot, root and none are out', () => {
    for (const pv of ['35_fb2', '35_tarot', '35', null]) {
      expect(tyDeckRowIneligible(row({ priceVariant: pv })), String(pv)).toBe('not_fb');
    }
  });

  it('a Payments.AI order (txn_ id, or the gateway column) is out', () => {
    expect(tyDeckRowIneligible(row({ stripeSessionId: 'txn_abc123' }))).toBe('not_stripe');
    expect(tyDeckRowIneligible(row({ paymentGateway: 'paymentsai' }))).toBe('not_stripe');
  });

  it('no row / no email is out', () => {
    expect(tyDeckRowIneligible(null)).toBe('no_order');
    expect(tyDeckRowIneligible(row({ email: ' ' }))).toBe('no_email');
  });

  it('French, Spanish, euros, or an unpaid session are out', () => {
    expect(tyDeckSessionIneligible({ ...EN_USD, locale: 'fr-FR' })).toBe('not_english');
    expect(tyDeckSessionIneligible({ ...EN_USD, locale: 'es-US' })).toBe('not_english');
    expect(tyDeckSessionIneligible({ ...EN_USD, currency: 'eur' })).toBe('not_usd');
    expect(tyDeckSessionIneligible({ ...EN_USD, paid: false })).toBe('not_paid');
    expect(tyDeckSessionIneligible(null)).toBe('no_session');
  });
});

describe('which small print / which box', () => {
  it('Upsell 1 bought (with or without U2) → the stone box', () => {
    expect(tyDeckShipsWith({ upsellPurchased: true, upsell2Purchased: false })).toBe('u1');
    expect(tyDeckShipsWith({ upsellPurchased: true, upsell2Purchased: true })).toBe('u1');
  });
  it('Upsell 2 only → the bracelet box', () => {
    expect(tyDeckShipsWith({ upsellPurchased: false, upsell2Purchased: true })).toBe('u2');
  });
  it('front end only → its own (address form)', () => {
    expect(tyDeckShipsWith({ upsellPurchased: false, upsell2Purchased: false })).toBe('fe');
    expect(tyDeckShipsWith({ upsellPurchased: null, upsell2Purchased: null })).toBe('fe');
  });
  it('ships to Upsell 1 address for u1, Upsell 2 address for u2, her form for fe', () => {
    const r = row({
      shippingName: 'S One', shippingLine1: '1 Stone St', shippingCity: 'A', shippingState: 'CA', shippingPostal: '90001', shippingCountry: 'US',
      shipping2Name: 'S Two', shipping2Line1: '2 Bracelet Rd', shipping2City: 'B', shipping2State: 'NY', shipping2Postal: '10001', shipping2Country: 'US',
    });
    expect(tyDeckShipTo(r, 'u1', null).shipping_line1).toBe('1 Stone St');
    expect(tyDeckShipTo(r, 'u2', null).shipping_line1).toBe('2 Bracelet Rd');
    const own = parseTyDeckAddress({ name: 'Me', line1: '3 Deck Ave', city: 'C', state: 'tx', postal: '73301' });
    expect(tyDeckShipTo(r, 'fe', own).shipping_line1).toBe('3 Deck Ave');
    expect(tyDeckShipTo(r, 'fe', own).shipping_state).toBe('TX');
  });
});

describe('the address (front end only, US only)', () => {
  it('accepts a complete US address; line 2 optional', () => {
    expect(parseTyDeckAddress({ name: 'A B', line1: '1 Main', city: 'X', state: 'CA', postal: '94105' })).toEqual({
      name: 'A B', line1: '1 Main', line2: '', city: 'X', state: 'CA', postal: '94105', country: 'US',
    });
    expect(parseTyDeckAddress({ name: 'A', line1: '1', line2: 'Apt 2', city: 'X', state: 'NY', postal: '10001-1234', country: 'US' })?.line2).toBe('Apt 2');
  });
  it('rejects missing fields, a bad ZIP, a non-US state or country', () => {
    expect(parseTyDeckAddress(undefined)).toBeNull();
    expect(parseTyDeckAddress({ name: '', line1: '1', city: 'X', state: 'CA', postal: '94105' })).toBeNull();
    expect(parseTyDeckAddress({ name: 'A', line1: '1', city: 'X', state: 'CA', postal: '9410' })).toBeNull();
    expect(parseTyDeckAddress({ name: 'A', line1: '1', city: 'X', state: 'ON', postal: '94105' })).toBeNull();
    expect(parseTyDeckAddress({ name: 'A', line1: '1', city: 'X', state: 'CA', postal: '94105', country: 'CA' })).toBeNull();
  });
});

describe('tyDeckArm (the assignment → the box)', () => {
  it('only an applied {deck:true} shows the box', () => {
    expect(tyDeckArm({ variant: 'B', payload: { deck: true }, enrolled: true, applied: true }).deck).toBe(true);
    expect(tyDeckArm({ variant: 'A', payload: {}, enrolled: true, applied: true }).deck).toBe(false);
  });
  it('a draft / paused test (control, not applied, not enrolled) is arm A, never logged', () => {
    const a = tyDeckArm({ variant: 'A', payload: {}, enrolled: false, applied: false });
    expect(a).toEqual({ deck: false, variant: 'A', enrolled: false });
    expect(tyDeckArm(null)).toEqual({ deck: false, variant: null, enrolled: false });
  });
});

describe('tyDeckForOrder (page load: assign + log + answer)', () => {
  it('arm B: the box, with the ship; exposure logged once, keyed on hashEmail', async () => {
    const { deps, logged } = pageDeps({ r: row({ upsellPurchased: true }) });
    expect(await tyDeckForOrder(ORDER, deps)).toEqual({ deck: true, ship: 'u1', purchased: false });
    expect(logged).toEqual([
      { subjectId: hashEmail('buyer@example.com'), variant: 'B', context: { conversationId: 'conv-1', funnel: 'v1-fb', ship: 'u1' } },
    ]);
  });

  it("arm A: today's page (no box), exposure logged as A", async () => {
    const { deps, logged } = pageDeps({ arm: { deck: false, variant: 'A', enrolled: true } });
    expect(await tyDeckForOrder(ORDER, deps)).toEqual(TY_DECK_TODAY);
    expect(logged.map((l) => l.variant)).toEqual(['A']);
  });

  it('draft or paused test: everyone sees A and nothing is logged', async () => {
    const { deps, logged } = pageDeps({ arm: { deck: false, variant: 'A', enrolled: false } });
    expect(await tyDeckForOrder(ORDER, deps)).toEqual(TY_DECK_TODAY);
    expect(logged).toEqual([]);
  });

  it('Luna card (non-/fb), French, euros, Payments.AI: no box, no assignment, no exposure', async () => {
    for (const opts of [
      { r: row({ priceVariant: '35_tarot' }) },
      { facts: { ...EN_USD, locale: 'fr-FR' } },
      { facts: { ...EN_USD, currency: 'eur' } },
      { r: row({ paymentGateway: 'paymentsai' }) },
    ]) {
      const p = pageDeps(opts);
      expect(await tyDeckForOrder(ORDER, p.deps)).toEqual(TY_DECK_TODAY);
      expect(p.logged).toEqual([]);
      expect(p.armCalls()).toBe(0);
    }
    const pai = pageDeps({});
    expect(await tyDeckForOrder('txn_abc123', pai.deps)).toEqual(TY_DECK_TODAY);
    expect(pai.logged).toEqual([]);
  });

  it('reload after buying: the confirmed state, not the offer (no new exposure)', async () => {
    const { deps, logged } = pageDeps({
      r: row({ tyDeckPurchased: true, tyDeckPaymentId: 'pi_1', tyDeckShipsWith: 'u2', upsell2Purchased: true }),
    });
    expect(await tyDeckForOrder(ORDER, deps)).toEqual({ deck: true, ship: 'u2', purchased: true });
    expect(logged).toEqual([]);
  });

  it('every failure answers A', async () => {
    for (const throwIn of ['findOrder', 'sessionFacts', 'resolveArm'] as const) {
      expect(await tyDeckForOrder(ORDER, pageDeps({ throwIn }).deps)).toEqual(TY_DECK_TODAY);
    }
    expect(await tyDeckForOrder(undefined, pageDeps({}).deps)).toEqual(TY_DECK_TODAY);
    expect(await tyDeckForOrder('not-an-order', pageDeps({}).deps)).toEqual(TY_DECK_TODAY);
    expect(await tyDeckForOrder(ORDER, pageDeps({ r: null }).deps)).toEqual(TY_DECK_TODAY);
    expect(await tyDeckForOrder(ORDER, pageDeps({ facts: null }).deps)).toEqual(TY_DECK_TODAY);
  });
});

// ── the charge ───────────────────────────────────────────────────────────────

function session(over: Partial<Stripe.Checkout.Session> = {}): Stripe.Checkout.Session {
  return {
    id: ORDER,
    payment_status: 'paid',
    currency: 'usd',
    metadata: {},
    customer: 'cus_1',
    customer_email: 'buyer@example.com',
    payment_intent: { id: 'pi_main', status: 'succeeded', payment_method: 'pm_1' } as Stripe.PaymentIntent,
    ...over,
  } as Stripe.Checkout.Session;
}

function chargeDeps(opts: {
  r?: TyDeckRow;
  arm?: { deck: boolean; variant: string | null; enrolled: boolean };
  s?: Stripe.Checkout.Session;
  refuse?: boolean;
  delayMs?: number;
}) {
  let current: TyDeckRow = opts.r ?? row({ upsellPurchased: true });
  const creates: Array<{ params: Stripe.PaymentIntentCreateParams; key: string }> = [];
  const after: string[] = [];
  const deps: TyDeckChargeDeps = {
    findOrder: async () => current,
    resolveArm: async () => opts.arm ?? { deck: true, variant: 'B', enrolled: true },
    retrieveSession: async () => opts.s ?? session(),
    createPaymentIntent: async (_row, params, key) => {
      creates.push({ params, key });
      if (opts.delayMs) await new Promise((r) => setTimeout(r, opts.delayMs));
      if (opts.refuse) throw Object.assign(new Error('Your card was declined.'), { code: 'card_declined' });
      return { id: `pi_deck_${creates.length}`, status: 'succeeded' };
    },
    markBought: async (_orderId, p) => {
      current = { ...current, tyDeckPurchased: true, tyDeckPaymentId: p.paymentIntentId, tyDeckShipsWith: p.ship };
    },
    afterPurchase: (p) => {
      after.push(p.paymentIntentId);
    },
  };
  return { deps, creates, after, row: () => current };
}

const BODY = { checkoutSessionId: ORDER, email: 'buyer@example.com' };

describe('chargeTyDeck', () => {
  it('charges $9.99 once, off-session, in the order currency, with the deck product + idempotency key', async () => {
    const c = chargeDeps({});
    const r = await chargeTyDeck(BODY, c.deps);
    expect(r).toEqual({ status: 200, body: { success: true, paymentIntentId: 'pi_deck_1', ship: 'u1' } });
    expect(c.creates).toHaveLength(1);
    const { params, key } = c.creates[0];
    expect(params.amount).toBe(TY_DECK_PRICE_CENTS);
    expect(params.amount).toBe(999);
    expect(params.currency).toBe('usd');
    expect(params.off_session).toBe(true);
    expect(params.confirm).toBe(true);
    expect(params.customer).toBe('cus_1');
    expect(params.payment_method).toBe('pm_1');
    expect(params.description).toBe('Classic Rider-Waite Tarot Deck (free, $9.99 postage)');
    expect(params.description).toBe(TY_DECK_DESCRIPTION);
    expect(params.metadata).toMatchObject({
      product: TY_DECK_PRODUCT,
      originalSession: ORDER,
      flow: '1click',
      funnel: 'v1-fb',
      ships_with: 'u1',
    });
    expect(TY_DECK_PRODUCT).toBe('ty_tarot_deck');
    expect(key).toBe(tyDeckIdempotencyKey(ORDER));
    expect(c.after).toEqual(['pi_deck_1']);
  });

  it('CHARGE ONCE: a second Yes (reload + tap again) returns the first payment id, not charged again', async () => {
    const c = chargeDeps({});
    await chargeTyDeck(BODY, c.deps);
    const again = await chargeTyDeck(BODY, c.deps);
    expect(again).toEqual({
      status: 200,
      body: { success: true, paymentIntentId: 'pi_deck_1', alreadyPurchased: true, ship: 'u1' },
    });
    expect(c.creates).toHaveLength(1);
    expect(c.after).toEqual(['pi_deck_1']);
  });

  it('CHARGE ONCE: a double tap (two requests at once) charges once', async () => {
    const c = chargeDeps({ delayMs: 20 });
    const [a, b] = await Promise.all([chargeTyDeck(BODY, c.deps), chargeTyDeck(BODY, c.deps)]);
    expect(c.creates).toHaveLength(1);
    expect([a.body.paymentIntentId, b.body.paymentIntentId]).toEqual(['pi_deck_1', 'pi_deck_1']);
    expect([a, b].filter((r) => r.body.alreadyPurchased).length).toBe(1);
  });

  it('tyDeckAlreadyBought needs both the flag and the payment id', () => {
    expect(tyDeckAlreadyBought({ tyDeckPurchased: true, tyDeckPaymentId: 'pi_1' })).toBe('pi_1');
    expect(tyDeckAlreadyBought({ tyDeckPurchased: true, tyDeckPaymentId: null })).toBeNull();
    expect(tyDeckAlreadyBought({ tyDeckPurchased: null, tyDeckPaymentId: 'pi_1' })).toBeNull();
    expect(tyDeckAlreadyBought(null)).toBeNull();
  });

  it('card refused: declined, nothing stamped, nothing tracked', async () => {
    const c = chargeDeps({ refuse: true });
    const r = await chargeTyDeck(BODY, c.deps);
    expect(r).toEqual({ status: 200, body: { success: false, declined: true } });
    expect(c.row().tyDeckPurchased).toBeNull();
    expect(c.after).toEqual([]);
  });

  it('front end only: Yes without an address is blocked (no charge); with one it charges', async () => {
    const c = chargeDeps({ r: row() });
    expect(await chargeTyDeck(BODY, c.deps)).toEqual({ status: 400, body: { success: false, error: 'address_required' } });
    expect(c.creates).toHaveLength(0);
    const address = { name: 'Sarah B', line1: '1 Main St', city: 'Austin', state: 'TX', postal: '73301' };
    const r = await chargeTyDeck({ ...BODY, address }, c.deps);
    expect(r.body).toMatchObject({ success: true, ship: 'fe' });
    expect(c.creates[0].params.metadata).toMatchObject({ ships_with: 'fe', shipping_line1: '1 Main St', shipping_state: 'TX' });
  });

  it('Upsell 2 only: ships with the bracelet, to the U2 address', async () => {
    const c = chargeDeps({ r: row({ upsell2Purchased: true, shipping2Line1: '2 Bracelet Rd' }) });
    const r = await chargeTyDeck(BODY, c.deps);
    expect(r.body).toMatchObject({ success: true, ship: 'u2' });
    expect(c.creates[0].params.metadata).toMatchObject({ ships_with: 'u2', shipping_line1: '2 Bracelet Rd' });
  });

  it('email must match the order (and the session)', async () => {
    const c = chargeDeps({});
    expect((await chargeTyDeck({ ...BODY, email: 'someone@else.com' }, c.deps)).status).toBe(403);
    const c2 = chargeDeps({ s: session({ customer_email: 'other@example.com' }) });
    expect((await chargeTyDeck(BODY, c2.deps)).status).toBe(403);
    expect(c.creates.length + c2.creates.length).toBe(0);
  });

  it('not in arm B (A, draft, paused): refused, no charge', async () => {
    const c = chargeDeps({ arm: { deck: false, variant: 'A', enrolled: true } });
    expect(await chargeTyDeck(BODY, c.deps)).toEqual({ status: 403, body: { success: false, error: 'not_offered' } });
    expect(c.creates).toHaveLength(0);
  });

  it('a non-English / non-USD / unpaid session is refused, no charge', async () => {
    for (const s of [
      session({ metadata: { locale: 'fr-FR' } }),
      session({ currency: 'eur' }),
      session({ payment_status: 'unpaid' }),
    ]) {
      const c = chargeDeps({ s });
      expect((await chargeTyDeck(BODY, c.deps)).status).toBe(403);
      expect(c.creates).toHaveLength(0);
    }
  });

  it('a bad request is 400 and never reaches Stripe', async () => {
    const c = chargeDeps({});
    expect((await chargeTyDeck({}, c.deps)).status).toBe(400);
    expect((await chargeTyDeck({ checkoutSessionId: 'txn_1', email: 'a@b.co' }, c.deps)).status).toBe(400);
    expect((await chargeTyDeck({ checkoutSessionId: ORDER }, c.deps)).status).toBe(400);
    expect(c.creates).toHaveLength(0);
  });
});

describe('Purchase tracking (server side, the 1-click webhook)', () => {
  it("ty_tarot_deck fires its own 'Deck' event (id deck_<session>); unknown products still don't", async () => {
    const { resolveStripeEventName } = await import('./facebook');
    expect(resolveStripeEventName('ty_tarot_deck', 'v1-fb')).toBe('Deck');
    expect(resolveStripeEventName('manifestation_bracelet', 'v1-fb')).toBe('Upsell2');
    expect(resolveStripeEventName('something_else', 'v1-fb')).toBeNull();
  });
});
