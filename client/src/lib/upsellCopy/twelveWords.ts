// Offer 14 — The Twelve Words (twelve cards by Evelyn Cross): the U1 and U2 conversations.
//
// Spec: improve-v1/v1-one-time-BEs/docs/14/upsells/14-U1a-opening-beats.md (clear crackle quartz)
//       improve-v1/v1-one-time-BEs/docs/14/upsells/14-U2a-opening-beats.md (citrine)
// Change the spec first, then this file. twelveWords.test.ts reads both specs, and walks every
// reachable string.
//
// U1: "I say your twelve new words over the quartz, so you're wearing them." Left wrist.
// U2: "Citrine is the stone for asking, for the thing the old words kept you from." Right wrist.
// Each is a ritual Evelyn does for her tonight, and the bracelet carries it. Both are 14's OWN
// products (the catalog's upsell1Product / upsell2Product), so the picture below must stay the
// picture of the bracelet that product ships.
//
// ⛔ Never: who said it · any hint of the old words or the new ones · that the reading is
// incomplete or won't work without a bracelet · a slip, writing or anything personal in or on the
// bracelet, or its capsule (Joel, 2026-12-26: the packers can't) · numbers or numerology.
// ⛔ U2's Path B never mentions the quartz.
//
// ⚠ Timing. She lays the cards and does both bracelets tonight. The reading REACHES the buyer in
// "about 24 hours", and nothing says sooner.
//
// Verbatim V1 lines are referenced by index, never retyped.

import { U2_BRACELET_INFO } from "@shared/u2Bracelets";
import citrineBraceletImage from "../../assets/images/citrine-wish-bracelet.jpg";
import type { Upsell1Copy, Upsell2Chain, Upsell2Copy } from "./types";
import { V1_UPSELL1, V1_UPSELL2, V1_CHAIN_1, V1_CHAIN_2 } from "./v1";
import {
  UPSELL_LAVA_INTRO,
  UPSELL_RITUAL,
  UPSELL_DELIVERY,
  UPSELL_SUCCESS,
  detectQ1Intent,
} from "@/lib/upsellMessages";
import {
  UPSELL2_RITUAL_INSTRUCTION,
  UPSELL2_PRICE,
  UPSELL2_DOWNSELL,
  UPSELL2_SUCCESS,
  UPSELL2_SUCCESS_NEEDS_SHIPPING,
} from "@/lib/upsell2Messages";

// ============================================================================
// U1: the New Words Ritual + clear crackle quartz bracelet (14-U1a).
// ============================================================================

const TW_CONFIRMATION = [
  "It's done, {firstName}. I'll lay your twelve cards tonight. Your reading will be with you in about 24 hours.",
  "You've nothing to do for that. Don't call around the family, and don't sit up trying to guess it.",
  "Before I let you go, there's one thing I'd like to do for you myself, dear.",
];

const TW_GAP = [
  "Your reading is whole as it is. You'll have what was said, why it was said, and the twelve words that replace it. It needs nothing added to it.",
  "But think how long you've had the old words, {firstName}. They've had years.",
  "They go everywhere you go. Your new ones will be a day old.",
];

const TW_RISK = [
  "You know that open door I wrote to you about. The old words have been on the step with you every time.",
  "The new ones haven't been there once.",
  "So the next time a door opens, {firstName}, I'd like you to have the new ones on you.",
];

const TW_QUESTION_1 =
  "Have you ever wanted to say yes to something, and heard yourself say \"let me think about it\"?";

// ⚠ The hook reads her branch from the WORDS (detectQ1Intent), not the value. The test proves
// each reply lands on its own branch.
const TW_QUESTION_1_REPLIES = [
  { text: "Yes, often", value: "yes" },
  { text: "Sometimes", value: "maybe" },
  { text: "I'm not sure", value: "unsure" },
];

const TW_AFTER_Q1: Record<string, string[]> = {
  yes: [
    "I thought so. That's the old words, getting in first.",
    "Next time, I'd like the new ones to be right there with you.",
  ],
  maybe: [
    "That's how it goes. It isn't every time. It's mostly when it's something you want.",
    "That's when I'd like the new ones right there with you.",
  ],
  unsure: [
    "That's all right, dear. It's over so fast that hardly anybody catches it.",
    "You don't have to catch it. Let me do my part.",
  ],
  default: [
    "It's a small thing when it happens, and it's over in a second.",
    "Let me do my part, dear.",
  ],
};

