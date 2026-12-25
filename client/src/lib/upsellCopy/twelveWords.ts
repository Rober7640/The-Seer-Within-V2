// Offer 14 — The Twelve Words (twelve cards by Evelyn Cross): the U1 and U2 conversations.
//
// Spec: improve-v1/v1-one-time-BEs/docs/14/upsells/14-U1a-opening-beats.md (Protection Ritual)
//       improve-v1/v1-one-time-BEs/docs/14/upsells/14-U2a-opening-beats.md (Manifestation Bracelet)
// Change the spec first, then this file. twelveWords.test.ts reads both specs, and walks every
// reachable string.
//
// Both upsells sell one line: "Keep the old words out while the new ones settle." U1 is for what
// other people say about her, U2 for what she says about herself. Each is a ritual Evelyn performs
// FOR her, and the object carries it. As on 11, bucketMessages is one block for every buyer, and
// U2 never enters the AI stages.
//
// ⛔ Never: who said it · which way the fork went (protect, or keep small) · any hint of the old
// words or the new ones · that the reading is incomplete or won't work without the object · any
// detail she gave us, beyond her first name.
//
// ⚠ Timing. "Tonight" is only ever about the stone. The reading is always "about 24 hours".
//
// Verbatim V1 lines are referenced by index, never retyped.

import type { Upsell1Copy, Upsell2Chain, Upsell2Copy } from "./types";
import { V1_UPSELL1, V1_UPSELL2, V1_CHAIN_1, V1_CHAIN_2 } from "./v1";
import {
  UPSELL_LAVA_INTRO,
  UPSELL_RITUAL,
  UPSELL_BUCKET_MESSAGES,
  UPSELL_DELIVERY,
  UPSELL_OFFER,
  UPSELL_SUCCESS,
  UPSELL_SHIPPING_CONFIRMED,
} from "@/lib/upsellMessages";
import {
  UPSELL2_INTRODUCE,
  UPSELL2_RITUAL_INSTRUCTION,
  UPSELL2_PRICE,
  UPSELL2_DOWNSELL,
  UPSELL2_SUCCESS,
  UPSELL2_SUCCESS_HAS_SHIPPING,
  UPSELL2_SUCCESS_NEEDS_SHIPPING,
  UPSELL2_SHIPPING_CONFIRMED,
} from "@/lib/upsell2Messages";

// ============================================================================
// U1 — the Protection Ritual, for what other people say (14-U1a).
// ============================================================================

const TW_CONFIRMATION = [
  "It's done, {firstName}. I'll lay your twelve and write the words out myself, and your reading will be with you in about 24 hours.",
  "You've nothing to do for that. Don't call around the family, and don't sit up trying to guess it.",
  "Before I let you go, there's one thing I'd like to do for you myself, dear.",
];

const TW_GAP = [
  "Your reading does its own job. You'll have what was said, why it was said, and the twelve words that replace it. It needs nothing added to it.",
  "But think how long you've had the old words, {firstName}. You've had them for years. The new ones will be a day old.",
  "When you put a young plant out, you put a bit of netting around it for the first few weeks. There's nothing wrong with the plant.",
];

const TW_RISK = [
  "I told you it's about to be said again. Somebody new will say it, somebody fond of you, with a smile.",
  "You'll know it when you hear it, because you'll have it written down.",
  "But people who've known you for years have their little sayings about you, and they won't stop because you've had a reading.",
  "On a good day you'll hear one and think nothing of it.",
  "Then you'll hear one when you're worn out, {firstName}, and you'll start to go along with it out of habit.",
  "That's what I'd like to keep off you for the first few weeks.",
];

const TW_QUESTION_1 =
  "Tell me honestly, {firstName}. Has somebody ever said a small thing about you, with a smile, and it was still going around your head days later?";

const TW_QUESTION_1_REPLIES = [
  { text: "Yes, that's happened to me", value: "yes" },
  { text: "I think so, yes", value: "maybe" },
  { text: "I'm not sure", value: "unsure" },
];

const TW_AFTER_Q1: Record<string, string[]> = {
  yes: [
    "Then you know how it goes.",
    "It didn't sound like much when it was said. It was afterwards you found you were still carrying it about.",
    "I'd rather the next one didn't get that far.",
  ],
  maybe: [
    "Most women only notice afterwards.",
    "You're doing the dishes, or driving home, and there it is again.",
    "I'd rather the next one didn't get that far.",
  ],
  unsure: [
    "That's all right. They're easy to miss, because they're usually said kindly.",
    "You'll hear them sooner once you've got your twelve words in front of you.",
    "I'd still like something standing guard while you get used to it.",
  ],
  default: [
    "You know the kind of thing I mean. It's small, and it's said with a smile.",
    "Let me keep those off you for a while.",
  ],
};

