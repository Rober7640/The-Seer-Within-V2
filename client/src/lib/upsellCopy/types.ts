// The shape every offer's U1 + U2 conversation is written to.
//
// One type, many offers. V1's own flow is expressed in the same shape (see
// ./v1.ts), which is what lets useUpsellChat / useUpsell2Chat run one code path
// for the six live funnels and every backend offer alike.

import type { Bucket } from "@shared/types";
import type { QuickReply, UpsellStage } from "@/lib/upsellMessages";
import type { Upsell2Stage } from "@/lib/upsell2Messages";

// Stage → the stage that follows it. This is what removes the questions: V1
// routes RISK → QUESTION_1, offer 02 routes RISK → SOLUTION, and the question
// cases in the hook are simply never entered.
export interface Upsell1Chain {
  CONFIRMATION: UpsellStage;
  GAP: UpsellStage;
  RISK: UpsellStage;
  AFTER_Q1: UpsellStage;
  SOLUTION: UpsellStage;
  LAVA_INTRO: UpsellStage;
  AFTER_Q2: UpsellStage;
  RITUAL: UpsellStage;
  FEEL: UpsellStage;
  AFTER_Q3: UpsellStage;
  BUCKET: UpsellStage;
  DELIVERY: UpsellStage;
}

export interface Upsell2Chain {
  PATH_A_OPEN: Upsell2Stage;
  PATH_B_OPEN: Upsell2Stage;
  MANIFEST_REVEAL: Upsell2Stage;
  GAP: Upsell2Stage;
  AFTER_Q1: Upsell2Stage;
  INTRODUCE: Upsell2Stage;
  STONES: Upsell2Stage;
  AFTER_Q2: Upsell2Stage;
  MANIFEST_PERSONALIZE: Upsell2Stage;
  RITUAL_INSTRUCTION: Upsell2Stage;
  WHAT_RECEIVE: Upsell2Stage;
  AFTER_Q3: Upsell2Stage;
  SOCIAL_PROOF: Upsell2Stage;
  PRICE: Upsell2Stage;
}

export interface Upsell1Copy {
  CONFIRMATION: string[];
  GAP: string[];
  RISK: string[];
  QUESTION_1: string;
  QUESTION_1_REPLIES: QuickReply[];
  AFTER_Q1: Record<string, string[]>;
  SOLUTION: string[];
  LAVA_INTRO: string[];
  RITUAL: string[];
  FEEL: string[];
  DELIVERY: string[];
  OFFER: string[];
  SUCCESS: string[];
  SHIPPING_CONFIRMED: string[];
  SOFT_DECLINE: string[];
  bucketMessages(bucket: Bucket | undefined, personName: string | null | undefined): string[];
  chain: Upsell1Chain;
  // Stage → the label on a CONTINUE tap shown after that stage's messages.
  // Not a question: one button, no branch, nothing captured. It exists purely
  // so ~50 messages don't arrive as one uninterrupted broadcast — V1 got that
  // rhythm from its three questions, and offer 02 has none. Empty on V1, whose
  // questions already break the wall.
  pauses: Partial<Record<UpsellStage, string>>;
  // Label on the accept button AND the bubble it posts as her reply.
  acceptLabel: string;
  // The italic line above that button. Unset: V1's own line, for every offer but 11.
  ctaReassurance?: string;
  // ── Optional U1 downsell (12 first). ⛔ Default OFF: with DOWNSELL unset a decline goes
  // straight to SOFT_DECLINE, exactly as V1. Set ⇒ the first decline plays DOWNSELL and shows
  // a downsell button that charges the offer's U1 product at its `downsellCents`; a second
  // decline plays SOFT_DECLINE. Copy writes the price as `{downsellPrice}`, never typed.
  // The engine also needs the server to report `upsell1DownsellCents` (only an offer with its
  // own `upsell1Product` does), so copy alone can never switch it on for the Protection Ritual.
  DOWNSELL?: string[];
  // The downsell button's label AND the bubble it posts as her reply. Takes `{downsellPrice}`.
  downsellAcceptLabel?: string;
  downsellDeclineLabel?: string;
  // The italic line above the downsell button. "" ⇒ none.
  downsellReassurance?: string;
  // The picture shown after LAVA_INTRO. Unset ⇒ the lava stone (V1 and every offer before 12).
  // null ⇒ no picture: 12 sells a citrine bracelet, and no citrine picture exists yet.
  stoneImage?: string | null;
  // What the small print under the buy buttons says she gets: "{price} includes <this> + free
  // shipping". Unset ⇒ V1's "charged stone".
  priceNoteItem?: string;
  // The shipping form's product label ("Where should I send your <label>?") and the picture's
  // alt text on /offers/upsell/welcome1 (14 first). Unset ⇒ V1's "protection stone" and the
  // lava stone's alt text.
  shippingLabel?: string;
  // ── Optional own questions 2 and 3, and typed-answer matching (the /fb Upsell 1 copy
  // test's arm B, v1_fb_u1_copy_2026, first). ⛔ Unset ⇒ V1's shared UPSELL_QUESTION_2/3,
  // UPSELL_*_REPLIES, UPSELL_AFTER_Q2/3 and detectQ1/2/3Intent, exactly as before. V1_UPSELL1
  // and every backend offer set none of them. Resolved in ./questions.ts.
  QUESTION_2?: string;
  QUESTION_2_REPLIES?: QuickReply[];
  AFTER_Q2?: Record<string, string[]>;
  QUESTION_3?: string;
  QUESTION_3_REPLIES?: QuickReply[];
  AFTER_Q3?: Record<string, string[]>;
  // Answer → branch key, per question. A button tap goes through this too (the hook matches
  // the button's own text), so each one must send its own three buttons to their branches.
  detectIntent?: {
    q1?: (input: string) => string;
    q2?: (input: string) => string;
    q3?: (input: string) => string;
  };
  // First names that are placeholders rather than names. /api/upsell/user-data's
  // Stripe fallback stamps "Friend" when checkout carried no firstName metadata,
  // which 02's does not — and "It's done, Friend" is worse copy than Evelyn's own
  // fallback, "dear".
  placeholderNames: readonly string[];
}