const TW_SOLUTION = [
  "So here's what I'd like to do for you tonight. I call it the New Words Ritual.",
  "I say your twelve new words over a clear quartz bracelet, out loud. Then I send it to you, so you're wearing them.",
  "I do all the work. You only put it on.",
];

// LAVA_INTRO keeps its engine name but holds the quartz. The cracks: fbU2Crackle.ts's STONES.
const TW_QUARTZ_INTRO = [
  "For this I use clear quartz.",
  UPSELL_LAVA_INTRO[1],
  "Clear quartz is the stone that holds what's said to it. That's all I need it to do.",
  "You'll see fine cracks inside every bead. They're how this quartz is made, and they catch the light.",
];

const TW_RITUAL = [
  UPSELL_RITUAL[0],
  "Tonight, when the house is quiet, I'll lay your twelve cards and write out your new words.",
  UPSELL_RITUAL[2],
  "I'll pass the quartz through sage smoke, so there's nothing on it from before you.",
  "Then I'll call you forward by your name, and I'll say your twelve new words over it. Out loud, and slowly, from the first to the last.",
  UPSELL_RITUAL[7],
];

const TW_FEEL = [
  "Some women feel it the night I work, {firstName}.",
  "Warmth in the chest. Dreams that stay with them after they wake.",
  "Others feel nothing at all, and the work's done just the same.",
];

// One block for everyone. V1's own left-wrist line has a dash and capitals, so it's rewritten.
const TW_WRIST_BLOCK = [
  "Wear it on your left wrist, {firstName}. Always the left.",
  "The left is the side that takes things in. The old words came in on that side.",
  "So that's where I'd like your new ones.",
];

const TW_DELIVERY = [
  UPSELL_DELIVERY[0],
  "When it comes, put it on. That's your whole part.",
];

const TW_OFFER = [
  "The New Words Ritual is {upsellPrice}, {firstName}.",
  "That includes your clear quartz bracelet, shipped straight to your door.",
  "You'll have your twelve new words in your reading either way. This is so you're wearing them as well.",
  "Shall I say them over your quartz tonight?",
];

// Same ritual, same bracelet, lower price: nothing is taken away, as 12's U1 downsell.
const TW_U1_DOWNSELL = [
  UPSELL2_DOWNSELL[0],
  "I don't want the price to be what stops you.",
  "It's the same ritual tonight and the same quartz bracelet, sent to you the same way. Nothing's left out.",
  "I'll do it for {downsellPrice} instead.",
];

// Nothing in it names a price, so the downsell's accept plays the same lines.
const TW_U1_SUCCESS = [
  UPSELL_SUCCESS[0],
  "I'll say your new words over your quartz tonight.",
  "Your clear quartz bracelet will ship within 48 hours.",
  UPSELL_SUCCESS[4],
];

const TW_U1_SHIPPING_CONFIRMED = [
  "Perfect. Your quartz goes in the mail once the ritual's done, {firstName}.",
  "When it comes, put it on your left wrist. That's all you do.",
  "Watch your inbox. Your reading arrives in about 24 hours.",
  "Read it when it comes, dear. Don't wait for the bracelet.",
];

const TW_U1_SOFT_DECLINE = [
  "I understand, {firstName}. That's your call.",
  "Your reading's whole without the bracelet. You'll have everything I promised you.",
  "For now, watch your inbox. Your reading arrives in about 24 hours.",
  "Take care of yourself, dear. And no calling around the family.",
];