const TW_SOLUTION = [
  "So there's one more piece of work I do alongside a reading like yours. A Protection Ritual.",
  "I do it for you, {firstName}. It keeps the old words out while the new ones settle. It starts the night I do the work, so your stone doesn't have to reach you first.",
  "And I put it into something you can wear, so it's on you when you're out among people.",
];

const TW_LAVA_INTRO = [
  UPSELL_LAVA_INTRO[0],
  UPSELL_LAVA_INTRO[1],
  UPSELL_LAVA_INTRO[2],
  "When a volcano erupts, the old ground goes and new ground is left behind. New ground wants a little while before you walk on it.",
  "The stone is porous, full of tiny holes. What's said at you goes into the stone before it gets to you.",
];

const TW_RITUAL = [
  UPSELL_RITUAL[0],
  "Tonight, between 2 and 4am, when the house is quiet, I'll begin.",
  UPSELL_RITUAL[2],
  "I'll call you forward by your three cards. The Sun, Strength and Justice are more than enough to find you by.",
  UPSELL_RITUAL[4],
  "I'll circle your stone with sage smoke seven times. Each time around I tell it out loud what it's for: to keep out what was said behind your back.",
  UPSELL_RITUAL[6],
  UPSELL_RITUAL[7],
];

const TW_FEEL = [
  "Some women feel it the night I work, {firstName}.",
  "Warmth in the chest. Dreams that stay with them after they wake.",
  "Others feel nothing at all, and the work's done just the same.",
];

// One block for everyone. Keeps V1's left-wrist line because DELIVERY and U2 lean on it.
const TW_STONE_BLOCK = [
  "Once your stone is charged, it keeps watch over what's said to you.",
  UPSELL_BUCKET_MESSAGES.love[1],
  "The left side takes things in. Every \"that's just how she is\", every little joke at the table, comes in on that side first.",
  "The stone takes the weight of it before it gets to you. You'll still hear every word, {firstName}. It won't settle, that's all.",
  "It doesn't do your reading's job. Your reading gives you the new words. The stone stands on your left while they settle.",
];

const TW_DELIVERY = [
  UPSELL_DELIVERY[0],
  UPSELL_DELIVERY[1],
  UPSELL_DELIVERY[2],
  UPSELL_DELIVERY[3],
  "The protection holds strong for at least 30 days, longer for most people. That's time enough for twelve new words to feel like yours.",
];

const TW_OFFER = [
  UPSELL_OFFER[0],
  UPSELL_OFFER[1],
  "If you were at my table I'd tell you to have both. The reading gives you the new words. The stone keeps the old ones out while they settle.",
  "Shall I do your stone tonight?",
];

const TW_U1_SUCCESS = [
  UPSELL_SUCCESS[0],
  "Your reading and your stone are both booked now.",
  "I'll do your stone tonight. Your reading still comes in about 24 hours.",
  UPSELL_SUCCESS[3],
  UPSELL_SUCCESS[4],
];

const TW_U1_SHIPPING_CONFIRMED = [
  UPSELL_SHIPPING_CONFIRMED[0],
  UPSELL_SHIPPING_CONFIRMED[1],
  UPSELL_SHIPPING_CONFIRMED[2],
  "If you feel warmth tonight, or your dreams run vivid, that's me.",
  "Watch your inbox. Your reading arrives in about 24 hours.",
  "Thank you for letting me do this, {firstName}.",
  "Read it when it comes, dear. Don't wait for the stone.",
];

