// /fb Upsell 2 stone test (v1_fb_u2_stone_2026), arm C: rose quartz, "the Rose Quartz
// Bracelet" (hook R2, fill the space).
//
// Arm A is today's V1_UPSELL2, untouched: an arm-A buyer gets no copy override at all. This
// file is arm C ONLY, its own copy object, so nothing the live funnels read changes.
//
// Source, transcribed word for word:
//   docs/superpowers/specs/2026-12-07-v1-fb-u2-stone-2026-rose-R2-fill-the-space.md
// fbU2Rose.test.ts reads that file and fails on any line that drifts from it.
//
// Per buyer: money and purpose swap the lines OTHER TOPICS lists ("the old hurt" becomes
// "what's in your way", and the love is love for herself); someone keeps the love lines except
// AFTER_Q2 more, bubble 1. RITUAL_INSTRUCTION bubble 1 names the candle only for a buyer who
// saw it bend at her name in /fb chat B (NOTES FOR BUILD); everyone else gets the altar line.
//
// A DIFFERENT bracelet from arm A: `bracelet: "rose"` rides the charge (the server charges,
// names and tags it from shared/u2Bracelets.ts), and the photo, both buy cards and the
// shipping-form label are its own.
//
// The two AI beats are written by the server with the rose prompts (aiPrompts: "rose"); the
// script's fallbacks play when they come back empty.
//
// ⛔ No em or en dashes in any string here (copy rule; asserted in the test).

import type { Bucket } from "@shared/types";
import { U2_BRACELET_INFO } from "@shared/u2Bracelets";
import type { QuickReply } from "@/lib/upsell2Messages";
import { V1_CHAIN_2, V1_UPSELL2 } from "./v1";
import type { Upsell2Copy } from "./types";
import { isMagnetBucket } from "./fbU2Magnet";
import { normAnswer, SAYS_NO, wholeWords } from "./u2StoneAnswers";

// love is the main script; money and purpose swap what OTHER TOPICS lists (identically, except
// GAP, STONES, PERSONALIZE fallback and WHAT_RECEIVE); someone keeps the love lines.
type Swapped = "love" | "money" | "purpose";
const swapped = (b: Bucket): Swapped => (b === "someone" ? "love" : b);

// ── PATH_A_OPEN (bubbles 4, 5 and 6 are the topic's own) ───────────────────────────────
const PATH_A_OPEN_BEFORE = [
  "{firstName}... both are confirmed. Your clearing and your lava stone. Tonight's work will be powerful.",
  "Your lava stone goes on your left wrist. That's your receiving side.",
  "But I want to tell you something before I begin...",
];
const IN_YOUR_WAY_PATH_A = [
  "Once what's in your way is gone and your stone is on, there's still one thing missing.",
  "Your clearing takes out what's in your way. Your stone keeps out what isn't yours. But {firstName}... neither one gives you love for yourself.",
  "While we were talking, I saw something past the block. I haven't told you yet.",
];
const PATH_A_OPEN_AFTER: Record<Swapped, string[]> = {
  love: [
    "Once the old hurt is gone and your stone is on, there's still one thing missing.",
    "Your clearing takes the hurt out. Your stone keeps out what isn't yours. But {firstName}... neither one puts love where the hurt was.",
    "While we were talking, I saw something past the hurt. I haven't told you yet.",
  ],
  money: IN_YOUR_WAY_PATH_A,
  purpose: IN_YOUR_WAY_PATH_A,
};

// ── PATH_B_OPEN (bubbles 4 and 6 are the topic's own) ──────────────────────────────────
const PATH_B_OPEN_123 = [
  "That's alright about the stone, {firstName}.",
  "Your clearing is still set for tonight, and it will still be powerful on its own.",
  "But before I begin, there's something I saw while we were talking. I haven't told you yet.",
];
const PATH_B_OPEN_5 = "It's about what comes after it.";
const PATH_B_OPEN_4_6: Record<Swapped, [string, string]> = {
  love: ["It isn't about the old hurt. The clearing takes care of that.", "I didn't only see the hurt, {firstName}. I saw past it."],
  money: [
    "It isn't about what's in your way. The clearing takes care of that.",
    "I didn't only see what's in your way, {firstName}. I saw past it.",
  ],
  purpose: [
    "It isn't about what's in your way. The clearing takes care of that.",
    "I didn't only see what's in your way, {firstName}. I saw past it.",
  ],
};

