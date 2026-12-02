// Unit tests for the LIVE Stripe-vs-Payments.AI split — no real DB, no network.
//
//   npx tsx --test server/lib/paiLive.test.ts
//
// What must never go wrong, and is pinned here:
//   - a buyer is only ever put on Payments.AI on an allow-listed lander, with an
//     email, on a deploy that is configured for it — everything else is Stripe and
//     NOT enrolled (an enrolled exposure for a Stripe buyer would poison the report);
//   - the signed order cannot be altered or replayed after it expires;
//   - a Payments.AI order id is told apart from a Stripe one by its prefix alone;
//   - a decline fulfils nothing, and an approval lands her on the funnel's own
//     /welcome1 with the transaction as the session id.
// fetch is stubbed to answer as Payments.AI's API; the DB points at a closed port, so
// every DB write fails fast (and the module swallows it, as it must).

import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

process.env.DATABASE_URL = 'postgresql://nobody:nothing@127.0.0.1:1/none';
process.env.JWT_SECRET = 'test-order-secret';

const live = await import('./paiLive');
const { paiEligibleLander, isPaiOrderId } = await import('@shared/paymentGateway');
const { paiLiveReady } = await import('./paymentsai');

const deps = {
  fbifyAweberTags: (t: string[]) => t,
  funnelPath: (p: string, f?: string) => (f === 'v1-fb' ? `/fb${p}` : f === 'v1-tarot' ? `/fb-tarot${p}` : p),
  fbPosthogName: () => 'fb',
  fbTagSuffix: () => '-fb',
  isFbFunnel: () => true,
};

function order(over: Partial<import('./paiLive').PaiOrder> = {}): import('./paiLive').PaiOrder {
  return {
    v: 1,
    email: 'buyer+test@example.com',
    firstName: 'Ann',
    bucket: 'love',
    funnel: 'v1-fb',
    hook: null,
    deck: null,
    type: 'main',
    mainCents: 3500,
    bumpOffered: true,
    bumpApplied: true,
    bumpCents: 1277,
    bumpBucket: 'money',
    bumpProduct: 'double_reading',
    priceVariant: '35',
    productName: 'Energy Clearing Ritual - FB',
    gclid: null,
    trackdeskClickId: null,
    posthogDistinctId: null,
    src: null,
    readDevice: null,
    iat: Date.now(),
    ...over,
  };
}

// The DB pool and analytics clients hold sockets open; nothing here needs them to.
after(() => setTimeout(() => process.exit(process.exitCode ?? 0), 200).unref());

describe('the allow-list', () => {
  it('admits exactly /fb and the two tarot landers — /fb back IN (Lewis 3 Nov)', () => {
    assert.equal(paiEligibleLander('v1-fb', undefined), true);
    assert.equal(paiEligibleLander('v1-fb', null), true);
    assert.equal(paiEligibleLander('v1-fb', '  '), true); // blank hook = no hook
    assert.equal(paiEligibleLander('v1-tarot', 'cards-meant-alone'), true);
    assert.equal(paiEligibleLander('v1-tarot', 'cards-come-back'), true);
  });
  it('admits Joel’s four Version C landers (2026-11-05) — and only on /fb-tarot', () => {
    for (const h of ['cards-end-same-way', 'cards-give-more', 'cards-marry-more-than-once', 'cards-more-affection']) {
      assert.equal(paiEligibleLander('v1-tarot', h), true, h);
      assert.equal(paiEligibleLander('v1-tarot', ` ${h} `), true, `${h} with spaces`);
      assert.equal(paiEligibleLander('v1-fb', h), false, `${h} on /fb`);
    }
  });
  it('none of the eligible tarot hooks is a soulmate lander (they must file to the shared lists)', async () => {
    const { SOULMATE_LANDER_HOOKS } = await import('@shared/soulmateLanderHooks');
    const { PAI_ELIGIBLE_LANDERS } = await import('@shared/paymentGateway');
    for (const l of PAI_ELIGIBLE_LANDERS) {
      if (l.hook) assert.equal(SOULMATE_LANDER_HOOKS.includes(l.hook), false, `${l.hook} is a soulmate lander`);
    }
  });
  it('refuses near-twins, other hooks, other funnels and root', () => {
    // cards-meant-alone-still-time is a NEAR TWIN of cards-meant-alone (tarotRedirect.ts).
    assert.equal(paiEligibleLander('v1-tarot', 'cards-meant-alone-still-time'), false);
    assert.equal(paiEligibleLander('v1-tarot', 'cards-return'), false);
    assert.equal(paiEligibleLander('v1-tarot', undefined), false);
    // /fb is admitted with NO hook only — a hook on /fb is not a lander we walked.
    assert.equal(paiEligibleLander('v1-fb', 'cards-meant-alone'), false);
    assert.equal(paiEligibleLander('v1-fb2', undefined), false);
    assert.equal(paiEligibleLander('v1-palm', undefined), false);
    assert.equal(paiEligibleLander(undefined, undefined), false);
  });
});