const TW_U1_SOFT_DECLINE = [
  "I understand, {firstName}. That's your call.",
  "Your reading's whole without the stone. You'll have everything I promised you.",
  "If somebody says a little something about you this week, don't agree with it. That's all you need to remember.",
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
  LAVA_INTRO: TW_LAVA_INTRO,
  RITUAL: TW_RITUAL,
  FEEL: TW_FEEL,
  DELIVERY: TW_DELIVERY,
  OFFER: TW_OFFER,
  SUCCESS: TW_U1_SUCCESS,
  SHIPPING_CONFIRMED: TW_U1_SHIPPING_CONFIRMED,
  SOFT_DECLINE: TW_U1_SOFT_DECLINE,
  // Universal — ignores bucket + personName, always the same block.
  bucketMessages: () => TW_STONE_BLOCK,
  // Routes around V1's questions 2 and 3, as 11 does: their answers talk about her "energy".
  chain: { ...V1_CHAIN_1, LAVA_INTRO: "RITUAL", FEEL: "BUCKET" },
  pauses: { RITUAL: "I'm listening", BUCKET: "Tell me" },
  acceptLabel: "Yes, keep the old words out",
  ctaReassurance: "Take your time.",
  placeholderNames: ["Friend"],
};

// ============================================================================
// U2 — the Manifestation Bracelet, for what she says about herself (14-U2a).
// ============================================================================

const TW_PATH_A_OPEN = [
  "{firstName}... both are booked. Your reading and your stone.",
  "Your stone goes on my altar tonight. Your reading will be with you in about 24 hours.",
  "One more thing while I've got you. The stone minds what other people say about you.",
  "This is about what you say, {firstName}.",
  "\"Oh, don't mind me.\" \"That's just me.\" You've said things like that for so long you don't hear them any more.",
  "That's the other way the old words get in. You let them in yourself, to be polite.",
];

const TW_PATH_B_OPEN = [
  "{firstName}... the stone's your call, and I'll leave it there. Your reading will be with you in about 24 hours either way.",
  "But before I lay your twelve, there's one card I want to say a bit more about.",
  "The Sun. Look at the child on that horse, arms flung out wide. Nobody's told that child what she's like yet, so she isn't saying sorry for any of it.",
  "Now listen to yourself for a day, {firstName}. \"Oh, don't mind me.\" \"That's just me.\" You've said things like that for so long you don't hear them any more.",
  "That's one way the old words get in. You let them in yourself, to be polite.",
];

const TW_U2_GAP = [
  "Your reading gives you twelve new words. That part's settled, and it doesn't need this or anything else.",
  "But new words settle by being used, {firstName}. The more you say them, the less room there is for the old ones.",
  "So I'd like them on you, where you'll see them.",
];

const TW_INTRODUCE = [
  UPSELL2_INTRODUCE[0],
  "It isn't to guard you, and it isn't to pull anybody to you. It's for what goes out from you.",
  "Eight stones on one bracelet, and each one has its own job.",
  "I call it a Manifestation Bracelet, and I only offer it to women who've got new words coming.",
  "You have, {firstName}. I'm writing yours.",
];

const TW_STONES = [
  "Eight stones, {firstName}. Each one helps the new words along in its own way.",
  "Green Aventurine — the luck stone. This one opens doors. New connections. Unexpected opportunities. The good things you talked yourself out of before anybody else could.",
  "Citrine — the merchant's stone. Traders have carried it for centuries. It's for the feeling that you deserve what's coming to you.",
  "Amethyst — your intuition amplifier. It helps you catch the old words while they're still on the tip of your tongue.",
  "Tiger's Eye — the stone of bold action. It goes to work on the moments when you'd normally hang back, and it gets you to say yes.",
  "And four more working together. Clear Quartz, Hematite, Pyrite and Malachite. They hold the rest steady while something new takes.",
  "Eight stones, all charged while your twelve are on my table.",
];

const TW_RITUAL_INSTRUCTION = [
  UPSELL2_RITUAL_INSTRUCTION[0],
  "Your right side is the side that reaches out. Every hand you shake, every door you knock on, every time you say what you'd like.",
  "When your twelve new words are written, I read them over the stones, out loud, once for each stone.",
  "So when you catch sight of it on your wrist, you'll know what it's carrying.",
  "It won't change what other people say, {firstName}. I'm not going to pretend it does. It keeps your own words going out, so the old ones don't get back in that way.",
];

const TW_RITUAL_PATH_A_EXTRA =
  "And with your lava stone on your left for what comes IN, and the bracelet on your right for what goes OUT, the old words haven't got a way back.";

const TW_WHAT_RECEIVE = [
  "I do the charging while your twelve are on my table. By the time the bracelet reaches you, it's done.",
  "You'll also get a short guide. It's a 3-minute ritual for the mornings, and it's simple.",
  "What you'll likely notice first is small. You'll start to say \"don't mind me\", and you'll stop halfway.",
];