// ── MANIFEST_REVEAL fallback, per topic ────────────────────────────────────────────────
export const ROSE_REVEAL_FALLBACK: Record<Swapped, string> = {
  love: "I saw past the hurt, {firstName}... and what you asked for is close.",
  money: "I saw past the block, {firstName}... and what you asked for is close.",
  purpose: "I saw past the block, {firstName}... and what you asked for is close.",
};

// ── GAP (all four bubbles are the topic's own) ─────────────────────────────────────────
const GAP: Record<Swapped, string[]> = {
  love: [
    "Tonight the clearing takes out the old hurt, {firstName}. And where it was, there's a space.",
    "A space that's held hurt for a long time doesn't fill with love on its own.",
    "Ask your friends, dear. They'll say you're kind to everyone but yourself.",
    "So the love that space needs first is love for you, {firstName}.",
  ],
  money: [
    "Tonight the clearing takes out what's been in your way, {firstName}. And where it was, there's a space.",
    "A space that's held worry for a long time doesn't fill with love on its own.",
    "Ask your friends, dear. They'll say you back everyone but yourself.",
    "So the love that space needs first is love for yourself. The kind that stops you settling for less.",
  ],
  purpose: [
    "Tonight the clearing takes out what's been in your way, {firstName}. And where it was, there's a space.",
    "A space that's held doubt for a long time doesn't fill with love on its own.",
    "Ask your friends, dear. They'll say you back everyone but yourself.",
    "So the love that space needs first is love for yourself. The kind where you stop putting your own plans last.",
  ],
};

// ── Q1 (the question changes by topic; the buttons stay) ───────────────────────────────
const QUESTION_1: Record<Swapped, string> = {
  love: "Would you like that space filled with love, {firstName}?",
  money: "Would you like that space filled with love for yourself, {firstName}?",
  purpose: "Would you like that space filled with love for yourself, {firstName}?",
};
const QUESTION_1_REPLIES: QuickReply[] = [
  { text: "Yes, I would", value: "yes" },
  { text: "I think so", value: "maybe" },
  { text: "I'm not sure", value: "unsure" },
];
const AFTER_Q1: Record<string, string[]> = {
  yes: ["I thought so, dear. And you should have it.", "Let me show you how."],
  maybe: [
    "That's honest. It's hard to picture something you haven't had in a while.",
    "You don't have to picture it, dear. That part is my work.",
  ],
  unsure: ["That's alright, dear. Nobody's ever offered to fill it for you before.", "Let me show you what I mean."],
  default: ["Let me show you what I mean, {firstName}."],
};

// ── INTRODUCE (bubbles 2 and 4 are the topic's own; the photo shows after bubble 5) ────
const INTRODUCE: Record<Swapped, string[]> = {
  love: [
    "I made something for exactly this, {firstName}.",
    "Not to clear anything. Not to protect you. To fill that space with love.",
    "It's a bracelet of rose quartz beads.",
    "I only make one for a woman who's ready to receive love.",
    "You are, {firstName}. I saw it while we were talking.",
  ],
  money: [
    "I made something for exactly this, {firstName}.",
    "Not to clear anything. Not to protect you. To fill that space with love for yourself.",
    "It's a bracelet of rose quartz beads.",
    "I only make one for a woman who's ready to put herself first.",
    "You are, {firstName}. I saw it while we were talking.",
  ],
  purpose: [
    "I made something for exactly this, {firstName}.",
    "Not to clear anything. Not to protect you. To fill that space with love for yourself.",
    "It's a bracelet of rose quartz beads.",
    "I only make one for a woman who's ready to put herself first.",
    "You are, {firstName}. I saw it while we were talking.",
  ],
};

