# 14 · The Twelve Words: the delivery flow

Written 2026-12-26. **State: the test version ran on n8n on 2026-12-26; the live version is not on n8n.** All twelve readings are in and approved-shape (`product/14-P8-reading-NN.md`). Test workflow `Ypcmg6TZrl7wKdsj`, inactive: 18 of 18 made-up orders (executions 60335 to 60352) ended as planned, and all 8 PDFs that PDFShift made pass `check-14-pdfs.py` (before re-orders were added; the current build has run on this Mac only) (copies in `runs/n8n-test/`, not in git; `make-14-pdfs.mjs` leaves that folder alone). **A buyer whose reading isn't in the build HOLDs. It never falls back to an older draft.** Don't go live until `sh scripts/all-14.sh` passes.

## What it does

She pays. Stripe wakes the flow. The flow asks our app for her order, works out her reading, makes the PDF, stores it, waits until 23 hours 30 minutes after she paid, asks the app again (a refund stops it here), then puts her link and the tag `be-14-delivered` on her AWeber record. AWeber sends the email. No AI writes anything at order time.

It is offer 11's live flow, step for step. For the diagram, the runbook and the n8n traps, read [11's handover](../../11/n8n/HANDOVER.md). Only the differences are here.

## How her reading is put together

| Her detail | Picks |
|---|---|
| Date of birth | one of twelve readings |
| Birth name, all letters | the first and third passages |
| Birth name, a e i o u only (Y counts only when it has none of them, as in "Lynn Byrd") | the second and fourth passages |
| Two of the three the same | one extra line in front of a passage |
| The bump | The Answer, as the last page |

She never sees a number. The sums are the same as `server/lib/numerologyEngine.ts`, except for that Y: the engine gives nothing there, and 14 does what 11 does.

**Her first name:** the letter's `?fn=`, then the first name in her birth name. With neither, the line with her name at the top is left out, the letter starts at its first sentence, and her name drops out of the others.

**The flow stops and emails the team (HOLD)** when the birth name, date or email is missing, the date isn't real, the name has no a, e, i, o, u or y, or her reading isn't in the build.

## When she orders again

The app's answer carries `earlierOrders`: this email's earlier orders, oldest first. Node 3 works through them again to see which readings and passages she's had, then picks new ones: her date picks the first reading, her name the second and third. Node 4 swaps in the opening from `product/14-P8-again.md`. The sent tag becomes `be-14-delivered-2` or `-3`. HOLDs: `earlierOrders` missing (the app is too old), her last one not delivered yet, or a fourth order. Rules and reasons: `product/14-REORDERS.md`.

## The pages

Cover · her name and the opening · the twelve cards · The Twelve Words (starts a page) · the cards page · Before I Put the Cards Away · The Answer (bump only).

- **Each card:** a small real Rider-Waite picture, the question large, the answer bold beside a rule. The word that comes out is in a box, so she can find all twelve by leafing through.
- **The cards page** shows the old sentence across her twelve cards, with the new one large beneath. It comes right after "The words that replace it". Any earlier and it gives away both sentences before their scenes.

## To change something

| Change | Edit |
|---|---|
| A reading, a passage or The Answer | its file in `product/` or `booking-page/` |
| ⭐ **How the readings are laid out** (sections, headings, cards) | **`scripts/reading-format.mjs`.** Its top comment lists what it hands on. A new kind of block also needs a look in `nodes/html.js` |
| How a page looks | `scripts/nodes/html.js` |
| The steps, tags, ids or wait | `scripts/build-14.mjs` |

⛔ Never edit the files in `build/`. After any change, from this folder:

```
sh scripts/all-14.sh          # rebuilds and checks everything; fails unless all twelve readings are in
sh scripts/all-14.sh --part   # the same with whichever readings are ready (never for going live)
```

It runs four steps, which also work alone: `node scripts/build-14.mjs` (both flow files, and which readings are waiting and why), `npx tsx scripts/check-14.mjs` (sums, made-up buyers, the whole chain; must say ALL PASS), `node scripts/make-14-pdfs.mjs` (clears `runs/`, then one PDF per ready reading, plus one with The Answer, one long name and one with no first name; not in git), and `python3 scripts/check-14-pdfs.py` (every page: gaps, stray headings, lone lines, the cards page's place).

If a reading is edited while it runs, the build and the check can disagree. Run it again.

## What Joel must create or supply

1. AWeber custom field `14_twelve_words_reading_url` on list 6972552.
2. AWeber delivery email (14-T4), started by the tag `be-14-delivered`, linking to that field. Subject: `%FIRSTNAME% — your twelve words are written out`
3. AWeber confirmation email (14-T3), started by the tag `be-14-twelve-words`.
4. Done: the test workflow is `Ypcmg6TZrl7wKdsj`.
5. A Stripe webhook for `checkout.session.completed`, to the live flow's address (path `twelve-words-delivery`).
6. A yes that 14 uses the same four n8n logins and error email as 11. Their ids are copied from 11's files and weren't checked on n8n.
7. Offer 14 on Production, so the app can answer for it.

## Not tested, because it needs the live services

The real 23.5-hour wait (the test waited about 25 seconds), the upload and link, the AWeber update, and marking the order delivered. There is no push script: the test version went up through the signed-in n8n tab (every `/rest` call needs the `browser-id` header).

## Known limits (the same as 11)

- PDFShift fetches the card pictures itself. If one fails, there's a gap and no error (the card's name should show instead).
- A partial refund doesn't stop delivery.
- Two copies of the same Stripe event could both pass the last check.