describe('isPaiOrderId', () => {
  it('is true for txn_ and false for every Stripe id shape', () => {
    assert.equal(isPaiOrderId('txn_01M4D57Z4ZTEJ074GDHNE697CD'), true);
    assert.equal(isPaiOrderId('cs_live_a1b2'), false);
    assert.equal(isPaiOrderId('cs_test_a1b2'), false);
    assert.equal(isPaiOrderId('pi_123'), false);
    assert.equal(isPaiOrderId(undefined), false);
    assert.equal(isPaiOrderId(''), false);
  });
});

describe('the signed order', () => {
  it('round-trips', () => {
    const o = order();
    assert.deepEqual(live.verifyOrder(live.signOrder(o)), o);
  });
  it('refuses a changed price', () => {
    const tok = live.signOrder(order());
    const [body, sig] = tok.split('.');
    const forged = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    forged.mainCents = 100;
    const forgedBody = Buffer.from(JSON.stringify(forged), 'utf8').toString('base64url');
    assert.equal(live.verifyOrder(`${forgedBody}.${sig}`), null);
  });
  it('refuses a token signed with another secret, garbage, and an expired order', () => {
    assert.equal(live.verifyOrder(live.signOrder(order(), 'other-secret')), null);
    assert.equal(live.verifyOrder('nonsense'), null);
    assert.equal(live.verifyOrder(undefined), null);
    const old = order({ iat: Date.now() - live.ORDER_TTL_MS - 1000 });
    assert.equal(live.verifyOrder(live.signOrder(old)), null);
  });
});

describe('order totals and metadata', () => {
  it('charges main + bump only when the bump was applied', () => {
    assert.equal(live.orderTotalCents(order()), 4777);
    assert.equal(live.orderTotalCents(order({ bumpApplied: false, bumpCents: 0 })), 3500);
  });
  it('stamps the bump keys ONLY on a bump order (Mike branches on their presence)', () => {
    const withBump = live.mainMetadata(order());
    assert.equal(withBump.product, 'energy_clearing_ritual');
    assert.equal(withBump.bumpProduct, 'double_reading');
    assert.equal(withBump.bumpAmount, '1277');
    const plain = live.mainMetadata(order({ bumpApplied: false, bumpCents: 0, bumpProduct: null, bumpBucket: null }));
    assert.equal('bumpProduct' in plain, false);
    assert.equal('bumpAmount' in plain, false);
    assert.equal(plain.product, 'energy_clearing_ritual');
    assert.equal(plain.funnel, 'v1-fb');
  });
  it('normalises a phone to E.164 or refuses it', () => {
    assert.equal(live.normalizePhone('+44 7700 900-123'), '+447700900123');
    assert.equal(live.normalizePhone('07700900123'), null);
    assert.equal(live.normalizePhone(''), null);
  });
});

