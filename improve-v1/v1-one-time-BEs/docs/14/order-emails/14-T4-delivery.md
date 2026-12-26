# 14-T4 — Delivery email *(The Twelve Words)*

| | |
|---|---|
| **Subject** | `%FIRSTNAME% — your twelve words are written out` — ⛔ word for word what [`14-T1`](../booking-page/14-T1-thank-you-page.md) and [`14-T3`](14-T3-confirmation.md) told her to watch for |
| **Trigger** | AWeber Campaign, tag applied: `be-14-delivered`. The same email again for `be-14-delivered-2` and `-3` (she ordered again). Wait: none. ⛔ Not built in AWeber |
| **Carries** | the link to her PDF, written here as `{{AWEBER_READING_URL}}`. ⚠ Give 14 its own custom field (proposed `14_twelve_words_reading_url`): on the shared one, a buyer of two offers gets the other offer's link |
| **Purpose** | The envelope. Hand it over, give the instruction that stops a refund, point at the answer. **Sells nothing. Summarises nothing** |

---

**Subject:** %FIRSTNAME% — your twelve words are written out

**Preheader:** Start at the first card. One thing before you open it.

---

Dear %FIRSTNAME%,

They're written out. **[Open your reading here]({{AWEBER_READING_URL}})**

One thing before you do. **Start at the first card and read in order.** Each card gives up one word, and you'll want to run ahead to the end. Don't. The sentence makes more sense when you've watched it arrive.

The lion gets settled at card four. You'll have it there, flat, one or the other.

Cards seven to nine are the hardest part. Don't stop there.

When you get to the new twelve words, read them out loud. I ask everyone to.

There's nobody you need to call afterwards. Read it when you've got the house to yourself.

If the link won't open, reply to this email and I'll send it another way.

Yours, and saying it to your face,

— Evelyn

## Build notes

- **The subject is copied, not written.** ⚠ In AWeber the first-name merge is typed by hand. Use the `"dear"` fallback so it matches T3's box.
- **Card numbers** come from `../product/14-P1-plan.md`. ⚠ If the reading moves the protect-or-small answer or the low point, change these lines.
- ⛔ **Not said here:** any of the words, or which way the answer went.
- **No bump mention.** Bump buyers were told on T1.
- **The sign-off** is the letter's own.
