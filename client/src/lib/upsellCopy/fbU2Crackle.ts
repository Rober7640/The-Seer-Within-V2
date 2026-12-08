// /fb Upsell 2 stone test (v1_fb_u2_stone_2026), arm B: clear crackle quartz, "the Clear
// Sight Bracelet" (hook C2, clear sight).
//
// Arm A is today's V1_UPSELL2, untouched: an arm-A buyer gets no copy override at all. This
// file is arm B ONLY, its own copy object, so nothing the live funnels read changes.
//
// Source, transcribed word for word:
//   docs/superpowers/specs/2026-12-07-v1-fb-u2-stone-2026-crackle-C2-clear-sight.md
// fbU2Crackle.test.ts reads that file and fails on any line that drifts from it.
//
// Per buyer: each topic swaps GAP bubble 2, Q1's question and the PERSONALIZE fallback
// (OTHER TOPICS); someone has its own three lines with {personName}. No candle or altar line:
// RITUAL_INSTRUCTION reads the same for /fb chat A and chat B buyers.
//
// A DIFFERENT bracelet from arm A: `bracelet: "crackle"` rides the charge (the server charges,
// names and tags it from shared/u2Bracelets.ts), and the photo, both buy cards and the
// shipping-form label are its own.
//
// The two AI beats are written by the server with the crackle prompts (aiPrompts: "crackle");
// the script's fallbacks play when they come back empty.
//
// ⛔ No em or en dashes in any string here (copy rule; asserted in the test).

import type { Bucket } from "@shared/types";
import { U2_BRACELET_INFO } from "@shared/u2Bracelets";
import type { QuickReply } from "@/lib/upsell2Messages";
import { V1_CHAIN_2, V1_UPSELL2 } from "./v1";
import type { Upsell2Copy } from "./types";
import { isMagnetBucket } from "./fbU2Magnet";
import { normAnswer, SAYS_NO, wholeWords } from "./u2StoneAnswers";

// ── PATH_A_OPEN / PATH_B_OPEN (shared) ───────────────────────────────────────────────
const PATH_A_OPEN = [
  "{firstName}... both are confirmed. Your clearing and your lava stone. Tonight's work will be powerful.",
  "The clearing takes out what's in your way. Your lava stone, on your left wrist, keeps out what isn't yours.",
  "But I want to tell you something before I begin, dear.",
  "Once the way is clear, you still have to choose. What's right for you, and what isn't.",
  "And {firstName}... neither one helps you see which is which.",
  "There's also something I saw while we were talking. I haven't told you yet.",
];
const PATH_B_OPEN = [
  "{firstName}... I respect your decision about the lava stone. Your clearing will still be powerful on its own.",
  "But before I begin tonight, there's something else I saw while we talked. I haven't told you yet.",
  "It isn't about what's in your way. The clearing takes care of that.",
  "It's about what comes after. Once the way is clear, you still have to choose what's right for you.",
  "The clearing doesn't make that choice plain to you. That's a different kind of work.",
  "Let me tell you what I saw.",
];

// ── MANIFEST_REVEAL fallback (the same for every topic) ──────────────────────────────
export const CRACKLE_REVEAL_FALLBACK = "Past the block, {firstName}, I saw what you asked for. It's close.";

// ── GAP (bubble 2 is the topic's own) ─────────────────────────────────────────────────
const GAP_1 = "And when it comes, you still have to say yes to it.";
const GAP_2: Record<Bucket, string> = {
  love: "You've spent a long time second-guessing. Is he the one? Did I read it wrong?",
  money: "You've spent a long time second-guessing. Should I take the job? Can I spend that? Is this my chance?",
  purpose: "You've spent a long time second-guessing. Is this my path? Should I have chosen something else?",
  someone: "You've spent a long time second-guessing. Is it really {personName}? Did I read it wrong?",
};
const GAP_REST = [
  "Your friends have heard you ask more than once, dear.",
  "Second-guessing wears you out. And it keeps you stuck, even when the way is clear.",
];

// ── Q1 (the question changes by topic; the buttons stay) ──────────────────────────────
const QUESTION_1: Record<Bucket, string> = {
  love: "Do you second-guess yourself in love, {firstName}?",
  money: "Do you second-guess yourself with money, {firstName}?",
  purpose: "Do you second-guess the path you're on, {firstName}?",
  someone: "Do you second-guess yourself about {personName}, {firstName}?",
};
const QUESTION_1_REPLIES: QuickReply[] = [
  { text: "Yes, a lot", value: "yes" },
  { text: "Sometimes", value: "maybe" },
  { text: "I'm not sure", value: "unsure" },
];
const AFTER_Q1: Record<string, string[]> = {
  yes: [
    "I thought so. It's what happens when something matters this much.",
    "You shouldn't have to keep asking, dear. You should get to be sure.",
  ],
  maybe: [
    "That's honest. Some days you're sure, and some days you're not.",
    "The days you're not sure are the ones I want to help with.",
  ],
  unsure: [
    "That's alright, dear. Most women do it so often, it just feels like thinking things through.",
    "Let me show you what I mean.",
  ],
  default: ["Let me show you what I mean, dear."],
};