describe('resolveGateway — Stripe and NOT enrolled unless everything holds', () => {
  const saved = { ...process.env };
  after(() => {
    process.env = saved;
  });

  it('not configured ⇒ Stripe, not enrolled', async () => {
    delete process.env.PAI_LIVE_ENABLED;
    const d = await live.resolveGateway({ email: 'a@b.co', funnel: 'v1-tarot', hook: 'cards-meant-alone' });
    assert.equal(d.gateway, 'stripe');
    assert.equal(d.enrolled, false);
    assert.match(d.reason ?? '', /not ready/);
  });

  it('configured, but an ineligible lander / no email / no-optin ⇒ Stripe, not enrolled', async () => {
    process.env.PAI_LIVE_ENABLED = '1';
    process.env.PAI_LIVE_API_KEY = 'k';
    process.env.PAI_LIVE_ORG_ID = 'o';
    assert.equal(paiLiveReady().ready, true);
    for (const args of [
      { email: 'a@b.co', funnel: 'v1-palm' as const },
      { email: 'a@b.co', funnel: 'v1-tarot' as const, hook: 'cards-return' },
      { email: 'a@b.co', funnel: 'v1-fb2' as const },
      { email: '', funnel: 'v1-tarot' as const, hook: 'cards-meant-alone' },
      { email: '', funnel: 'v1-fb' as const },
      { email: 'a@b.co', funnel: 'v1-fb' as const, noemail: true },
      { email: 'a@b.co', funnel: 'v1-tarot' as const, hook: 'cards-meant-alone', noemail: true },
    ]) {
      const d = await live.resolveGateway(args);
      assert.equal(d.gateway, 'stripe', JSON.stringify(args));
      assert.equal(d.enrolled, false, JSON.stringify(args));
    }
  });

  it('eligible but the experiment cannot be read (DB down) ⇒ Stripe, not enrolled', async () => {
    const d = await live.resolveGateway({ email: 'a@b.co', funnel: 'v1-tarot', hook: 'cards-come-back' });
    assert.equal(d.gateway, 'stripe');
    assert.equal(d.enrolled, false);
  });

  it('a PAI_TEST_BUYERS email ⇒ Payments.AI with no experiment at all, NOT enrolled', async () => {
    process.env.PAI_TEST_BUYERS = ' Tester@Example.com , other@x.co ';
    const d = await live.resolveGateway({ email: 'tester@example.com', funnel: 'v1-tarot', hook: 'cards-come-back' });
    assert.equal(d.gateway, 'paymentsai');
    assert.equal(d.enrolled, false);
    assert.equal(d.variant, null);
    // Everyone else is untouched: still Stripe (the DB is down here, as above).
    const other = await live.resolveGateway({ email: 'a@b.co', funnel: 'v1-tarot', hook: 'cards-come-back' });
    assert.equal(other.gateway, 'stripe');
    delete process.env.PAI_TEST_BUYERS;
  });

  it('a test buyer still needs an eligible lander, an email, and a configured deploy', async () => {
    process.env.PAI_TEST_BUYERS = 'tester@example.com';
    for (const args of [
      { email: 'tester@example.com', funnel: 'v1-palm' as const },
      { email: 'tester@example.com', funnel: 'v1-tarot' as const, hook: 'cards-meant-alone', noemail: true },
    ]) {
      assert.equal((await live.resolveGateway(args)).gateway, 'stripe', JSON.stringify(args));
    }
    delete process.env.PAI_LIVE_ENABLED;
    assert.equal(
      (await live.resolveGateway({ email: 'tester@example.com', funnel: 'v1-tarot', hook: 'cards-meant-alone' })).gateway,
      'stripe',
    );
    process.env.PAI_LIVE_ENABLED = '1';
    delete process.env.PAI_TEST_BUYERS;
  });

  // Joel 2026-12-02: the translated funnels pay through Stripe only. A test buyer is the
  // strongest case: in English she is sent to Payments.AI with no experiment at all, so
  // if she is Stripe in Spanish/French, nobody can be.
  it('a non-English session (Mexican Spanish, French) is ALWAYS Stripe, not enrolled — even a test buyer', async () => {
    const { localeMiddleware } = await import('./locale');
    const inLocale = <T,>(code: string, fn: () => Promise<T>) =>
      new Promise<T>((resolve, reject) =>
        localeMiddleware({ headers: { cookie: `seer_locale=${code}` } } as never, {} as never, () => {
          fn().then(resolve, reject);
        }),
      );
    process.env.PAI_TEST_BUYERS = 'tester@example.com';
    const args = { email: 'tester@example.com', funnel: 'v1-fb' as const };
    for (const code of ['es-US', 'fr-FR']) {
      const d = await inLocale(code, () => live.resolveGateway(args));
      assert.equal(d.gateway, 'stripe', code);
      assert.equal(d.enrolled, false, code);
      assert.match(d.reason ?? '', /non-English|french funnel: stripe only/, code);
    }
    // English is untouched: the same test buyer still goes to Payments.AI.
    assert.equal((await inLocale('en', () => live.resolveGateway(args))).gateway, 'paymentsai');
    assert.equal((await live.resolveGateway(args)).gateway, 'paymentsai');
    delete process.env.PAI_TEST_BUYERS;
  });
});

