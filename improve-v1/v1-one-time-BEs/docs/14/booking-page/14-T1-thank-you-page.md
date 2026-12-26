# 14-T1 — Thank-you page *(The Twelve Words)* — the receipt

| | |
|---|---|
| **Offer** | 14 The Twelve Words — READING · about 24 hours · no reply needed |
| **URL** | `/tarot/twelve-words/success?s=<session>`, reached after Upsell 2 |
| **Archetype** | **Receipt.** Confirm, name the email subject, stop. Sells nothing. One gift under it: [`14-T1-gift`](14-T1-gift.md) |
| **Voice** | Evelyn's |
| **Name** | her first name from `?fn=`, or from the birth name she typed, or *dear* |
| **Delivery title** | `%FIRSTNAME% — your twelve words are written out` — ⛔ word for word what [`14-T3`](../order-emails/14-T3-confirmation.md) and [`14-T4`](../order-emails/14-T4-delivery.md) say |

---

## While it loads

*Confirming your order.*

---

## The receipt

### Thank you, %FIRSTNAME%.

You could have left this alone. You asked what was said instead, and I'm glad you did.

Your twelve are on my table now, and I've started.

Your reading arrives in **about 24 hours**, by email, under this title:

> ### %FIRSTNAME% — your twelve words are written out

If a full day passes and it isn't there, look in your promotions tab first. Then reply to your confirmation email, or write to **hi@theseerwithin.com**, and I'll sort it out.

There's nothing else to do. You don't have to ask anyone about it.

Your confirmation is on its way now, with the subject **Your Twelve Words reading is confirmed**.

— Evelyn

---

## Only if the reading has already gone out *(`deliveredAt` is set)*

The first three lines become:

They're written out, and your reading's been sent. Look for this title:

> ### %FIRSTNAME% — your twelve words are written out

---

## P.S. — bump buyers only *(`bumpPurchased: true`)*

P.S. You added The Answer. It's the last page of your reading. Read your twelve cards first, and then it'll make sense.

---

## Fallback — the order can't be verified

*(No `?s=`, not this offer's order, not paid, refunded, or the lookup failed. ⛔ No receipt lines, no P.S.)*

### Thank you, dear.

I can't show your order on this page just now. Your confirmation email has the details, with the subject **Your Twelve Words reading is confirmed**.

If it hasn't come, write to **hi@theseerwithin.com** and someone will find your order.

— Evelyn

---

## Build notes

- **No times of day.** Delivery can land at any hour.
- **With no first name** the title reads *"dear — your twelve words are written out"*.
- **The gift.** Joel, 2026-12-26: 15 free minutes with Evelyn under the receipt, as on 12. Copy, grant and chat brief: [`14-T1-gift`](14-T1-gift.md). Verified orders only, ⛔ never on the fallback.
- ⚠ **Wrong birth details.** Nothing here invites a fix, as 11. She replies to the confirmation email.