// ── INTRODUCE (the photo shows after bubble 5) ───────────────────────────────────────
const INTRODUCE = [
  "That's why I made something for exactly this.",
  "Not for clearing. Not for protection. This one is so you stop second-guessing.",
  "It's a bracelet of clear crackle quartz. I call it the Clear Sight Bracelet.",
  "Clear quartz is the stone of clear sight, {firstName}. Healers keep it close when they need to see straight.",
  "Tonight I set this stone to you, so the answer shows up plain, and you trust it.",
];

// ── STONES ────────────────────────────────────────────────────────────────────────────
const STONES = [
  "Look closely and you'll see fine cracks inside every bead, {firstName}. That's how this quartz is made.",
  "Each bead starts as clear quartz. It's heated, then dropped straight into cold water.",
  "It cracks all through inside, but it doesn't break. Every bead stays whole.",
  "And those cracks catch the light. Hold it up to a window and it throws little rainbows.",
  "With every crack lit up, nothing stays hidden in this stone, dear. That's why it's the one for clear sight.",
  "Clear quartz is also called the master healer. It makes whatever is near it stronger. On your wrist, it makes your own good sense stronger.",
  "Every bead the same clear stone. Tonight I set them all to you.",
];

// ── Q2 ────────────────────────────────────────────────────────────────────────────────
const QUESTION_2 = "Would you like to know what's right for you, and trust it, {firstName}?";
const QUESTION_2_REPLIES: QuickReply[] = [
  { text: "Yes, I would", value: "yes" },
  { text: "I think so", value: "maybe" },
  { text: "Tell me more", value: "more" },
];
const AFTER_Q2: Record<string, string[]> = {
  yes: ["Then that's what I'll set it for tonight.", "And here's what this stone will make plain for you."],
  maybe: [
    "I understand. After a long time doubting, trusting yourself can take a little help.",
    "Here's what this stone will make plain for you.",
  ],
  more: ["Of course. Let me tie it to what you told me earlier.", "Here's what this stone will make plain for you."],
  default: ["Here's what this stone will make plain for you."],
};

// ── MANIFEST_PERSONALIZE fallback, per topic ──────────────────────────────────────────
export const CRACKLE_PERSONALIZE_FALLBACK: Record<Bucket, string> = {
  love: "For you, {firstName}, this stone makes one thing plain: what's right for you in love. And you'll trust it.",
  money: "For you, {firstName}, this stone makes one thing plain: what's right for you with money. And you'll trust it.",
  purpose: "For you, {firstName}, this stone makes one thing plain: which path is yours. And you'll trust it.",
  someone:
    "For you, {firstName}, this stone makes one thing plain: what's right for you with {personName}. And you'll trust it.",
};

// ── RITUAL_INSTRUCTION (no candle, no altar) / RITUAL_PATH_A_EXTRA ────────────────────
const RITUAL_INSTRUCTION = [
  "Tonight, once your clearing takes out the block, I can see you plainly. That's when I set every bead to you.",
  "After that, it works on its own. All you do is put it on.",
  "You'll wear it on your right wrist. Always the right.",
  "It's the hand you hold out when you say yes to something. So it's there each time you choose.",
];
const RITUAL_PATH_A_EXTRA =
  "Lava stone on your left, bracelet on your right. One keeps out what isn't yours. The other shows you plainly what's right for you.";

// ── WHAT_RECEIVE ──────────────────────────────────────────────────────────────────────
const WHAT_RECEIVE = [
  "It ships within 48 hours, already set to you, {firstName}. It's the same for every woman I send one to.",
  "Most of them start noticing shifts within the first week. Small things at first... a feeling, a coincidence, a conversation that seems too perfectly timed. Then bigger.",
  'And one day a friend says it to you: "You seem so sure of yourself lately."',
];

// ── Q3 ────────────────────────────────────────────────────────────────────────────────
const QUESTION_3 = "Are you ready to stop second-guessing, {firstName}?";
const QUESTION_3_REPLIES: QuickReply[] = [
  { text: "Yes, I'm ready", value: "yes" },
  { text: "I think so", value: "maybe" },
  { text: "What exactly do I get?", value: "what" },
];
const AFTER_Q3: Record<string, string[]> = {
  yes: ["Good. I'll set it to you tonight, during your clearing.", "Let me tell you what happens next."],
  maybe: [
    "That's honest, dear. You don't have to be sure yet. That's what the stone is for.",
    "Let me make this simple for you.",
  ],
  what: [
    "Fair question. One bracelet of clear crackle quartz, set to you tonight during your clearing, and shipped within 48 hours.",
    "All you do is put it on.",
  ],
  default: ["Let me tell you what happens next."],
};