describe('test buyers — 10 cents a step, nobody else', () => {
  const saved = process.env.PAI_TEST_BUYERS;
  after(() => {
    if (saved === undefined) delete process.env.PAI_TEST_BUYERS;
    else process.env.PAI_TEST_BUYERS = saved;
  });

  it('unset or empty ⇒ nobody is a test buyer and every price is unchanged', () => {
    for (const v of [undefined, '', ' , ']) {
      if (v === undefined) delete process.env.PAI_TEST_BUYERS;
      else process.env.PAI_TEST_BUYERS = v;
      assert.equal(live.isPaiTestBuyer('a@b.co'), false);
      assert.equal(live.isPaiTestBuyer(''), false);
      assert.equal(live.testBuyerCents('a@b.co', 4700), 4700);
    }
  });

  it('a listed email (any case, any spacing) pays TEST_BUYER_CENTS; others pay the price', () => {
    process.env.PAI_TEST_BUYERS = 'ph.tester@example.com, b@c.co';
    assert.equal(live.TEST_BUYER_CENTS, 50);
    assert.equal(live.testBuyerCents('  PH.Tester@Example.com ', 3500), 50);
    assert.equal(live.testBuyerCents('b@c.co', 1277), 50);
    assert.equal(live.testBuyerCents('ph.tester@example.co', 3500), 3500);
    assert.equal(live.testBuyerCents(null, 3500), 3500);
  });
});