// ── STONES (bubble 6 is the topic's own) ───────────────────────────────────────────────
const STONES_BEFORE = [
  "Look at it, {firstName}. Soft pink and milky, and you can almost see through it.",
  "People have worn it for about nine thousand years. Rose quartz beads that old have been found in Mesopotamia.",
  "The Romans used it as a seal, to mark what was theirs.",
  "In all that time, it's been tied to the heart. To receiving love, and to loving yourself.",
  "Rose quartz is the love stone. Tonight I set it to you, and it fills that space with love, for you first.",
];
const STONES_6: Record<Swapped, string> = {
  love: "Love for yourself first, dear. Then it's easier to take in the love other people give you.",
  money: "Love for yourself first, dear. Then it's easier to ask for what you're worth.",
  purpose: "Love for yourself first, dear. Then it's easier to back yourself and your own plans.",
};

// ── Q2 (the question changes by topic; the buttons stay) ───────────────────────────────
const QUESTION_2: Record<Swapped, string> = {
  love: "Is it your turn to be loved, {firstName}?",
  money: "Is it your turn to put yourself first, {firstName}?",
  purpose: "Is it your turn to put yourself first, {firstName}?",
};
const QUESTION_2_REPLIES: QuickReply[] = [
  { text: "Yes, it is", value: "yes" },
  { text: "I think so", value: "maybe" },
  { text: "Tell me more", value: "more" },
];
const AFTER_Q2_BASE: Record<string, string[]> = {
  yes: ["It is, dear. And it starts with love for yourself.", "Here's what the rose quartz fills that space with, for you."],
  maybe: [
    "That's honest. When you've looked after everyone else for so long, it's hard to say yes for yourself.",
    "So I'll say it for you, dear. It is.",
  ],
  more: ["Of course. Let me tie it to what you told me earlier.", "I set this stone to you, and no one else."],
  default: ["Here's what the rose quartz fills that space with for you, {firstName}."],
};
// someone: AFTER_Q2 more, bubble 1 (the one {personName} line).
const AFTER_Q2_SOMEONE: Record<string, string[]> = {
  ...AFTER_Q2_BASE,
  more: ["Of course. Let me tie it to what you told me about {personName}.", AFTER_Q2_BASE.more[1]],
};

// ── MANIFEST_PERSONALIZE fallback, per topic (someone: love's) ─────────────────────────
export const ROSE_PERSONALIZE_FALLBACK: Record<Swapped, string> = {
  love: "For you, {firstName}, it fills that space with love for yourself first. Then the love you asked for is easier to take in.",
  money: "For you, {firstName}, it fills that space with love for yourself. The kind that stops you settling for less.",
  purpose:
    "For you, {firstName}, it fills that space with love for yourself. You back yourself, and stop putting your own plans last.",
};

// ── RITUAL_INSTRUCTION (bubble 1: candle or altar; bubble 2 is the topic's own) ────────
// The candle bent at her name in /fb chat B. A buyer who never saw it gets the altar line.
export const ROSE_RITUAL_ALTAR_LINE = "Tonight, while I'm doing your clearing, I'll keep your bracelet on my altar.";
export const ROSE_RITUAL_CANDLE_LINE =
  "Tonight, while I'm doing your clearing, I'll keep your bracelet beside the candle that bent at your name.";
const RITUAL_2: Record<Swapped, string> = {
  love: "Once the old hurt is out, I set the rose quartz to you. Then it's ready to fill that space with love.",
  money:
    "Once what's in your way is out, I set the rose quartz to you. Then it's ready to fill that space with love for yourself.",
  purpose:
    "Once what's in your way is out, I set the rose quartz to you. Then it's ready to fill that space with love for yourself.",
};
const RITUAL_REST = [
  "After that, it works on its own. All you do is wear it.",
  "On your right wrist, {firstName}. Always the right. That's your broadcasting side. The love it holds goes out from you, and love finds its way back to you.",
];
const RITUAL_PATH_A_EXTRA: Record<Swapped, string> = {
  love: "Lava stone on your left, rose quartz on your right. One keeps out what isn't yours. The other sends love out, so love finds its way to you.",
  money:
    "Lava stone on your left, rose quartz on your right. One keeps out what isn't yours. The other fills you with love for yourself, and the people around you feel it.",
  purpose:
    "Lava stone on your left, rose quartz on your right. One keeps out what isn't yours. The other fills you with love for yourself, and the people around you feel it.",
};

