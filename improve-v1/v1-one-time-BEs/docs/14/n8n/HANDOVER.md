# 14 · The Twelve Words: the delivery flow

Written 2026-12-26. **State: built and tested on this Mac only. Nothing has been put on n8n, and no outside service has been called.** The twelve readings are being reworked, so the texts in the build are the draft ones.

## What it does

She pays. Stripe wakes the flow. The flow asks our app for her order, works out her reading, makes the PDF, stores it, waits until 23 hours 30 minutes after she paid, asks the app again (a refund stops it here), then puts her link and the tag `be-14-delivered` on her AWeber record. AWeber sends the email. No AI writes anything at order time.

It is offer 11's live flow, step for step. For the diagram, the runbook and the n8n traps, read [11's handover](../../11/n8n/HANDOVER.md). Only the differences are here.

## How her reading is put together

| Her detail | Picks |
|---|---|
| Date of birth | one of twelve readings |
| Birth name, all letters | the first and third passages |
| Birth name, a e i o u only | the second and fourth passages |
| Two of the three the same | one extra line in front of a passage |
| The bump | The Answer, as the last page |

She never sees a number. The sums are the same as `server/lib/numerologyEngine.ts`.

**Her first name:** the letter's `?fn=`, then the first name in her birth name. With neither, "Dear friend," and her name simply drops out of the sentences.

**The flow stops and emails the team (HOLD)** when the birth name, date or email is missing, the date isn't real, or the name has no a, e, i, o or u ("Lynn Byrd"). 11 counts a Y in that last case. The engine doesn't, so 14 doesn't guess.

## To change something

| Change | Edit |
|---|---|
| A reading, a passage or The Answer | its file in `product/` or `booking-page/` |
| ⭐ **How the readings are laid out** (sections, headings, cards) | **`scripts/reading-format.mjs`, and only that.** Its top comment lists what it hands on |
| How a page looks | `scripts/nodes/html.js` |
| The steps, tags, ids or wait | `scripts/build-14.mjs` |

⛔ Never edit the files in `build/`. After any change, from this folder:

```
node scripts/build-14.mjs                      # makes both flow files; stops if a text is out of shape
npx tsx scripts/check-14.mjs                   # numbers, 85 made-up buyers, the whole chain; must say ALL PASS
node scripts/make-14-pdfs.mjs                  # 14 PDFs into runs/ (not in git); --all makes one per buyer
python3 scripts/check-14-pdfs.py               # looks at every page for gaps, stray headings and lone lines
```

## What Joel must create or supply

1. AWeber custom field `14_twelve_words_reading_url` on list 6972552.
2. AWeber delivery email (14-T4), started by the tag `be-14-delivered`, linking to that field. Subject: `%FIRSTNAME% — your twelve words are written out`
3. AWeber confirmation email (14-T3), started by the tag `be-14-twelve-words`.
4. An empty, inactive n8n workflow for the test drive. Its id goes in `TEST_WF_ID` in `build-14.mjs`.
5. A Stripe webhook for `checkout.session.completed`, to the live flow's address (path `twelve-words-delivery`).
6. A yes that 14 uses the same four n8n logins and error email as 11. Their ids are copied from 11's files and weren't checked on n8n.
7. Offer 14 on Production, so the app can answer for it.

## Not tested, because it needs the live services

n8n itself, the real 23.5-hour wait, PDFShift's own rendering, the upload and link, the AWeber update, and marking the order delivered. There is no push script for 14 yet.

## Known limits (the same as 11)

- PDFShift fetches the card pictures itself. If one fails, there's a gap and no error (the card's name should show instead).
- A partial refund doesn't stop delivery.
- Two copies of the same Stripe event could both pass the last check.