describe('chargeMain against a stubbed Payments.AI', () => {
  const realFetch = globalThis.fetch;
  let txnResult = 'approved';
  let calls: string[] = [];
  let customerBodies: any[] = [];

  before(() => {
    process.env.PAI_LIVE_ENABLED = '1';
    process.env.PAI_LIVE_API_KEY = 'k';
    process.env.PAI_LIVE_ORG_ID = 'o';
    globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
      const u = String(url);
      calls.push(`${init?.method ?? 'GET'} ${u.replace(/^https:\/\/[^/]+/, '')}`);
      const json = (data: unknown) =>
        new Response(JSON.stringify({ data }), { status: 200, headers: { 'content-type': 'application/json' } });
      if (u.endsWith('/customers')) {
        customerBodies.push(JSON.parse(String(init?.body)));
        return json({ id: 'cus_TEST' });
      }
      if (u.endsWith('/transactions') && init?.method === 'POST') return json({ id: 'txn_TEST1', result: 'pending' });
      if (u.includes('/transactions/txn_TEST1')) {
        return json({
          id: 'txn_TEST1',
          result: txnResult,
          status: 'completed',
          amount: 47.77,
          paymentInstrument: { id: 'inst_TEST' },
          metadata: { email: 'buyer+test@example.com' },
        });
      }
      // Anything else (Facebook, Google, AWeber…) — accept and ignore.
      return new Response('{}', { status: 200 });
    }) as typeof fetch;
  });
  after(() => {
    globalThis.fetch = realFetch;
  });
  beforeEach(() => {
    calls = [];
    customerBodies = [];
  });

  it('creates the customer with BOTH names, flat, from the name on her card', async () => {
    txnResult = 'declined';
    await live.chargeMain(
      { order: order({ firstName: 'Annie' }), cardToken: 'tok_n', cardName: 'Ann Marie Lee', phone: '+15555550123', smsAnswer: 'no', returnUrl: 'https://x/fb/chat?paiReturn=1', policyBase: 'https://x' },
      deps,
    );
    assert.equal(customerBodies.length, 1);
    assert.deepEqual(customerBodies[0], {
      email: 'buyer+test@example.com',
      firstName: 'Ann',
      lastName: 'Marie Lee',
      phoneNumber: '+15555550123',
    });
  });

  it('a decline fulfils nothing and says declined', async () => {
    txnResult = 'declined';
    const out = await live.chargeMain(
      { order: order(), cardToken: 'tok_1', phone: '+15555550123', smsAnswer: 'yes', returnUrl: 'https://x/fb/chat?paiReturn=1', policyBase: 'https://x' },
      deps,
    );
    assert.equal(out.kind, 'declined');
    // Charged once for the order TOTAL (main + bump), as one transaction.
    const charges = calls.filter((c) => c.startsWith('POST') && c.endsWith('/transactions'));
    assert.equal(charges.length, 1);
  });

  it('an approval goes to the funnel’s own /welcome1 with the txn as the session id', async () => {
    txnResult = 'approved';
    const out = await live.chargeMain(
      { order: order({ firstName: 'Bea' }), cardToken: 'tok_2', phone: '+15555550123', smsAnswer: 'no', returnUrl: 'https://x/fb/chat?paiReturn=1', policyBase: 'https://x' },
      deps,
    );
    assert.equal(out.kind, 'approved');
    if (out.kind === 'approved') {
      assert.equal(out.redirect, '/fb/welcome1?session_id=txn_TEST1');
      assert.equal(out.totalCents, 4777);
    }
  });

  // SMS in-between page for Payments.AI buyers (Lewis, 26 Nov 2026).
  let prevSwitch: string | undefined;
  const restoreSwitch = () => {
    if (prevSwitch === undefined) delete process.env.SMS_CONSENT_FUNNELS;
    else process.env.SMS_CONSENT_FUNNELS = prevSwitch;
  };

  it('a real approval on /fb-tarot lands on /fb-tarot/preparing', async () => {
    prevSwitch = process.env.SMS_CONSENT_FUNNELS;
    process.env.SMS_CONSENT_FUNNELS = 'v1-tarot';
    txnResult = 'approved';
    const out = await live.chargeMain(
      { order: order({ firstName: 'Bea', funnel: 'v1-tarot', hook: 'cards-meant-alone' }), cardToken: 'tok_3', phone: '+15555550123', smsAnswer: 'no', returnUrl: 'https://x/fb-tarot/chat?paiReturn=1', policyBase: 'https://x' },
      deps,
    );
    restoreSwitch();
    assert.equal(out.kind, 'approved');
    if (out.kind === 'approved') assert.equal(out.redirect, '/fb-tarot/preparing?session_id=txn_TEST1');
  });

  it('a real approval on /fb (switch = v1-tarot) still lands on /fb/welcome1', async () => {
    prevSwitch = process.env.SMS_CONSENT_FUNNELS;
    process.env.SMS_CONSENT_FUNNELS = 'v1-tarot';
    txnResult = 'approved';
    const out = await live.chargeMain(
      { order: order({ firstName: 'Bea' }), cardToken: 'tok_4', phone: '+15555550123', smsAnswer: 'no', returnUrl: 'https://x/fb/chat?paiReturn=1', policyBase: 'https://x' },
      deps,
    );
    restoreSwitch();
    assert.equal(out.kind, 'approved');
    if (out.kind === 'approved') assert.equal(out.redirect, '/fb/welcome1?session_id=txn_TEST1');
  });
});