// ── WHAT_RECEIVE (bubble 3 is the topic's own) ─────────────────────────────────────────
const WHAT_RECEIVE_BEFORE = [
  "It ships within 48 hours, already set to you, {firstName}. It's the same for every woman I send one to.",
  "Most of them start noticing shifts within the first week. Small things at first... a feeling, a coincidence, a conversation that seems too perfectly timed. Then bigger.",
];
const WHAT_RECEIVE_3: Record<Swapped, string> = {
  love: 'And your friends will see it. One of them will ask, "Who\'s been looking after you lately?"',
  money: 'And your friends will see it. One of them will say, "You don\'t sell yourself short anymore."',
  purpose: 'And your friends will see it. One of them will say, "You seem so sure of yourself lately."',
};

// ── Q3 (the question changes by topic; the buttons stay) ───────────────────────────────
const QUESTION_3: Record<Swapped, string> = {
  love: "Are you ready to let love fill that space, {firstName}?",
  money: "Are you ready to let love for yourself fill that space, {firstName}?",
  purpose: "Are you ready to let love for yourself fill that space, {firstName}?",
};
const QUESTION_3_REPLIES: QuickReply[] = [
  { text: "Yes, I'm ready", value: "yes" },
  { text: "I think so", value: "maybe" },
  { text: "What exactly do I get?", value: "what" },
];
const AFTER_Q3: Record<string, string[]> = {
  yes: ["Then I'll set it to you tonight, during your clearing.", "Here's the rest."],
  maybe: ["That's alright, dear. It's a lot for one night.", "Let me make it simple."],
  what: [
    "Fair question. A bracelet of rose quartz beads, set to you tonight and shipped to you within 48 hours.",
    "All you do is put it on.",
  ],
  default: ["Here's the rest, {firstName}."],
};

// ── SOCIAL_PROOF / PRICE / URGENCY / DOWNSELL ──────────────────────────────────────────
const SOCIAL_PROOF = [
  "I've sent these to hundreds of seekers now. The ones who wear them daily... their stories still give me chills.",
  "They don't just tell me something changed. They tell me everything changed. Like the universe finally heard them.",
];
const PRICE = [
  "The Rose Quartz Bracelet is $47, {firstName}, set to you tonight and shipped straight to you. It goes on the card you just used.",
  "Same 30-day guarantee. If you don't feel the shift... if nothing starts moving toward you... every penny back.",
  "I've never had anyone return one.",
];
const URGENCY_BEFORE = [
  "I can only set it to you while I'm doing your clearing tonight, {firstName}. Once I close the session, that chance is gone.",
  "Your clearing will be powerful either way. I promise you that.",
];
const URGENCY_3: Record<Swapped, string> = {
  love: "But if you want that space filled with love, this is the moment.",
  money: "But if you want that space filled with love for yourself, this is the moment.",
  purpose: "But if you want that space filled with love for yourself, this is the moment.",
};
const DOWNSELL = [
  "{firstName}... I hear you.",
  "Let me do something I don't normally do.",
  "I have a rose quartz bracelet that's already been cleansed and prepared. It just hasn't been set to anyone yet.",
  "It won't carry tonight's work the way a fresh one would.",
  "But it's still rose quartz, the love stone. I can send it to you for $30 instead, on the same card.",
  "This is the lowest I can offer, dear. The stones alone cost me nearly that.",
];

// ── SUCCESS variants (a downsell buyer sees these too) ─────────────────────────────────
const SUCCESS = [
  "Wonderful, {firstName}. The Rose Quartz Bracelet is yours.",
  "Rose quartz is the love stone, and this one is for you.",
  "It ships within 48 hours.",
];
const SUCCESS_HAS_SHIPPING = [
  "Wonderful, {firstName}. The Rose Quartz Bracelet is yours.",
  "Rose quartz is the love stone, and this one is for you.",
  "It ships within 48 hours, to the same address as your lava stone.",
];
const SUCCESS_NEEDS_SHIPPING = [
  "Wonderful, {firstName}. The Rose Quartz Bracelet is yours.",
  "Rose quartz is the love stone, and this one is for you.",
  "It ships within 48 hours.",
  "I just need to know where to send it.",
];
// NOTES FOR BUILD: one extra SUCCESS bubble after bubble 1, from the $47 accept only.
export const ROSE_FULL_PRICE_SUCCESS_EXTRA = "I'll set it to you tonight, during your clearing.";

