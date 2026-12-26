// The backend deck's offers, keyed by the URL prefix each one lives at.
//
// Every offer in the deck (02 Twin Flame, 03 Judgement Day, and whatever
// follows) mounts the SAME shared upsell components at its own prefix and
// differs only in the copy object it resolves to. So the resolution is a table
// lookup, not a chain of `if (isXOffer())` branches — adding an offer means
// adding one row here plus one file under ./upsellCopy/.
//
// A path outside every registered prefix gets V1's conversation, which is what
// the six live funnels run.
//
// ⚠ The prefixes themselves live in lib/funnel.ts, not here, so that
// funnelPath() can route /welcome1 → /welcome2 → /success inside an offer
// without importing any copy. Keep it that way — the import must not go both
// directions.

import { backendOfferPrefix, TWIN_FLAME_PREFIX } from "@/lib/funnel";
import type { Upsell1Copy, Upsell2Copy } from "./upsellCopy/types";
import { V1_UPSELL1, V1_UPSELL2 } from "./upsellCopy/v1";
import { TWIN_FLAME_UPSELL1, TWIN_FLAME_UPSELL2 } from "./upsellCopy/twinFlame";
import type { BackendOfferKey } from "@shared/backendOffers";
import { JUDGEMENT_UPSELL1, JUDGEMENT_UPSELL2 } from "./upsellCopy/judgement";
import { PIXIU_UPSELL1, PIXIU_UPSELL2 } from "./upsellCopy/pixiu";
import { HEART_CLEANSER_UPSELL1, HEART_CLEANSER_UPSELL2 } from "./upsellCopy/heartCleanser";
import { SOULMATE_INITIALS_UPSELL1, SOULMATE_INITIALS_UPSELL2 } from "./upsellCopy/soulmateInitials";
import { TEA_READING_UPSELL1, TEA_READING_UPSELL2 } from "./upsellCopy/teaReading";
import { UNSENT_LETTER_UPSELL1, UNSENT_LETTER_UPSELL2 } from "./upsellCopy/unsentLetter";
import { LUCKY_NUMBERS_UPSELL1, LUCKY_NUMBERS_UPSELL2 } from "./upsellCopy/luckyNumbers";
import { TWELVE_WORDS_UPSELL1, TWELVE_WORDS_UPSELL2 } from "./upsellCopy/twelveWords";

interface BackendOfferCopy {
  upsell1: Upsell1Copy;
  upsell2: Upsell2Copy;
  // Base l10n data-twin key. When set, the shared upsell pages read this offer's copy
  // through pick(`${twin}.upsell1`, …) so a non-English visitor gets the translated
  // overlay; English returns the object unchanged. Absent ⇒ the offer is English-only.
  twin?: string;
}

const OFFERS: Record<string, BackendOfferCopy> = {
  [TWIN_FLAME_PREFIX]: {
    upsell1: TWIN_FLAME_UPSELL1,
    upsell2: TWIN_FLAME_UPSELL2,
    twin: 'twinflame',
  },
};

function offerFor(pathname?: string): BackendOfferCopy | undefined {
  const prefix = backendOfferPrefix(pathname);
  return prefix ? OFFERS[prefix] : undefined;
}

// Resolved from the URL, like every other per-funnel behaviour in the shared V1
// components.
export function upsell1Copy(pathname?: string): Upsell1Copy {
  const offer = offerFor(pathname);
  if (offer) return offer.twin ? pick(`${offer.twin}.upsell1`, offer.upsell1) : offer.upsell1;
  return pick("upsell1.v1", V1_UPSELL1);
}

export function upsell2Copy(pathname?: string): Upsell2Copy {
  const offer = offerFor(pathname);
  if (offer) return offer.twin ? pick(`${offer.twin}.upsell2`, offer.upsell2) : offer.upsell2;
  return pick("upsell2.v1", V1_UPSELL2);
}

/**
 * The pitch registry keyed by OFFER, for the shared /offers/upsell/ pages, which
 * resolve the offer from the booking session (not the URL). The pathname-based
 * upsell1Copy/upsell2Copy above stay for 02's own prefix-mounted pages.
 */
// Offers still in development (07) have no upsell copy or route yet.
// Keep them absent rather than borrowing another purchased product's pitch.
export const BACKEND_UPSELL_PITCH: Partial<Record<BackendOfferKey, BackendOfferCopy>> = {
  'twin-flame': { upsell1: TWIN_FLAME_UPSELL1, upsell2: TWIN_FLAME_UPSELL2, twin: 'twinflame' },
  'judgement-day': { upsell1: JUDGEMENT_UPSELL1, upsell2: JUDGEMENT_UPSELL2 },
  'tea-reading': { upsell1: TEA_READING_UPSELL1, upsell2: TEA_READING_UPSELL2 },
  'pixiu-bracelet': { upsell1: PIXIU_UPSELL1, upsell2: PIXIU_UPSELL2 },
  'heart-cleanser': { upsell1: HEART_CLEANSER_UPSELL1, upsell2: HEART_CLEANSER_UPSELL2 },
  'soulmate-initials': { upsell1: SOULMATE_INITIALS_UPSELL1, upsell2: SOULMATE_INITIALS_UPSELL2 },
  'unsent-letter': { upsell1: UNSENT_LETTER_UPSELL1, upsell2: UNSENT_LETTER_UPSELL2 },
  'lucky-numbers': { upsell1: LUCKY_NUMBERS_UPSELL1, upsell2: LUCKY_NUMBERS_UPSELL2 },
  'twelve-words': { upsell1: TWELVE_WORDS_UPSELL1, upsell2: TWELVE_WORDS_UPSELL2 },
};

export function upsell1CopyForOffer(offer: BackendOfferKey): Upsell1Copy {
  const pitch = BACKEND_UPSELL_PITCH[offer];
  if (!pitch) throw new Error(`No upsell pitch configured for ${offer}`);
  return pitch.twin ? pick(`${pitch.twin}.upsell1`, pitch.upsell1) : pitch.upsell1;
}

export function upsell2CopyForOffer(offer: BackendOfferKey): Upsell2Copy {
  const pitch = BACKEND_UPSELL_PITCH[offer];
  if (!pitch) throw new Error(`No upsell pitch configured for ${offer}`);
  return pitch.twin ? pick(`${pitch.twin}.upsell2`, pitch.upsell2) : pitch.upsell2;
}

export { displayName } from "./upsellCopy/types";
export type {
  Upsell1Chain,
  Upsell2Chain,
  Upsell1Copy,
  Upsell2Copy,
} from "./upsellCopy/types";
import { pick } from "@/lib/i18n";
