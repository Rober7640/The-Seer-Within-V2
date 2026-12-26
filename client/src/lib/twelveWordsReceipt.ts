// Offer 14 — The Twelve Words: the receipt page's order lookup.
//
// Copy spec: improve-v1/v1-one-time-BEs/docs/14/booking-page/14-T1-thank-you-page.md
// Tests: twelveWordsReceipt.test.ts
//
// 11's receipt (lib/unsentLetterReceipt.ts) with 14's offer key and words, and 12's chat gift:
// 15 free minutes with Evelyn (Joel, 2026-12-26).
//
// ⛔ THE RULE: never print receipt lines or the bump's P.S. for an order that wasn't verified as
// THIS offer's, and paid. So the page has exactly two final shapes:
//   verified   — the server returned a paid twelve-words order for this ?s=;
//   unverified — anything else: no ?s=, 400/404 (not this offer's order), a refunded or cancelled
//                row, a body that isn't JSON, or an order for another offer — and, once the poll
//                window closes, a 402 (not paid yet) or a 5xx/offline that never cleared.
//
// The poll exists for one race: Stripe's success_url (via the upsells) can land her here before
// the paid webhook has written the row.

import { displayName } from './upsellCopy/types';

export const TWELVE_WORDS_OFFER = 'twelve-words' as const;

// 14-T3's subject and 14-T4's, word for word (the test reads the docs). With no name the
// title reads "dear — your twelve words are written out".
export const EMAIL_SUBJECTS = {
  confirmed: 'Your Twelve Words reading is confirmed',
  delivered: (name: string): string => `${name} — your twelve words are written out`,
} as const;

// The bump buyer's P.S. (14-T1), word for word. ⭐ The Answer is the last page of her PDF.
export const RECEIPT_BUMP_PS =
  "P.S. You added The Answer. It's the last page of your reading. Read your twelve cards first, and then it'll make sense.";

/** The P.S. for this order: bump buyers only, otherwise nothing. */
export function receiptPostscript(order: Pick<VerifiedWordsOrder, 'bumpPurchased'>): string | null {
  return order.bumpPurchased === true ? RECEIPT_BUMP_PS : null;
}

export interface VerifiedWordsOrder {
  firstName: string | null;
  /** She took The Answer. Only a literal `true` from the server counts. */
  bumpPurchased: boolean;
  /** The reading has already gone out (`deliveredAt` set). */
  delivered: boolean;
}

export type UnverifiedReason = 'missing' | 'not-found' | 'unpaid' | 'error';

export type WordsReceiptState =
  | { kind: 'verified'; order: VerifiedWordsOrder }
  | { kind: 'unverified'; reason: UnverifiedReason };

/** One lookup's answer: final, or worth asking again until the window closes. */
export type WordsReceiptAttempt = WordsReceiptState | { kind: 'pending'; reason: 'unpaid' | 'error' };

export type ReceiptFetch = (
  url: string,
) => Promise<{ status: number; ok: boolean; json: () => Promise<unknown> }>;

export function orderLookupUrl(sessionId: string): string {
  return `/api/backend/order/${encodeURIComponent(sessionId)}?offer=${TWELVE_WORDS_OFFER}`;
}

const unverified = (reason: UnverifiedReason): WordsReceiptState => ({ kind: 'unverified', reason });

/** The `?s=` the upsell chain hands over (Stripe's own `?session_id=` accepted as well). */
export function receiptSessionId(search: string): string | null {
  const params = new URLSearchParams(search);
  const id = params.get('s') || params.get('session_id');
  return id && id.trim() ? id.trim() : null;
}

/** ONE lookup. 402 and 5xx/offline are `pending` — the poll asks again. */
export async function lookupWordsReceipt(
  sessionId: string,
  fetchImpl: ReceiptFetch = (url) => fetch(url),
): Promise<WordsReceiptAttempt> {
  let response: Awaited<ReturnType<ReceiptFetch>>;
  try {
    response = await fetchImpl(orderLookupUrl(sessionId));
  } catch {
    return { kind: 'pending', reason: 'error' };
  }

  if (response.status === 402) return { kind: 'pending', reason: 'unpaid' };
  if (response.status === 400 || response.status === 404) return unverified('not-found');
  if (!response.ok) return { kind: 'pending', reason: 'error' };

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return unverified('error');
  }

  const order = (body as { order?: unknown } | null)?.order as Record<string, unknown> | null | undefined;
  // Defence in depth: the server already filters on ?offer=, but a receipt must never print
  // another offer's order whatever comes back.
  if (!order || typeof order !== 'object' || order.offer !== TWELVE_WORDS_OFFER) {
    return unverified('not-found');
  }
  // A refunded or cancelled row is not a reading on its way.
  if (order.status !== 'paid') return unverified('unpaid');

  return {
    kind: 'verified',
    order: {
      firstName: typeof order.firstName === 'string' ? order.firstName : null,
      bumpPurchased: order.bumpPurchased === true,
      delivered: typeof order.deliveredAt === 'string' && order.deliveredAt.length > 0,
    },
  };
}

/** Every 2 s, up to ~40 s — the window 04's and 08's receipts tolerate. */
export const RECEIPT_POLL_MS = 2_000;
export const RECEIPT_POLL_WINDOW_MS = 40_000;