const SHIPPING_CONFIRMED = [
  "It's all set, {firstName}.",
  "When your bracelet arrives, put it on your right wrist. Always the right.",
  "Your left hand takes in. Your right hand sends out. With rose quartz on your right, what goes out from you is love, and love is what finds you.",
  "That's all you do. The rose quartz does the rest.",
  "Watch your inbox. Your clearing reading arrives within 24 hours.",
  "Thank you for trusting me with this, dear. I'll be thinking of you tonight while I work.",
];
const SOFT_DECLINE_1: Record<Swapped, string> = {
  love: "I understand, {firstName}. Your clearing is set for tonight, and I'll take out the old hurt just as I promised.",
  money: "I understand, {firstName}. Your clearing is set for tonight, and I'll take out what's in your way just as I promised.",
  purpose:
    "I understand, {firstName}. Your clearing is set for tonight, and I'll take out what's in your way just as I promised.",
};
const SOFT_DECLINE_REST = [
  "If you ever want a rose quartz bracelet of your own, I'll be here.",
  "Your reading arrives within 24 hours. Watch your inbox.",
  "Take care, dear. I'll be thinking of you tonight while I work.",
];

// ── Buy cards (NOTES FOR BUILD) ─────────────────────────────────────────────────────────
export const ROSE_ACCEPT_LABEL = "Yes, set my rose quartz tonight";
export const ROSE_CTA_HEADLINE = "Rose quartz, set to you tonight. Love, for you first.";
export const ROSE_CTA_PRICE_NOTE = "$47 includes rose quartz bracelet set to you tonight + free shipping";
export const ROSE_DOWNSELL_REASSURANCE = "The same rose quartz. Already cleansed and prepared.";
export const ROSE_DOWNSELL_PRICE_NOTE = "$30 includes rose quartz bracelet + free shipping";

// ── Typed answers (NOTES FOR BUILD, in its order; first match wins) ─────────────────────
// Whole words, curly apostrophes straightened, and a typed no never takes yes
// (./u2StoneAnswers.ts). No match goes to default.
const Q1_UNSURE = wholeWords("not sure|don't know|dont know|no idea|unsure");
const Q1_MAYBE = wholeWords("think so|maybe|probably|i guess|sort of|kind of|perhaps");
const Q1_YES = wholeWords("yes|yeah|yep|i would|i'd like|i'd love|please|of course|definitely|absolutely");
const Q2_MAYBE = wholeWords("think so|maybe|probably|i guess|sort of|kind of|not sure|don't know|dont know|unsure");
const Q2_MORE = wholeWords("more|tell me|explain|what do you mean|curious|how");
const Q2_YES = wholeWords("yes|yeah|yep|it is|it's time|i am|definitely|of course|absolutely|finally");
const Q3_MAYBE = wholeWords("think so|maybe|probably|i guess|not sure|don't know");
const Q3_YES = wholeWords("yes|yeah|yep|ready|i am|please|do it|set it|let's");
const Q3_WHAT = wholeWords("what|get|include|receive|cost|price|how much|exactly");

export function detectRoseQ1(input: string): string {
  const t = normAnswer(input);
  if (Q1_UNSURE.test(t)) return "unsure";
  if (Q1_MAYBE.test(t)) return "maybe";
  if (!SAYS_NO.test(t) && Q1_YES.test(t)) return "yes";
  return "default";
}

export function detectRoseQ2(input: string): string {
  const t = normAnswer(input);
  // Q2 has no "not sure" button; the maybe branch ("So I'll say it for you, dear. It is.")
  // fits a doubtful answer, so it takes those too.
  if (Q2_MAYBE.test(t)) return "maybe";
  if (Q2_MORE.test(t)) return "more";
  if (!SAYS_NO.test(t) && Q2_YES.test(t)) return "yes";
  return "default";
}