// ── SOCIAL_PROOF / PRICE / URGENCY / DOWNSELL ─────────────────────────────────────────
const SOCIAL_PROOF = [
  "I've sent these to hundreds of seekers now. The ones who wear them daily... their stories still give me chills.",
  "They don't just tell me something changed. They tell me everything changed. Like the universe finally heard them.",
];
const PRICE = [
  "The Clear Sight Bracelet, set to you tonight, is $47, {firstName}. Shipped straight to you.",
  "Same 30-day guarantee. If you don't feel the shift... if nothing starts moving toward you... every penny back.",
  "I've never had anyone return one.",
];
const URGENCY = [
  "I can only set it to you while I'm doing your clearing tonight, {firstName}. Once I close the session, that chance is gone.",
  "Your clearing will be powerful either way. I promise you that.",
  "But if you want to stop second-guessing and know what's right for you, this is the moment.",
];
const DOWNSELL = [
  "{firstName}... I hear you.",
  "Let me do something I don't normally do.",
  "I have a clear crackle quartz bracelet that's already been cleansed and prepared. It just hasn't been set to anyone yet.",
  "It won't carry tonight's work the way a fresh one would. But it's the same clear quartz, the stone of clear sight.",
  "I can send it to you for $30 instead, on the same card.",
  "This is the lowest I can offer, dear. The stones alone cost me nearly that.",
];

// ── SUCCESS variants (a downsell buyer sees these too) ────────────────────────────────
const SUCCESS = [
  "Beautiful choice, {firstName}. The Clear Sight Bracelet is yours.",
  "Every bead is clear quartz, the stone of clear sight.",
  "It will ship within 48 hours.",
];
const SUCCESS_HAS_SHIPPING = [
  "Beautiful choice, {firstName}. The Clear Sight Bracelet is yours.",
  "Every bead is clear quartz, the stone of clear sight.",
  "I'll ship it within 48 hours, to the same address as your lava stone.",
];
const SUCCESS_NEEDS_SHIPPING = [
  "Beautiful choice, {firstName}. The Clear Sight Bracelet is yours.",
  "Every bead is clear quartz, the stone of clear sight.",
  "It will ship within 48 hours.",
  "I just need to know where to send it.",
];
// NOTES FOR BUILD: a $47 buyer gets one extra bubble after bubble 1 of whichever SUCCESS stage
// she sees. Played from the $47 accept only (buyStepLines); never from the $30 downsell.
export const CRACKLE_FULL_PRICE_SUCCESS_EXTRA = "I'll set it to you tonight, during your clearing.";

const SHIPPING_CONFIRMED = [
  "It's all set, {firstName}. Your Clear Sight Bracelet is on its way.",
  "Remember, wear it on your right wrist. Always the right.",
  "Your left hand takes in. Your right hand is the one you say yes with. With clear quartz on it, every yes is one you can trust.",
  "That's all you do. The stone does the rest.",
  "Watch your inbox. Your clearing reading arrives within 24 hours.",
  "Thank you for trusting me with this sacred work, {firstName}.",
  "I'll hold you in my thoughts tonight while I work, dear.",
];
const SOFT_DECLINE = [
  "I understand, {firstName}. The clearing alone will be powerful work.",
  "And if you ever want help seeing what's right for you, I'll be here.",
  "Watch your inbox. Your reading arrives within 24 hours.",
  "Take care, dear. Tonight's work begins soon.",
];

// ── Buy cards (NOTES FOR BUILD) ────────────────────────────────────────────────────────
export const CRACKLE_ACCEPT_LABEL = "Yes, set my Clear Sight Bracelet tonight";
export const CRACKLE_CTA_HEADLINE = "Clear quartz, set to you tonight. No more second-guessing.";
export const CRACKLE_CTA_PRICE_NOTE = "$47 includes crackle quartz bracelet set to you tonight + free shipping";
export const CRACKLE_DOWNSELL_REASSURANCE = "Same clear quartz. The stone of clear sight.";
export const CRACKLE_DOWNSELL_PRICE_NOTE = "$30 includes crackle quartz bracelet + free shipping";