export const TWELVE_WORDS_UPSELL1: Upsell1Copy = {
  ...V1_UPSELL1,
  CONFIRMATION: TW_CONFIRMATION,
  GAP: TW_GAP,
  RISK: TW_RISK,
  QUESTION_1: TW_QUESTION_1,
  QUESTION_1_REPLIES: TW_QUESTION_1_REPLIES,
  AFTER_Q1: TW_AFTER_Q1,
  SOLUTION: TW_SOLUTION,
  LAVA_INTRO: TW_QUARTZ_INTRO,
  RITUAL: TW_RITUAL,
  FEEL: TW_FEEL,
  DELIVERY: TW_DELIVERY,
  OFFER: TW_OFFER,
  SUCCESS: TW_U1_SUCCESS,
  SHIPPING_CONFIRMED: TW_U1_SHIPPING_CONFIRMED,
  SOFT_DECLINE: TW_U1_SOFT_DECLINE,
  // Universal: ignores bucket + personName, always the same block.
  bucketMessages: () => TW_WRIST_BLOCK,
  // One question is enough here, so V1's questions 2 and 3 are routed around.
  chain: { ...V1_CHAIN_1, LAVA_INTRO: "RITUAL", FEEL: "BUCKET" },
  pauses: { RITUAL: "I'm listening", BUCKET: "Tell me" },
  acceptLabel: "Yes, say them over my quartz",
  ctaReassurance: "Take your time.",
  priceNoteItem: "your clear quartz bracelet",
  DOWNSELL: TW_U1_DOWNSELL,
  downsellAcceptLabel: "Yes, do it for {downsellPrice}",
  downsellDeclineLabel: "No thanks, just my reading",
  downsellReassurance: "", // empty: the bubble above already says it's the same
  // The same photo /fb's crackle arm shows, from the one place that names it.
  stoneImage: U2_BRACELET_INFO.crackle.image,
  shippingLabel: "Clear Quartz Bracelet",
  placeholderNames: ["Friend"],
};

// ============================================================================
// U2: the citrine bracelet (14-U2a).
// ============================================================================

const TW_PATH_A_OPEN = [
  "{firstName}... both are booked. Your reading and your quartz.",
  "Now I'm about to offer you a second bracelet, so let me tell you straight away what's different.",
  "Your quartz is for the words you've been given. This one is for something you want.",
];

// ⛔ No quartz here, and nothing about declining: a buyer whose card needed Stripe's own page paid
// for the quartz and still lands on Path B.
const TW_PATH_B_OPEN = [
  "{firstName}... your reading will be with you in about 24 hours, and it's whole just as it is.",
  "Before I go and lay your cards, there's one thing in my letter I'd like to say a bit more about.",
  "It's about something you want.",
];

const TW_U2_GAP = [
  "There's something you used to ask for, and one day you stopped bringing it up.",
  "Somebody close to you could still say what it was. \"You always used to talk about that,\" they'd tell you.",
  "You didn't stop wanting it, {firstName}. The old words got in the way of the asking.",
];

const TW_U2_QUESTION_1 = "Is there something you've wanted for a long time and don't mention any more?";

const TW_U2_QUESTION_1_REPLIES = [
  { text: "Yes, there is", value: "yes" },
  { text: "Maybe there is", value: "maybe" },
  { text: "I'm not sure", value: "unsure" },
];

const TW_U2_AFTER_Q1: Record<string, string[]> = {
  yes: ["Then you know the thing I mean. You don't have to tell me what it is."],
  maybe: ["Whatever came to mind just now, that's likely the one. You don't have to tell me."],
  unsure: ["That's all right, dear. You don't need to know it tonight. It's in your reading."],
  default: ["You don't have to tell me what it is, dear. It's in your reading."],
};

const TW_INTRODUCE = [
  "I'd like you to start asking again, and I have a bracelet for exactly that.",
  "It's citrine. Citrine is the stone for asking.",
  "Traders have carried it for centuries, and asking is what a trader does all day.",
];

const TW_CITRINE_WORK = [
  "Your birth name tells me what to set it to. You've already given me that, so there's nothing else I need.",
  "Tonight I'll hold the citrine, say your birth name, and set it to the thing the old words kept you from.",
];

const TW_RITUAL_INSTRUCTION = [
  UPSELL2_RITUAL_INSTRUCTION[0],
  "That's the hand you reach out with. It's the one that goes up when somebody says, \"Who'd like to?\"",
  "The citrine won't do the asking for you. It goes with your hand when you do.",
];

const TW_RITUAL_PATH_A_EXTRA =
  "So that's your quartz on the left, for what you take in. And your citrine on the right, for what you ask for.";

const TW_WHAT_RECEIVE = [
  "I do the work tonight, and it ships to you within 48 hours. You only put it on.",
];

// ⚠ $47 here and in the buy card, and $30 in the downsell, are typed: the U2 engine has no price
// token. twelveWords.test.ts holds them to the server's prices.
const TW_PRICE = [
  "Your citrine bracelet, set to you tonight, is $47, {firstName}. Shipped straight to you.",
  // V1's guarantee. "Same" needs an earlier mention, and 14 has none.
  UPSELL2_PRICE[1].replace(/^Same /, "There's a "),
];