export function detectRoseQ3(input: string): string {
  const t = normAnswer(input);
  // maybe before yes (fixed in the spec on 2026-12-07), and a typed no never takes yes.
  if (Q3_MAYBE.test(t)) return "maybe";
  if (!SAYS_NO.test(t) && Q3_YES.test(t)) return "yes";
  if (Q3_WHAT.test(t)) return "what";
  return "default";
}

export interface FbU2RoseOptions {
  bucket: Bucket;
  // true only for a buyer who saw the candle bend at her name (plain /fb chat B).
  candle: boolean;
}

/** Arm C's Upsell 2 conversation for one buyer: her topic, and whether she saw the candle. */
export function fbU2RoseCopy({ bucket, candle }: FbU2RoseOptions): Upsell2Copy {
  const topic: Bucket = isMagnetBucket(bucket) ? bucket : "love";
  const t = swapped(topic);
  const info = U2_BRACELET_INFO.rose;
  const [pathB4, pathB6] = PATH_B_OPEN_4_6[t];
  return {
    PATH_A_OPEN: [...PATH_A_OPEN_BEFORE, ...PATH_A_OPEN_AFTER[t]],
    PATH_B_OPEN: [...PATH_B_OPEN_123, pathB4, PATH_B_OPEN_5, pathB6],
    // null ⇒ the hook asks /api/upsell2/reading, which writes these with the rose prompts.
    REVEAL: null,
    PERSONALIZE: null,
    GAP: GAP[t],
    QUESTION_1: QUESTION_1[t],
    QUESTION_1_REPLIES,
    AFTER_Q1,
    INTRODUCE: INTRODUCE[t],
    STONES: [...STONES_BEFORE, STONES_6[t]],
    QUESTION_2: QUESTION_2[t],
    QUESTION_2_REPLIES,
    AFTER_Q2: topic === "someone" ? AFTER_Q2_SOMEONE : AFTER_Q2_BASE,
    RITUAL_INSTRUCTION: [candle ? ROSE_RITUAL_CANDLE_LINE : ROSE_RITUAL_ALTAR_LINE, RITUAL_2[t], ...RITUAL_REST],
    RITUAL_PATH_A_EXTRA: RITUAL_PATH_A_EXTRA[t],
    WHAT_RECEIVE: [...WHAT_RECEIVE_BEFORE, WHAT_RECEIVE_3[t]],
    QUESTION_3: QUESTION_3[t],
    QUESTION_3_REPLIES,
    AFTER_Q3,
    SOCIAL_PROOF,
    PRICE,
    URGENCY: [...URGENCY_BEFORE, URGENCY_3[t]],
    DOWNSELL,
    SUCCESS,
    SUCCESS_HAS_SHIPPING,
    SUCCESS_NEEDS_SHIPPING,
    SHIPPING_CONFIRMED,
    SOFT_DECLINE: [SOFT_DECLINE_1[t], ...SOFT_DECLINE_REST],
    detectIntent: { q1: detectRoseQ1, q2: detectRoseQ2, q3: detectRoseQ3 },
    acceptLabel: ROSE_ACCEPT_LABEL,
    revealFallback: ROSE_REVEAL_FALLBACK[t],
    personalizeFallback: ROSE_PERSONALIZE_FALLBACK[t],
    aiPrompts: "rose",
    fullPriceSuccessExtra: ROSE_FULL_PRICE_SUCCESS_EXTRA,
    // The bracelet: charged, named and tagged as rose; its own photo, cards and label.
    bracelet: "rose",
    braceletImage: info.image,
    ctaHeadline: ROSE_CTA_HEADLINE,
    ctaPriceNote: ROSE_CTA_PRICE_NOTE,
    downsellReassurance: ROSE_DOWNSELL_REASSURANCE,
    downsellPriceNote: ROSE_DOWNSELL_PRICE_NOTE,
    shippingLabel: info.shippingLabel,
    chain: V1_CHAIN_2,
    pauses: {},
    // NOTES FOR BUILD: decline stays "No thanks, just the clearing".
    downsellDeclineLabel: V1_UPSELL2.downsellDeclineLabel,
    placeholderNames: [],
  };
}