export interface Upsell2Copy {
  PATH_A_OPEN: string[];
  PATH_B_OPEN: string[];
  // Q&A responses. Optional: when unset the hook falls back to the shared
  // UPSELL2_AFTER_Q* imports (V1/02 behaviour, unchanged). An offer that reuses
  // V1's bracelet copy but not its "clearing" premise (06 Pixiu, 03) overrides
  // these to re-point the wording. The QUESTION text itself stays shared.
  AFTER_Q1?: Record<string, string[]>;
  AFTER_Q2?: Record<string, string[]>;
  AFTER_Q3?: Record<string, string[]>;
  // When present, played instead of calling Claude for that segment.
  REVEAL: string[] | null;
  PERSONALIZE: string[] | null;
  GAP: string[];
  INTRODUCE: string[];
  STONES: string[];
  RITUAL_INSTRUCTION: string[];
  RITUAL_PATH_A_EXTRA: string;
  WHAT_RECEIVE: string[];
  SOCIAL_PROOF: string[];
  PRICE: string[];
  URGENCY: string[];
  DOWNSELL: string[];
  SUCCESS: string[];
  SUCCESS_HAS_SHIPPING: string[];
  SUCCESS_NEEDS_SHIPPING: string[];
  SHIPPING_CONFIRMED: string[];
  SOFT_DECLINE: string[];
  chain: Upsell2Chain;
  // See Upsell1Copy.pauses.
  pauses: Partial<Record<Upsell2Stage, string>>;
  downsellDeclineLabel: string;
  // The italic line above the downsell's button. Unset: V1's own line, for every offer but 11.
  downsellReassurance?: string;
  // ── Optional own questions, typed-answer matching and buy-step lines (the /fb Upsell 2
  // copy test's arm B, v1_fb_u2_copy_2026, first). ⛔ Unset ⇒ exactly today: V1's shared
  // UPSELL2_QUESTION_1/2/3, UPSELL2_QUESTION_*_REPLIES and detectU2Q1/2/3Intent (resolved in
  // ./questions.ts), today's accept button and reply bubble, today's two AI fallback lines,
  // today's AI prompts, and no extra success bubble. V1_UPSELL2, the retarget copy and every
  // backend offer set none of them.
  QUESTION_1?: string;
  QUESTION_1_REPLIES?: QuickReply[];
  QUESTION_2?: string;
  QUESTION_2_REPLIES?: QuickReply[];
  QUESTION_3?: string;
  QUESTION_3_REPLIES?: QuickReply[];
  // Answer → branch key, per question. A button tap goes through this too (the hook matches
  // the button's own text), so each one must send its own three buttons to their branches.
  detectIntent?: {
    q1?: (input: string) => string;
    q2?: (input: string) => string;
    q3?: (input: string) => string;
  };
  // Label on the $47 accept button AND the bubble it posts as her reply. Unset ⇒ today's
  // button ("Yes, send me the Manifestation Bracelet") and bubble ("Yes, I want the
  // Manifestation Bracelet").
  acceptLabel?: string;
  // The one bubble played when the AI reveal / stone personalisation comes back empty.
  // Unset ⇒ today's two lines in useUpsell2Chat.
  revealFallback?: string;
  personalizeFallback?: string;
  // Which prompt pair /api/upsell2/reading writes the two AI beats with. Unset ⇒ the field
  // is not sent at all, so the request is byte-identical to today's. "crackle" / "rose": the
  // /fb Upsell 2 stone test's arms B and C (v1_fb_u2_stone_2026).
  aiPrompts?: "magnet" | "crackle" | "rose";
  // One extra bubble after bubble 1 of SUCCESS_HAS_SHIPPING / SUCCESS_NEEDS_SHIPPING, for a
  // $47 (full-price) buyer only; the $30 downsell accept never plays it. Unset ⇒ none.
  fullPriceSuccessExtra?: string;
  // ── Optional bracelet fields (the /fb Upsell 2 stone test, v1_fb_u2_stone_2026, first).
  // ⛔ Unset ⇒ exactly today for every other caller: no `bracelet` on the charge (so the
  // server charges and ships the eight-stone Manifestation Bracelet), today's photo, today's
  // $47 card header and small print, today's $30 card small print, and today's shipping-form
  // label. V1_UPSELL2, the magnet arm, the retarget copy and every backend offer set none.
  //
  // The bracelet this script SELLS. Sent with the charge, so she is charged for and shipped
  // the bracelet she saw (shared/u2Bracelets.ts).
  bracelet?: "crackle" | "rose";
  // The photo shown after INTRODUCE. Unset ⇒ the page's own (today's eight-stone photo).
  braceletImage?: string;
  // The $47 card's italic line above the button, and its small print under it.
  ctaHeadline?: string;
  ctaPriceNote?: string;
  // The $30 card's small print (its italic line is downsellReassurance, above).
  downsellPriceNote?: string;
  // The shipping form's product label ("Where should I send your <label>?").
  shippingLabel?: string;
  placeholderNames: readonly string[];
}

// "Friend" is not a name — see Upsell1Copy.placeholderNames.
export function displayName(
  firstName: string | null | undefined,
  placeholders: readonly string[],
): string {
  const name = firstName || "";
  return placeholders.includes(name) ? "" : name;
}