export interface PollOptions {
  fetchImpl?: ReceiptFetch;
  intervalMs?: number;
  windowMs?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  /** Stop early (the page unmounted, or ?s= changed). The result is then discarded. */
  isCancelled?: () => boolean;
}

/**
 * Load the receipt for a session id, polling through the webhook race. Resolves to a FINAL
 * state: `pending` turns into `unverified` with its reason once the window closes.
 */
export async function loadWordsReceipt(
  sessionId: string | null | undefined,
  options: PollOptions = {},
): Promise<WordsReceiptState> {
  const id = sessionId?.trim();
  if (!id) return unverified('missing');

  const {
    fetchImpl,
    intervalMs = RECEIPT_POLL_MS,
    windowMs = RECEIPT_POLL_WINDOW_MS,
    now = () => Date.now(),
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    isCancelled = () => false,
  } = options;
  const deadline = now() + windowMs;

  for (;;) {
    const attempt = await lookupWordsReceipt(id, fetchImpl);
    if (attempt.kind !== 'pending') return attempt;
    if (isCancelled() || now() + intervalMs > deadline) return unverified(attempt.reason);
    await sleep(intervalMs);
    if (isCancelled()) return unverified(attempt.reason);
  }
}

// ── The gift: 15 free minutes with Evelyn (14-T1-gift, Joel 2026-12-26) ───────────────────
// ⚠ Must match server/lib/twelveWordsTyGift.ts and EvelynLanderPage.tsx (a test holds all three).
export const TWELVE_WORDS_TY_CAMPAIGN = 'be14-ty-evelyn';
const GIFT_UTM = `campaign=${TWELVE_WORDS_TY_CAMPAIGN}&utm_source=be14_ty&utm_medium=thankyou&utm_campaign=evelyn_15`;

export const WORDS_GIFT = {
  writing: 'While I write your words out, come and talk to me. The first 15 minutes are on me.',
  delivered: "Once you've read your twelve words, come and talk to me. The first 15 minutes are on me.",
  stubLabel: 'Free',
  stubAmount: '15 min',
  eyebrow: 'Gift voucher',
  title: '15 minutes of free chat',
  withName: 'with Evelyn Cross',
  // 12's card: her headline, three things to bring, the voucher and the claim button.
  // ⛔ Nothing here may invite her to ask Evelyn for the words or who said them: the chat never does.
  headline: 'Come and talk to me',
  bring: [
    "Tell me what you've been putting off",
    "Bring the question that's been on your mind",
  ],
  bringWriting: "Ask me where to start, once your reading's in",
  bringDelivered: 'Ask me where to start with your reading',
  button: 'Claim my 15 free minutes',
  note: 'A private chat, just you and me. Your 15 minutes are already set aside.',
} as const;

/** "Come and talk to me, Sarah." Without a usable first name, just the invitation. */
export function wordsGiftHeadline(firstName: string | null): string {
  return firstName ? `${WORDS_GIFT.headline}, ${firstName}.` : `${WORDS_GIFT.headline}.`;
}

/** The three things to bring. The last one follows whether her reading has gone out. */
export function wordsGiftBring(order: Pick<VerifiedWordsOrder, 'delivered'>): string[] {
  return [...WORDS_GIFT.bring, order.delivered ? WORDS_GIFT.bringDelivered : WORDS_GIFT.bringWriting];
}

/** The line over the voucher. It must not say she's still writing out words that have gone out. */
export function wordsGiftLine(order: Pick<VerifiedWordsOrder, 'delivered'>): string {
  return order.delivered ? WORDS_GIFT.delivered : WORDS_GIFT.writing;
}

export const GIFT_HANDOFF_URL = '/api/backend/twelve-words/gift-handoff';

/**
 * Where the voucher's button goes, from the server's answer: a login link for a buyer with a V2
 * account, a prefilled signup otherwise. Null for anything else, and the page then shows no
 * voucher: without her email the gift can't find her order, so it would be a promise that fails.
 */
export function wordsGiftHref(handoff: unknown): string | null {
  const h = handoff as { mode?: unknown; token?: unknown; email?: unknown; firstName?: unknown } | null;
  if (h?.mode === 'login' && typeof h.token === 'string' && h.token) {
    return `/evelyn?token=${encodeURIComponent(h.token)}&${GIFT_UTM}`;
  }
  if (h?.mode === 'signup' && typeof h.email === 'string' && h.email) {
    const q = new URLSearchParams({ email: h.email });
    if (typeof h.firstName === 'string' && h.firstName) q.set('name', h.firstName);
    return `/evelyn?${GIFT_UTM}&${q.toString()}`;
  }
  return null;
}

export type GiftFetch = (
  url: string,
  init: RequestInit,
) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

/** The voucher's link for this order, or null. Never throws: a failure is just no voucher. */
export async function loadWordsGiftHref(
  sessionId: string,
  fetchImpl: GiftFetch = (url, init) => fetch(url, init),
): Promise<string | null> {
  try {
    const response = await fetchImpl(GIFT_HANDOFF_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId }),
    });
    return response.ok ? wordsGiftHref(await response.json()) : null;
  } catch {
    return null;
  }
}

/** Her name, or Evelyn's own fallback. "Friend" is the checkout placeholder, not a name. */
export function receiptFirstName(firstName: string | null | undefined): string {
  return displayName(firstName, ['Friend']) || 'dear';
}