const TW_PRICE = [
  UPSELL2_PRICE[0],
  "There's a 30-day guarantee. If you don't feel the difference in yourself, every penny back.",
];

const TW_URGENCY = [
  "I can only charge the stones while your twelve are on my table, {firstName}. Once your reading's sent, that's done.",
  "You get your twelve new words either way, bracelet or no bracelet.",
  "But if you'd like them on your right wrist as well... this is the moment.",
];

// ⚠ [4] types $30, which must match the engine's bracelet downsell.
const TW_DOWNSELL = [
  UPSELL2_DOWNSELL[0],
  UPSELL2_DOWNSELL[1],
  "I have a bracelet that's already been cleansed and prepared. It just hasn't been charged to anyone yet. It won't carry your words the way a fresh one would...",
  "But I can still read them over it once before it goes in the mail. The stones do their work on their own.",
  "I can send it to you for $30 instead. Same eight stones. Just prepared differently.",
  UPSELL2_DOWNSELL[5],
];

const TW_SUCCESS_MIDDLE = [
  "I'll do your Manifestation Bracelet while your twelve are on my table.",
  "Eight stones, with your new words read over them.",
];

const TW_U2_SHIPPING_CONFIRMED = [
  UPSELL2_SHIPPING_CONFIRMED[0],
  UPSELL2_SHIPPING_CONFIRMED[1],
  UPSELL2_SHIPPING_CONFIRMED[2],
  "Watch your inbox. Your reading arrives in about 24 hours.",
  "Thank you for letting me do this, {firstName}.",
  "Read it the day it comes, dear. Don't wait for the bracelet.",
];

const TW_U2_SOFT_DECLINE = [
  "I understand, {firstName}. Your reading does its job with or without it.",
  "When your new words come, read them out loud. I ask everyone to.",
  "Watch your inbox. Your reading arrives in about 24 hours.",
  "Take care, dear. I'll get back to your cards.",
];

// Skips the AI stages (they need a bucket 14 doesn't have), the three shared questions, and the
// social proof, as 12 does.
const TW_CHAIN_2: Upsell2Chain = {
  ...V1_CHAIN_2,
  PATH_A_OPEN: "GAP",
  PATH_B_OPEN: "GAP",
  GAP: "INTRODUCE",
  STONES: "RITUAL_INSTRUCTION",
  WHAT_RECEIVE: "PRICE",
};

export const TWELVE_WORDS_UPSELL2: Upsell2Copy = {
  ...V1_UPSELL2,
  PATH_A_OPEN: TW_PATH_A_OPEN,
  PATH_B_OPEN: TW_PATH_B_OPEN,
  GAP: TW_U2_GAP,
  INTRODUCE: TW_INTRODUCE,
  STONES: TW_STONES,
  RITUAL_INSTRUCTION: TW_RITUAL_INSTRUCTION,
  RITUAL_PATH_A_EXTRA: TW_RITUAL_PATH_A_EXTRA,
  WHAT_RECEIVE: TW_WHAT_RECEIVE,
  PRICE: TW_PRICE,
  URGENCY: TW_URGENCY,
  DOWNSELL: TW_DOWNSELL,
  SUCCESS: [UPSELL2_SUCCESS[0], ...TW_SUCCESS_MIDDLE, UPSELL2_SUCCESS[3]],
  SUCCESS_HAS_SHIPPING: [
    UPSELL2_SUCCESS_HAS_SHIPPING[0],
    ...TW_SUCCESS_MIDDLE,
    UPSELL2_SUCCESS_HAS_SHIPPING[3],
  ],
  SUCCESS_NEEDS_SHIPPING: [
    UPSELL2_SUCCESS_NEEDS_SHIPPING[0],
    ...TW_SUCCESS_MIDDLE,
    UPSELL2_SUCCESS_NEEDS_SHIPPING[3],
    UPSELL2_SUCCESS_NEEDS_SHIPPING[4],
  ],
  SHIPPING_CONFIRMED: TW_U2_SHIPPING_CONFIRMED,
  SOFT_DECLINE: TW_U2_SOFT_DECLINE,
  chain: TW_CHAIN_2,
  pauses: { GAP: "Go on", STONES: "I'm listening", WHAT_RECEIVE: "Tell me" },
  downsellDeclineLabel: "No thanks, just my reading",
  downsellReassurance: "", // empty: the bubble above already says it, so no line shows
  placeholderNames: ["Friend"],
};
