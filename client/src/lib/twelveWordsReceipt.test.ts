// Offer 14 — The Twelve Words: the receipt's order lookup, poll and copy.
//
//   npx vitest run client/src/lib/twelveWordsReceipt.test.ts
//
// Copy sources: docs/14/booking-page/14-T1-thank-you-page.md, docs/14/order-emails/14-T3, 14-T4.

import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
  EMAIL_SUBJECTS,
  GIFT_HANDOFF_URL,
  RECEIPT_BUMP_PS,
  TWELVE_WORDS_TY_CAMPAIGN,
  WORDS_GIFT,
  loadWordsGiftHref,
  wordsGiftBring,
  wordsGiftHeadline,
  wordsGiftHref,
  wordsGiftLine,
  loadWordsReceipt,
  lookupWordsReceipt,
  orderLookupUrl,
  receiptFirstName,
  receiptPostscript,
  receiptSessionId,
  type ReceiptFetch,
} from './twelveWordsReceipt';

const file = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const flat = (s: string) => s.replace(/[`*]/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const DOCS = '../../../improve-v1/v1-one-time-BEs/docs/14';
const T1 = flat(file(`${DOCS}/booking-page/14-T1-thank-you-page.md`));
const T3 = flat(file(`${DOCS}/order-emails/14-T3-confirmation.md`));
const T4 = flat(file(`${DOCS}/order-emails/14-T4-delivery.md`));
const PAGE = flat(file('../pages/offers/twelve-words/ThankYouPage.tsx'));

const reply = (status: number, body: unknown = {}): ReceiptFetch =>
  vi.fn(async () => ({ status, ok: status >= 200 && status < 300, json: async () => body }));

const paid = (o: Record<string, unknown> = {}) => ({
  order: { offer: 'twelve-words', status: 'paid', firstName: 'Sarah', bumpPurchased: false, deliveredAt: null, ...o },
});

describe('the words', () => {
  it('T3’s subject and T4’s title are word for word what T1 prints', () => {
    expect(T1).toContain(EMAIL_SUBJECTS.confirmed);
    expect(T3).toContain(EMAIL_SUBJECTS.confirmed);
    const title = EMAIL_SUBJECTS.delivered('%FIRSTNAME%');
    for (const doc of [T1, T3, T4]) expect(doc).toContain(title);
  });

  it('with no name the title reads "dear — your twelve words are written out"', () => {
    expect(EMAIL_SUBJECTS.delivered(receiptFirstName(null))).toBe('dear — your twelve words are written out');
    expect(T1).toContain('dear — your twelve words are written out');
  });

  it('the P.S. is T1’s, word for word', () => {
    expect(T1).toContain(RECEIPT_BUMP_PS);
  });

  it.each([
    "You could have left this alone. You asked what was said instead, and I'm glad you did.",
    "Your twelve are on my table now, and I've started.",
    "They're written out, and your reading's been sent. Look for this title:",
    "There's nothing else to do. You don't have to ask anyone about it.",
    "I can't show your order on this page just now.",
    'Confirming your order.',
  ])('the page prints: %s', (line) => {
    expect(T1).toContain(line);
    expect(PAGE).toContain(line);
  });

  it('no time of day, no price, no sell, no banned word on the page', () => {
    expect(PAGE).not.toMatch(/\btonight\b|\btomorrow\b|by morning|\$\d|\bnumerolog|\bjourney|\benergy|\bclearing/i);
  });
});

describe('the gift (14-T1-gift)', () => {
  const DOC = flat(file(`${DOCS}/booking-page/14-T1-gift.md`));

  it('the doc carries every line of the card', () => {
    for (const line of [WORDS_GIFT.writing, WORDS_GIFT.delivered]) expect(DOC).toContain(line);
    expect(DOC).toContain(`${WORDS_GIFT.stubLabel} · ${WORDS_GIFT.stubAmount}`);
    expect(DOC).toContain(`${WORDS_GIFT.eyebrow} · ${WORDS_GIFT.title} · ${WORDS_GIFT.withName}`);
    expect(DOC).toContain(`${WORDS_GIFT.button} →`);
    for (const line of [...WORDS_GIFT.bring, WORDS_GIFT.bringWriting, WORDS_GIFT.bringDelivered, WORDS_GIFT.note]) {
      expect(DOC).toContain(line);
    }
    expect(DOC).toContain(wordsGiftHeadline('Sarah'));
    expect(DOC).toContain(wordsGiftHeadline(null));
  });

  it('the voucher, button and third lines are 12’s', async () => {
    const { NUMBERS_GIFT } = await import('./luckyNumbersReceipt');
    const pick = (g: typeof WORDS_GIFT | typeof NUMBERS_GIFT) => [
      g.stubLabel, g.stubAmount, g.eyebrow, g.title, g.withName, g.headline, g.button, g.note,
      g.bringWriting, g.bringDelivered, g.bring[1],
    ];
    expect(pick(WORDS_GIFT)).toEqual(pick(NUMBERS_GIFT));
  });

  it('the lines follow whether the reading has gone out', () => {
    expect(wordsGiftLine({ delivered: false })).toBe(WORDS_GIFT.writing);
    expect(wordsGiftLine({ delivered: true })).toBe(WORDS_GIFT.delivered);
    expect(wordsGiftBring({ delivered: false })).toEqual([...WORDS_GIFT.bring, WORDS_GIFT.bringWriting]);
    expect(wordsGiftBring({ delivered: true })).toEqual([...WORDS_GIFT.bring, WORDS_GIFT.bringDelivered]);
  });

  it('nothing on the card asks who said it, or promises the words from the chat', () => {
    for (const line of Object.values(WORDS_GIFT).flat()) expect(line).not.toMatch(/who said|who it was|\$\d/i);
  });

  it('login link or prefilled signup, under 14’s tag', () => {
    expect(wordsGiftHref({ mode: 'login', token: 'a b' })).toBe(
      '/evelyn?token=a%20b&campaign=be14-ty-evelyn&utm_source=be14_ty&utm_medium=thankyou&utm_campaign=evelyn_15',
    );
    const signup = wordsGiftHref({ mode: 'signup', email: 'sarah@example.com', firstName: 'Sarah' });
    expect(signup).toContain('/evelyn?campaign=be14-ty-evelyn&');
    expect(signup).toContain('email=sarah%40example.com&name=Sarah');
  });

  it.each([null, {}, { mode: 'login' }, { mode: 'signup' }, { error: 'Order not found' }])('%j: no link', (reply) => {
    expect(wordsGiftHref(reply)).toBeNull();
  });

  it('asks 14’s own handoff, and a failure is no voucher', async () => {
    expect(GIFT_HANDOFF_URL).toBe('/api/backend/twelve-words/gift-handoff');
    expect(await loadWordsGiftHref('cs_1', async () => ({ ok: false, json: async () => ({}) }))).toBeNull();
    expect(await loadWordsGiftHref('cs_1', async () => { throw new Error('offline'); })).toBeNull();
  });

  it('receipt, lander and server hold the same tag', () => {
    expect(TWELVE_WORDS_TY_CAMPAIGN).toBe('be14-ty-evelyn');
    expect(file('../pages/EvelynLanderPage.tsx')).toContain(`"${TWELVE_WORDS_TY_CAMPAIGN}"`);
    expect(file('../../../server/lib/twelveWordsTyGift.ts')).toContain(`TWELVE_WORDS_TY_CAMPAIGN = '${TWELVE_WORDS_TY_CAMPAIGN}'`);
  });
});

describe('no name', () => {
  it('neither the receipt nor the two emails promise who said it', () => {
    const emails = [T3, T4].map((t) => t.slice(t.indexOf('Dear %FIRSTNAME%'), t.indexOf('## Build notes')));
    for (const text of [PAGE.slice(PAGE.indexOf('function FallbackReceipt')), ...emails]) {
      expect(text).not.toMatch(/who said|who it was/i);
    }
  });
});

describe('receiptPostscript', () => {
  it('bump buyers only', () => {
    expect(receiptPostscript({ bumpPurchased: true })).toBe(RECEIPT_BUMP_PS);
    expect(receiptPostscript({ bumpPurchased: false })).toBeNull();
  });
});

describe('receiptFirstName', () => {
  it('her name, or dear; "Friend" is a placeholder, not a name', () => {
    expect(receiptFirstName('Sarah')).toBe('Sarah');
    expect(receiptFirstName(null)).toBe('dear');
    expect(receiptFirstName('')).toBe('dear');
    expect(receiptFirstName('Friend')).toBe('dear');
  });
});

describe('receiptSessionId', () => {
  it('takes ?s= or Stripe’s ?session_id=', () => {
    expect(receiptSessionId('?s=cs_1')).toBe('cs_1');
    expect(receiptSessionId('?session_id=cs_2')).toBe('cs_2');
    expect(receiptSessionId('')).toBeNull();
    expect(receiptSessionId('?s=%20')).toBeNull();
  });
});

describe('lookupWordsReceipt', () => {
  it('asks for this offer only', () => {
    expect(orderLookupUrl('cs/1')).toBe('/api/backend/order/cs%2F1?offer=twelve-words');
  });

  it('a paid order of this offer is verified', async () => {
    expect(await lookupWordsReceipt('cs_1', reply(200, paid({ bumpPurchased: true })))).toEqual({
      kind: 'verified',
      order: { firstName: 'Sarah', bumpPurchased: true, delivered: false },
    });
  });

  it('deliveredAt turns on the delivered variant', async () => {
    const result = await lookupWordsReceipt('cs_1', reply(200, paid({ deliveredAt: '2026-11-02T10:00:00Z' })));
    expect(result).toMatchObject({ kind: 'verified', order: { delivered: true } });
  });

  it('only a literal true is a bump', async () => {
    const result = await lookupWordsReceipt('cs_1', reply(200, paid({ bumpPurchased: 'true' })));
    expect(result).toMatchObject({ order: { bumpPurchased: false } });
  });

  it.each([
    ['another offer', reply(200, paid({ offer: 'twin-flame' })), { kind: 'unverified', reason: 'not-found' }],
    ['refunded', reply(200, paid({ status: 'refunded' })), { kind: 'unverified', reason: 'unpaid' }],
    ['400', reply(400), { kind: 'unverified', reason: 'not-found' }],
    ['404', reply(404), { kind: 'unverified', reason: 'not-found' }],
    ['402 asks again', reply(402), { kind: 'pending', reason: 'unpaid' }],
    ['500 asks again', reply(500), { kind: 'pending', reason: 'error' }],
  ])('%s', async (_name, fetchImpl, expected) => {
    expect(await lookupWordsReceipt('cs_1', fetchImpl)).toEqual(expected);
  });

  it('a body that is not JSON is unverified', async () => {
    const fetchImpl: ReceiptFetch = async () => ({ status: 200, ok: true, json: async () => { throw new Error('html'); } });
    expect(await lookupWordsReceipt('cs_1', fetchImpl)).toEqual({ kind: 'unverified', reason: 'error' });
  });

  it('offline asks again', async () => {
    const fetchImpl: ReceiptFetch = async () => { throw new Error('offline'); };
    expect(await lookupWordsReceipt('cs_1', fetchImpl)).toEqual({ kind: 'pending', reason: 'error' });
  });
});

describe('loadWordsReceipt', () => {
  it('no session id fetches nothing', async () => {
    const fetchImpl = reply(200, paid());
    expect(await loadWordsReceipt(null, { fetchImpl })).toEqual({ kind: 'unverified', reason: 'missing' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('polls through the webhook race, then verifies', async () => {
    let calls = 0;
    const fetchImpl: ReceiptFetch = async () => {
      calls += 1;
      return calls < 3
        ? { status: 402, ok: false, json: async () => ({}) }
        : { status: 200, ok: true, json: async () => paid() };
    };
    const result = await loadWordsReceipt('cs_1', { fetchImpl, sleep: async () => {} });
    expect(result.kind).toBe('verified');
    expect(calls).toBe(3);
  });

  it('gives up when the window closes', async () => {
    let t = 0;
    const result = await loadWordsReceipt('cs_1', {
      fetchImpl: reply(402),
      now: () => t,
      sleep: async (ms) => { t += ms; },
    });
    expect(result).toEqual({ kind: 'unverified', reason: 'unpaid' });
  });
});