describe('the Payments.AI customer name (support, 5 Nov: needs firstName AND lastName)', () => {
  it('splits the name on her card: first word, then the rest', () => {
    assert.deepEqual(live.customerName('Mary Ann Smith', 'Mary'), { firstName: 'Mary', lastName: 'Ann Smith' });
    assert.deepEqual(live.customerName('  May   M  Logarta ', 'May'), { firstName: 'May', lastName: 'M Logarta' });
  });
  it('one word ⇒ lastName "-" (never empty — an empty one is refused)', () => {
    assert.deepEqual(live.customerName('Cher', 'Cher'), { firstName: 'Cher', lastName: '-' });
  });
  it('no card name (an old page still open) ⇒ her chat name + "-"', () => {
    assert.deepEqual(live.customerName(undefined, 'Ann'), { firstName: 'Ann', lastName: '-' });
    assert.deepEqual(live.customerName('   ', ''), { firstName: 'Friend', lastName: '-' });
  });
  it('strips control characters and caps each part at 50', () => {
    const n = live.customerName('Joe ' + 'x'.repeat(80), 'Joe');
    assert.equal(n.firstName, 'Joe');
    assert.equal(n.lastName.length, 50);
  });
});

describe('idempotency keys', () => {
  it('never exceed Payments.AI’s 50-character cap, for every tag in use', () => {
    for (const tag of ['main', 'upsell1', 'upsell2', 'upsell1-card', 'upsell2-card']) {
      const k = live.idemKey(tag);
      assert.ok(k.length <= 50, `${tag}: ${k.length} chars`);
      assert.notEqual(k, live.idemKey(tag));
    }
  });
});

describe('shipping on the Payments.AI upsell payment', () => {
  const realFetch = globalThis.fetch;
  let patches: Array<{ url: string; body: any }> = [];

  before(() => {
    process.env.PAI_LIVE_API_KEY = 'k';
    process.env.PAI_LIVE_ORG_ID = 'o';
    globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
      const u = String(url);
      if (init?.method === 'PATCH') {
        patches.push({ url: u, body: JSON.parse(String(init.body)) });
        return new Response(JSON.stringify({ data: { id: 'txn_SHIP' } }), { status: 200 });
      }
      return new Response(
        JSON.stringify({ data: { id: 'txn_SHIP', customer: { id: 'cus_SHIP' }, metadata: { product: 'protection_ritual', email: 'b@x.com', originalSession: 'txn_MAIN' } } }),
        { status: 200 },
      );
    }) as typeof fetch;
  });
  after(() => {
    globalThis.fetch = realFetch;
  });
  beforeEach(() => {
    patches = [];
  });

  const addr = { name: 'Ann Lee', line1: '1 Main St', city: 'Austin', state: 'TX', postal: '73301', country: 'US' };

  it('KEEPS the existing metadata — their PATCH replaces the whole object', async () => {
    await live.attachShippingToPaiPayment('txn_SHIP', addr);
    const txnPatch = patches.filter((p) => p.url.includes('/transactions/txn_SHIP'));
    assert.equal(txnPatch.length, 1);
    assert.deepEqual(txnPatch[0].body.metadata, {
      product: 'protection_ritual',
      email: 'b@x.com',
      originalSession: 'txn_MAIN',
      shipping_name: 'Ann Lee',
      shipping_line1: '1 Main St',
      shipping_line2: '',
      shipping_city: 'Austin',
      shipping_state: 'TX',
      shipping_postal: '73301',
      shipping_country: 'US',
    });
  });

  it('also puts the address on her Payments.AI customer (shows on the dashboard today)', async () => {
    await live.attachShippingToPaiPayment('txn_SHIP', addr);
    const cus = patches.filter((p) => p.url.includes('/customers/cus_SHIP'));
    assert.equal(cus.length, 1);
    assert.deepEqual(cus[0].body, {
      address: { address1: '1 Main St', address2: '', city: 'Austin', region: 'TX', zip: '73301', country: 'US' },
    });
  });

  it('never touches a Stripe id or an empty address', async () => {
    await live.attachShippingToPaiPayment('pi_STRIPE', addr);
    await live.attachShippingToPaiPayment('txn_SHIP', undefined);
    await live.attachShippingToPaiPayment('txn_SHIP', { ...addr, line1: '' });
    assert.equal(patches.length, 0);
  });
});

