# 14-C1 — Booking page *(The Twelve Words)* — two fields, one optional box

| | |
|---|---|
| **Offer** | 14 The Twelve Words — READING · **$35** fixed · about 24 hours · no reply needed |
| **URL** | `/tarot/twelve-words` · receipt at `/tarot/twelve-words/success` ([`14-T1`](14-T1-thank-you-page.md)) |
| **Arrives from** | the CTAs in [`14-E1`](../sales-emails/14-E1-esl-v1.md), `?c=1…6&fn=<first name>`. Neither is shown |
| **Treatment** | Page only, as 11 |
| **Asks for** | birth name, date of birth. First name comes from `?fn=`, with no field. Stored in `be_order_intake`, never Stripe |
| **Order bump** | The Answer, $12.77, never pre-checked ([`14-C3`](14-C3-order-bump.md)). The only box on the page |
| **Voice** | Plain second person. The bump and the button are in her voice. Evelyn speaks only the signed reason line |

⛔ **Never say or promise who said it** (Joel, 2026-12-26). What was said, why it was said, and the twelve words that replace it.

---

## First screen (the whole decision)

**Eyebrow:** Evelyn Cross

**Title:** What was said about you

**Sub-line:** Evelyn writes out the twelve words, why they were said, and the twelve that replace them.

**Reason line, top of the white sheet, signed:** *"Your date tells me where to look. Your birth name tells me the rest."* — Evelyn

**Field 1 label:** Your first and last name on your birth certificate

**Field 1 hint:** If you married and changed your name, use your maiden name.

**Field 2 label:** Your date of birth

**Field 2 hint:** For example, 03 14 1961

**Field 2 boxes:** `MM` · `DD` · `YYYY`

**Price line:** **$35** | Paid once / Your reading in about 24 hours / You don't have to face anyone

**The bump:** [`14-C3`](14-C3-order-bump.md).

**The total:** Total · $35.00, plus $12.77 while the bump is ticked. Worked out from the catalog, never typed.

> ### TELL ME WHAT WAS SAID

Until both fields are filled it looks disabled, and a tap jumps to the first thing missing.

**Under it, while anything is missing:** *Fill in both boxes to continue.*

**Small print, under the button:** Secure payment is next · Refund policy · hi@theseerwithin.com

---

## Field errors

Word for word from `MarcusBooking.tsx`, as 11. Checked on press only.

| Field | Error |
|---|---|
| Birth name, no space between two names | please enter your first and last name as it is on your birth certificate. |
| Month | enter the month as a number from 1 to 12. |
| Day | enter the day as a number from 1 to 31. |
| Year | the year should have four numbers, for example 1961. |
| Day not in that month | that month does not have that many days — please check the day. |
| Under 18 (server) | You need to be 18 or over to book this reading. |

## Back from the secure checkout page (`?cancelled=1`)

*You haven't been charged. Your details are still here.*

The bump comes back unticked. It's never restored.

---

## Below the fold

### What you get

- Your twelve cards. Each one gives up one word, until the whole sentence is written out.
- Why it was said: to protect you, or to keep you small. You get one flat answer.
- What it has kept you from, worked out from your birth name.
- The twelve words that replace it.
- A link to your reading, by email, in about 24 hours.

The reading doesn't name anyone. You don't have to ask your family, and you don't have to have it out with anybody.

**Footer strip:** 🔒 Secure checkout · One-time · no subscription

---

## Build notes

- **The one commitment is the button.** On 11 Joel removed the required tick (2026-11-02: one box only, the optional bump), so there's no second box here. The button says it in her own words.
- **"The reading doesn't name anyone"** is there so nobody pays expecting a name. It promises nothing about who.
- **The reason line** is the sentence Joel set for 11. It's true here only if both her birth name and her date really change how the cards are laid.
- **Tighter than 11.** 11's button falls below the first screen on the two short phones. This page puts the date example beside its label, and keeps the bump short, so price and button both fit.
- **"About 24 hours"** everywhere, because the letter says about.
- **Free chat gift on the receipt** (Joel, 2026-12-26): 15 minutes with Evelyn, [`14-T1-gift`](14-T1-gift.md). The booking page doesn't mention it.