const TW_URGENCY = [
  "Tonight's the night to do it, because I'll have your birth name in front of me.",
  "Your reading comes either way, and it's whole without this.",
  "Shall I set your citrine tonight, dear?",
];

const TW_U2_DOWNSELL = [
  UPSELL2_DOWNSELL[0],
  "I'd still like you to have it, so let me make it easier.",
  "It's the same citrine bracelet, set to you tonight and sent the same way. Nothing's left out.",
  "I'll do it for $30 instead.",
];

const TW_SET_TONIGHT = "I'll set your citrine tonight.";

const TW_U2_SHIPPING_CONFIRMED = [
  "Perfect. Your citrine goes in the mail once it's set, {firstName}.",
  "When it comes, put it on your right wrist. That's all you do.",
  "Watch your inbox. Your reading arrives in about 24 hours.",
  "Read it the day it comes, dear. Don't wait for the bracelet.",
];

const TW_U2_SOFT_DECLINE = [
  "I understand, {firstName}. That's your call.",
  "Your reading has everything I promised you, and it's whole without this.",
  "Watch your inbox. Your reading arrives in about 24 hours.",
  "Take care, dear. I'll go and get your cards.",
];

// Skips the AI stages (they need a bucket 14 doesn't have), V1's questions 2 and 3, and the social
// proof (those stories are about the Manifestation Bracelet).
const TW_CHAIN_2: Upsell2Chain = {
  ...V1_CHAIN_2,
  PATH_A_OPEN: "GAP",
  PATH_B_OPEN: "GAP",
  GAP: "QUESTION_1",
  AFTER_Q1: "INTRODUCE",
  STONES: "RITUAL_INSTRUCTION",
  WHAT_RECEIVE: "PRICE",
};

export const TWELVE_WORDS_UPSELL2: Upsell2Copy = {
  ...V1_UPSELL2,
  PATH_A_OPEN: TW_PATH_A_OPEN,
  PATH_B_OPEN: TW_PATH_B_OPEN,
  GAP: TW_U2_GAP,
  QUESTION_1: TW_U2_QUESTION_1,
  QUESTION_1_REPLIES: TW_U2_QUESTION_1_REPLIES,
  AFTER_Q1: TW_U2_AFTER_Q1,
  // U1's matcher: its branches are yes / maybe / unsure, and U2's own has no "unsure".
  detectIntent: { q1: detectQ1Intent },
  INTRODUCE: TW_INTRODUCE,
  STONES: TW_CITRINE_WORK,
  RITUAL_INSTRUCTION: TW_RITUAL_INSTRUCTION,
  RITUAL_PATH_A_EXTRA: TW_RITUAL_PATH_A_EXTRA,
  WHAT_RECEIVE: TW_WHAT_RECEIVE,
  PRICE: TW_PRICE,
  URGENCY: TW_URGENCY,
  DOWNSELL: TW_U2_DOWNSELL,
  SUCCESS: [UPSELL2_SUCCESS[0], TW_SET_TONIGHT, UPSELL2_SUCCESS[3]],
  // Only Path A has an address (14 is digital), so it's the quartz's.
  SUCCESS_HAS_SHIPPING: [
    UPSELL2_SUCCESS[0],
    TW_SET_TONIGHT,
    "It will ship within 48 hours, to the same address as your quartz.",
  ],
  SUCCESS_NEEDS_SHIPPING: [
    UPSELL2_SUCCESS[0],
    TW_SET_TONIGHT,
    UPSELL2_SUCCESS[3],
    UPSELL2_SUCCESS_NEEDS_SHIPPING[4],
  ],
  SHIPPING_CONFIRMED: TW_U2_SHIPPING_CONFIRMED,
  SOFT_DECLINE: TW_U2_SOFT_DECLINE,
  chain: TW_CHAIN_2,
  pauses: { STONES: "I'm listening" },
  acceptLabel: "Yes, set my citrine tonight",
  ctaHeadline: "Citrine, the stone for asking.",
  ctaPriceNote: "$47 includes your citrine bracelet + free shipping",
  downsellPriceNote: "$30 includes your citrine bracelet + free shipping",
  downsellDeclineLabel: "No thanks, not this one",
  downsellReassurance: "", // empty: the bubble above already says it's the same
  // The operator's own citrine photo, which 12 shows for the same bracelet.
  braceletImage: citrineBraceletImage,
  shippingLabel: "Citrine Bracelet",
  placeholderNames: ["Friend"],
};