// ── SMS in-between page for Payments.AI buyers (Lewis, 26 Nov 2026) ──────────
// An approved main payment goes to <funnel>/preparing exactly when the Stripe
// success_url would (same SMS_CONSENT_FUNNELS switch); every other funnel keeps
// its exact /welcome1 URL.
describe('after an approved main payment — /preparing vs /welcome1', () => {
  let saved: string | undefined;
  before(() => { saved = process.env.SMS_CONSENT_FUNNELS; });
  after(() => {
    if (saved === undefined) delete process.env.SMS_CONSENT_FUNNELS;
    else process.env.SMS_CONSENT_FUNNELS = saved;
  });

  it('switch = v1-tarot ⇒ /fb-tarot goes to /preparing, /fb stays on /welcome1', () => {
    process.env.SMS_CONSENT_FUNNELS = 'v1-tarot';
    assert.equal(live.afterMainRedirect('v1-tarot', 'txn_A', deps), '/fb-tarot/preparing?session_id=txn_A');
    assert.equal(live.afterMainRedirect('v1-fb', 'txn_A', deps), '/fb/welcome1?session_id=txn_A');
    assert.equal(live.afterMainRedirect(undefined, 'txn_A', deps), '/welcome1?session_id=txn_A');
  });

  it('switch off ⇒ every funnel keeps /welcome1 (exactly the old URL)', () => {
    delete process.env.SMS_CONSENT_FUNNELS;
    assert.equal(live.afterMainRedirect('v1-tarot', 'txn_A', deps), '/fb-tarot/welcome1?session_id=txn_A');
    assert.equal(live.afterMainRedirect('v1-fb', 'txn_A', deps), '/fb/welcome1?session_id=txn_A');
  });

  it('switch = v1-tarot,v1-fb ⇒ both go to /preparing (the switch alone decides)', () => {
    process.env.SMS_CONSENT_FUNNELS = 'v1-tarot,v1-fb';
    assert.equal(live.afterMainRedirect('v1-fb', 'txn_A', deps), '/fb/preparing?session_id=txn_A');
  });

  it('the session id is URL-encoded', () => {
    process.env.SMS_CONSENT_FUNNELS = 'v1-tarot';
    assert.equal(live.afterMainRedirect('v1-tarot', 'txn_a&b', deps), '/fb-tarot/preparing?session_id=txn_a%26b');
  });

});

describe('paiPaidOrderForSmsPage — only real txn ids, never throws', () => {
  it('non-txn / malformed ids ⇒ null without touching the DB', async () => {
    for (const id of [undefined, null, 42, '', 'cs_live_abcdefghijklmnop', 'txn_', "txn_a';--"]) {
      assert.equal(await live.paiPaidOrderForSmsPage(id), null);
    }
  });
  it('DB unreachable ⇒ null (the page just moves her on to Upsell 1)', async () => {
    assert.equal(await live.paiPaidOrderForSmsPage('txn_abcdefghijklmnopqrstuvwxyz'), null);
  });
});
