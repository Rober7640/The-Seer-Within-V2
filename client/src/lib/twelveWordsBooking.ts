// Offer 14 — The Twelve Words, a twelve-card reading by Evelyn Cross: the booking page's copy and
// its checkout helpers, in one place. 11's shape (lib/unsentLetterBooking.ts).
//
// Copy specs: improve-v1/v1-one-time-BEs/docs/14/booking-page/14-C1-booking-page.md (page)
//             improve-v1/v1-one-time-BEs/docs/14/booking-page/14-C3-order-bump.md (bump)
// Change the doc first, then this file. Tests: twelveWordsBooking.test.ts (reads the docs).
//
// ⛔ NEVER say or promise WHO said it (Joel, 2026-12-26). The page sells what was said, why it was
// said, and the twelve words that replace it.
//
// ⛔ She gives two things here: her birth name and date of birth. They go to OUR server and
// be_order_intake, NEVER to Stripe. Her first name is the letter's ?fn=, with no field, and it
// stays off Stripe too (`piiOutOfStripe`).
//
// ⛔ Numerology is hidden logic on 14 (Joel, 2026-12-26), as on 11: her date picks the twelve words and
// her birth name shows what they have blocked, but no number is ever mentioned. REASON_LINE is 14's own and must stay true.
//
// ⚠ VOICE. Plain second person. The bump and the button are in HER voice. ⛔ Never the word "buy".

import type { BackendCheckoutRequest } from './backendCheckout';
import { BACKEND_OFFER_CATALOG, TWELVE_WORDS_BUMP_CENTS, priceLabel } from '@shared/backendOffers';
import {
  EMPTY_INTAKE,
  FIELDS,
  checkIntake,
  fieldForServerCode,
  intakeFilled,
  totalLabel,
  type IntakeProblems,
  type UnsentLetterIntake,
} from './unsentLetterBooking';

export { TWELVE_WORDS_BUMP_CENTS, priceLabel } from '@shared/backendOffers';
// The same two fields, asked in the same words under the same rules as 11 — one copy, not two.
export { FIELD_ERRORS } from './unsentLetterBooking';
export { EMPTY_INTAKE, FIELDS, checkIntake, fieldForServerCode, intakeFilled, totalLabel };
export type { IntakeProblems };
export type TwelveWordsIntake = UnsentLetterIntake;

export const TWELVE_WORDS_OFFER = 'twelve-words' as const;

const pricing = BACKEND_OFFER_CATALOG[TWELVE_WORDS_OFFER].pricing;
/** From the catalog, never typed. */
export const TWELVE_WORDS_PRICE_CENTS = pricing.model === 'fixed' ? pricing.priceCents : 0;

/** Evelyn's reason for asking, at the top of the white sheet. 14's own, not 11's. */
export const REASON_LINE = {
  quote: 'Your date tells me where to look. Your birth name tells me the rest.',
  signature: 'Evelyn',
} as const;

export const TAB_TITLE = 'The Twelve Words — your reading | The Seer Within';

export const PAGE_HEADER = {
  eyebrow: 'Evelyn Cross',
  title: 'What was said about you',
  subline: 'Evelyn writes out the twelve words, why they were said, and the twelve that replace them.',
} as const;

/** Beside the price. "You don't have to face anyone" sits here on purpose: it's her worry. */
export const PRICE_NOTES = [
  'Paid once',
  'Your reading in about 24 hours',
  "You don't have to face anyone",
] as const;

// The order bump — The Answer (14-C3). ⭐ The last page of her PDF, so nothing separate arrives.
// ⛔ Never pre-checked: a pre-selected paid add-on is a negative option under FTC and
// card-network rules. ⛔ Not a speed bump.
export const BUMP = {
  label: 'Yes, get my answer ready',
  priceLabel: `+${priceLabel(TWELVE_WORDS_BUMP_CENTS)}`,
  noteName: 'The Answer',
  noteAfter: 'is one page for the next time I hear it said: four words I say in my head. Nobody else will know.',
} as const;

export const CHECKOUT = {
  totalLabel: 'Total',
  button: 'TELL ME WHAT WAS SAID',
  lockedHint: 'Fill in both boxes to continue.',
  trust: ['Secure payment is next'],
  refundLabel: 'Refund policy',
  refundHref: '/refund',
  supportEmail: 'hi@theseerwithin.com',
} as const;

/** Back from the secure checkout page. */
export const CANCELLED_LINE = "You haven't been charged. Your details are still here.";

export const WHAT_YOU_GET = {
  heading: 'What you get',
  items: [
    'Your twelve cards. Each one gives up one word, until the whole sentence is written out.',
    'Why it was said: to protect you, or to keep you small. You get one flat answer.',
    'What it has kept you from, worked out from your birth name.',
    'The twelve words that replace it.',
    'A link to your reading, by email, in about 24 hours.',
  ],
  // ⭐ Tells her there is no name before she pays, so nobody books expecting one.
  closing:
    "The reading doesn't name anyone. You don't have to ask your family, and you don't have to have it out with anybody.",
} as const;

// ─── Helpers ───────────────────────────────────────────────────────────────────────────────

/** The Total line, plus the bump while ticked. */
export function twelveWordsTotalCents(bump: boolean): number {
  return TWELVE_WORDS_PRICE_CENTS + (bump ? TWELVE_WORDS_BUMP_CENTS : 0);
}

/**
 * What the button sends to beginBackendCheckout.
 *
 * ⛔ Posts NO price: the server reads it from the catalog. Her birth details and ?fn= go to our
 * server, which parks them on be_order_intake. Only ?c= rides into Stripe metadata.
 */
export function twelveWordsCheckoutRequest(from: {
  firstName: string | null;
  letterCode: string | null;
  bump: boolean;
  fullBirthName: string;
  dateOfBirth: string;
}): BackendCheckoutRequest {
  return {
    offer: TWELVE_WORDS_OFFER,
    treatment: 'page',
    bump: from.bump === true,
    firstName: from.firstName,
    letterCode: from.letterCode,
    fullBirthName: from.fullBirthName,
    dateOfBirth: from.dateOfBirth,
  };
}

// ─── Her details across a Stripe cancel ────────────────────────────────────────────────────
// ⛔ sessionStorage only: never the URL, never localStorage. Written on the press that leaves for
// Stripe, read back only on ?cancelled=1, and gone on any other load and on the receipt. The bump
// is never stored. Its own key, so 11's, 12's and 14's never cross.

const INTAKE_KEY = 'be14_intake';

type IntakeStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function sessionStore(): IntakeStore | null {
  try {
    return window.sessionStorage;
  } catch {
    return null; // Private mode or no window. A per-tab convenience only.
  }
}

export function saveIntake(intake: TwelveWordsIntake, store = sessionStore()): void {
  try {
    store?.setItem(INTAKE_KEY, JSON.stringify(intake));
  } catch {
    /* a per-tab convenience only */
  }
}

export function restoreIntake(store = sessionStore()): TwelveWordsIntake {
  try {
    const raw = store?.getItem(INTAKE_KEY);
    if (!raw) return EMPTY_INTAKE;
    const v = JSON.parse(raw) as Partial<TwelveWordsIntake>;
    const s = (x: unknown) => (typeof x === 'string' ? x : '');
    return { birthName: s(v.birthName), month: s(v.month), day: s(v.day), year: s(v.year) };
  } catch {
    return EMPTY_INTAKE;
  }
}

export function forgetIntake(store = sessionStore()): void {
  try {
    store?.removeItem(INTAKE_KEY);
  } catch {
    /* a per-tab convenience only */
  }
}
