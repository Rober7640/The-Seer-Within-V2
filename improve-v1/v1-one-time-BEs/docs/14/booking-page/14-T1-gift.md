# 14-T1 gift — 15 free minutes with Evelyn *(The Twelve Words receipt)*

| | |
|---|---|
| **Decision** | Joel, 2026-12-26: 14's receipt carries the same free gift as 12's |
| **Where** | Under the receipt on [`14-T1`](14-T1-thank-you-page.md), `/tarot/twelve-words/success?s=<session>` |
| **Shows** | Verified, paid 14 orders only, and only once the handoff link is real. ⛔ Never on the fallback. If the handoff fails, nothing shows |
| **Pattern** | 12's gift ([`12-T1-gift`](../../12/booking-page/12-T1-gift.md)), mirrored, not shared |
| **Code** | `server/lib/twelveWordsTyGift.ts` · `POST /api/backend/twelve-words/gift-handoff` · `client/src/lib/twelveWordsReceipt.ts` (`WORDS_GIFT`) |

---

## What the card says

The card is 12's. The writing and sent lines and the first thing to bring are 14's. ⚠ Not yet read by Joel as a finished card.

**Header:** Evelyn's photo (`/evelyn-avatar.png`, with a green "online" dot), then the headline in her voice: Come and talk to me, Sarah. *(No usable first name: "Come and talk to me.")* Under it: Evelyn Cross.

**While the words are being written out:** While I write your words out, come and talk to me. The first 15 minutes are on me.

**Once the reading has been sent** *(`deliveredAt` is set)*: Once you've read your twelve words, come and talk to me. The first 15 minutes are on me.

**Three things to bring** *(gold sparkle each)*:

- Tell me what you've been putting off
- Bring the question that's been on your mind
- Being written: Ask me where to start, once your reading's in · Sent: Ask me where to start with your reading

⛔ None of them invites her to ask Evelyn for the words or who said them: the chat never does.

**Voucher:** Free · 15 min | Gift voucher · 15 minutes of free chat · with Evelyn Cross

**Button** *(gold, full width, larger)*: Claim my 15 free minutes →

**Under the button:** A private chat, just you and me. Your 15 minutes are already set aside.

---

## The link

| | |
|---|---|
| **Tag** | `be14-ty-evelyn` (server, receipt and lander hold the same string; a test checks all three) |
| **UTM** | `utm_source=be14_ty&utm_medium=thankyou&utm_campaign=evelyn_15` |
| **Has a V2 account** | `/evelyn?token=<magic token>&campaign=be14-ty-evelyn&…` — straight in, logged in |
| **No account** | `/evelyn?campaign=be14-ty-evelyn&…&email=<order email>&name=<first name>` — prefilled signup |

The email always comes from the paid order, never from the page.

## The grant

- 15 minutes, **added** to her balance, once only, under 14's own tag in `promo_grants`.
- Needs an arrival from 14's receipt **and** a paid `twelve-words` order on her email. A refunded order doesn't count.
- Claimed on arrival when the server knows who she is (magic token or signed in), or at email verification for a new account (tier `twelve-words-thankyou`, after 11's and 12's, before /fb's).

---

## What Evelyn knows when the chat opens

The brief is loaded for 7 days after an arrival from 14's receipt, with a paid order behind it. The newest arrival among 11's, 12's and 14's receipts picks the brief.

**She knows:**

- Her first name, if the order has one.
- What she booked: The Twelve Words, a written reading. It writes out the words, why they were said and the twelve that replace them, and doesn't name who. Her date of birth gives the number that shows what she's strongest in, which is where the words went in; her birth name gives what they've kept her from. Both set how the cards are laid.
- How it began: Evelyn wrote to her about the twelve words and showed her the Sun, Strength and Justice. Strength left open whether they were said to protect her or keep her small.
- The state, one of two:
  - **Being written:** it reaches her by email in about 24 hours. Nobody has to be asked.
  - **Sent:** it has gone to her by email. Evelyn doesn't have it open and doesn't have its words.

**The rules she's given:**

- Never work out, guess, suggest or hint at any of the twelve words, or the replacement twelve. Not even as an example.
- Never say or guess who said them. If she names somebody, don't agree and don't deny.
- Never say whether it was to protect her or keep her small. The reading answers that.
- Never claim to be looking at her cards or reading, and never quote from it.
- If she says what she thinks the words are, take it as given. Never confirm, correct or finish it.
- Never give her new words or a phrase to say to anyone.
- Never work out or tell her a number from her birth date or name, or what hers is strongest in. If she quotes one, take it as given.
- Wrong birth name or date: reply to the confirmation email or write to hi@theseerwithin.com.
- No prices, payments or orders. No details of the bump or the upsells.
- The greeting is 1–2 short sentences, under 35 words, no "welcome", none of the words, and ends on an open question about what's on her mind.

**Left out on purpose:** the sentence, the replacement, the why, her birth name and birth date. They aren't in the prompt at all, so they can't leak.

---

## Build notes

- **A receipt, then the gift, then stop.** As on 12, the gift is the one exception to P7.
- **No price** on the card.
- ⚠ **One buyer, several receipts.** 11, 12 and 14 can sell to the same person. Each gift is its own, once. At email verification only one tier can win (11's, then 12's, then 14's), so a brand-new account that came from more than one receipt gets the others only on a later signed-in arrival from that receipt.