// ── Typed answers (NOTES FOR BUILD, in its order; first match wins) ────────────────────
// Whole words, curly apostrophes straightened, and a typed no never takes yes
// (./u2StoneAnswers.ts). No match goes to default.
const Q1_UNSURE = wholeWords("not sure|don't know|dont know|no idea|unsure");
const Q1_MAYBE = wholeWords(
  "sometimes|some days|now and then|occasionally|not always|a little|a bit|sort of|kind of|maybe|depends|i guess",
);
const Q1_YES = wholeWords("yes|yeah|yep|a lot|all the time|always|constantly|every time|so much|definitely|absolutely|i do");
const Q2_MAYBE = wholeWords("think so|maybe|probably|i guess|i hope|not sure|sort of|kind of");
const Q2_MORE = wholeWords("tell me|explain|what do you mean|how does|how do|curious|more about");
const Q2_YES = wholeWords("yes|yeah|i would|i'd like|i'd love|please|of course|definitely|absolutely|i do");
const Q3_MAYBE = wholeWords("think so|maybe|probably|i guess|suppose|not sure");
const Q3_WHAT = wholeWords("what|get|include|cost|price|how much|exactly");
const Q3_YES = wholeWords("yes|yeah|ready|let's|please|do it|set it|of course|definitely|absolutely");

export function detectCrackleQ1(input: string): string {
  const t = normAnswer(input);
  if (Q1_UNSURE.test(t)) return "unsure";
  // "not always" sits in maybe, checked before yes, so it never reaches yes's "always".
  if (Q1_MAYBE.test(t)) return "maybe";
  if (!SAYS_NO.test(t) && Q1_YES.test(t)) return "yes";
  return "default";
}

export function detectCrackleQ2(input: string): string {
  const t = normAnswer(input);
  if (Q2_MAYBE.test(t)) return "maybe";
  // "Yes, tell me more" goes to more, which the notes say is fine.
  if (Q2_MORE.test(t)) return "more";
  if (!SAYS_NO.test(t) && Q2_YES.test(t)) return "yes";
  return "default";
}

export function detectCrackleQ3(input: string): string {
  const t = normAnswer(input);
  if (Q3_MAYBE.test(t)) return "maybe";
  if (Q3_WHAT.test(t)) return "what";
  // "i am" is left out of yes so "I am not sure" can't reach it.
  if (!SAYS_NO.test(t) && Q3_YES.test(t)) return "yes";
  return "default";
}

export interface FbU2CrackleOptions {
  bucket: Bucket;
}

/** Arm B's Upsell 2 conversation for one buyer: her topic. */
export function fbU2CrackleCopy({ bucket }: FbU2CrackleOptions): Upsell2Copy {
  const topic: Bucket = isMagnetBucket(bucket) ? bucket : "love";
  const info = U2_BRACELET_INFO.crackle;
  return {
    PATH_A_OPEN,
    PATH_B_OPEN,
    // null ⇒ the hook asks /api/upsell2/reading, which writes these with the crackle prompts.
    REVEAL: null,
    PERSONALIZE: null,
    GAP: [GAP_1, GAP_2[topic], ...GAP_REST],
    QUESTION_1: QUESTION_1[topic],
    QUESTION_1_REPLIES,
    AFTER_Q1,
    INTRODUCE,
    STONES,
    QUESTION_2,
    QUESTION_2_REPLIES,
    AFTER_Q2,
    RITUAL_INSTRUCTION,
    RITUAL_PATH_A_EXTRA,
    WHAT_RECEIVE,
    QUESTION_3,
    QUESTION_3_REPLIES,
    AFTER_Q3,
    SOCIAL_PROOF,
    PRICE,
    URGENCY,
    DOWNSELL,
    SUCCESS,
    SUCCESS_HAS_SHIPPING,
    SUCCESS_NEEDS_SHIPPING,
    SHIPPING_CONFIRMED,
    SOFT_DECLINE,
    detectIntent: { q1: detectCrackleQ1, q2: detectCrackleQ2, q3: detectCrackleQ3 },
    acceptLabel: CRACKLE_ACCEPT_LABEL,
    revealFallback: CRACKLE_REVEAL_FALLBACK,
    personalizeFallback: CRACKLE_PERSONALIZE_FALLBACK[topic],
    aiPrompts: "crackle",
    fullPriceSuccessExtra: CRACKLE_FULL_PRICE_SUCCESS_EXTRA,
    // The bracelet: charged, named and tagged as crackle; its own photo, cards and label.
    bracelet: "crackle",
    braceletImage: info.image,
    ctaHeadline: CRACKLE_CTA_HEADLINE,
    ctaPriceNote: CRACKLE_CTA_PRICE_NOTE,
    downsellReassurance: CRACKLE_DOWNSELL_REASSURANCE,
    downsellPriceNote: CRACKLE_DOWNSELL_PRICE_NOTE,
    shippingLabel: info.shippingLabel,
    // Same stage order as today (PATH_A/B_OPEN → MANIFEST_REVEAL → … → URGENCY).
    chain: V1_CHAIN_2,
    pauses: {},
    // NOTES FOR BUILD: the $30 card's decline stays "No thanks, just the clearing".
    downsellDeclineLabel: V1_UPSELL2.downsellDeclineLabel,
    placeholderNames: [],
  };
}
