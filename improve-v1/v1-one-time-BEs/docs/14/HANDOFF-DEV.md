# Offer 14 · The Twelve Words: developer handoff

Written 2026-12-26 for whoever takes it live. Joel: "handoff doc. dev will handle the final mile integration".

**In one line:** the pages, readings, delivery flow and emails are written, approved and tested. What's left is connecting AWeber, Stripe and n8n, one test purchase, and the deploy.

| | |
|---|---|
| Branch | `14-twelve-words`. On GitHub, with pull request #202 open into `development`. Merged cleanly with `origin/development` when checked on 2026-12-26 |
| Database | No migration. It uses `be_orders`, `be_order_intake` and `be_upsell_orders`. ⛔ Never `db:push` |
| Money switch | `readyForMoney: false` in `shared/backendOffers.ts` (`twelve-words`). It flips last |
| Pages | `/tarot/twelve-words` → Stripe → `/offers/upsell/welcome1` and the second upsell → `/tarot/twelve-words/success` |
| Prices | Reading $35, bump $12.77, each bracelet $47 or $30 |

## What a buyer goes through

1. The sales email links to the booking page, which asks for her date of birth and birth name.
2. She pays, sees two bracelet offers, then the thank-you page with 15 free minutes.
3. The app adds her to AWeber list 6972552 with a tag, which sends the confirmation email.
4. The same Stripe event starts the n8n flow. It picks her reading, makes the PDF and stores it.
5. 23 hours 30 minutes after she paid, it checks she wasn't refunded, saves the link on her AWeber record and adds a second tag. That tag sends the delivery email.

No AI runs at order time. There are twelve fixed readings. ⛔ Her birth numbers decide which one she gets, and nothing she sees may say so.

## When she orders again (new, no other offer has this)

| What happens | What the flow does |
|---|---|
| Same birth date again | A different reading, with its own opening. Never one she's had |
| Another birth date | A first reading for that person, by the name in the birth name |
| A second order before the first is delivered | Stops and emails the team: it may be a mistake |
| A fourth order from one email | Stops and emails the team: send it by hand |

- The app sends n8n an `earlierOrders` list on `GET /api/be/twelve-words/fulfilment/:sessionId` (`server/lib/twelveWordsReorders.ts`).
- ⛔ **Deploy the app before turning on the flow.** Without `earlierOrders`, the flow stops every order rather than risk sending a repeat.
- A second order gets tags ending `-2`, a third `-3`. An AWeber campaign started by a tag she already has may not run again.

## To do, in order

### 1. AWeber (by hand, the API can't build campaigns)

On list **6972552**, create the custom field `14_twelve_words_reading_url`, spelled exactly like that. The send fails without it. ⚠ Its name starts with a digit, as 11's does. Check AWeber accepts it.

| Email | Text | Started by each of these tags |
|---|---|---|
| Confirmation | `order-emails/14-T3-confirmation.md` | `be-14-twelve-words`, `be-14-twelve-words-2`, `be-14-twelve-words-3` |
| Delivery | `order-emails/14-T4-delivery.md` | `be-14-delivered`, `be-14-delivered-2`, `be-14-delivered-3` |

- That's six campaigns with two texts, or fewer if AWeber lets one campaign start from any of three tags.
- The delivery subject must be exactly `%FIRSTNAME% — your twelve words are written out`. The thank-you page and confirmation tell her to look for it.
- The delivery email's link is the custom field above.
- ⛔ Don't start anything on list 6972554 from `be-14-twelve-words`. The bump write puts the same tag there, so she'd get two confirmations.

**Bracelet lists:** make one for the quartz and one for the citrine, each with a confirmation email. Then replace the two placeholder `listId`s in `server/lib/backendCustomerList.ts`:

| Product | Placeholder now | Tag |
|---|---|---|
| `be_quartz_words_ritual` | 6972555 | `be-14-upsell1-quartz` |
| `be_citrine_asking` | 6972556 | `be-14-upsell2-citrine` |

⛔ With the placeholders left in, a buyer may get the Protection Ritual or lava bracelet email. The bracelet email texts are written, but Joel hasn't read them yet:

- Quartz: `order-emails/14-T5-quartz-confirmation.md`
- Citrine: `order-emails/14-T6-citrine-confirmation.md`

⚠ The app adds her to these lists when she pays, **before** the address form, so both emails ask her to reply if she didn't give an address. Someone must read those replies. ⚠ A second bracelet order gets the same tag as the first, so AWeber may not send the email again. Her order is still recorded.

### 2. Development site

1. Review and merge pull request #202 into `development`.
2. The service needs `BACKEND_CHECKOUT_TEST_MODE=true`, a Stripe `sk_test_` key and `BE_FULFILMENT_TOKEN`.
3. Buy with a test card, taking the bump. Check the tag, both upsells, the thank-you page and the free minutes.
4. ⚠ The n8n flow asks **theseerwithin.com** for the order, so it can't deliver a development purchase as built. To test delivery there, change `C.app` in `n8n/scripts/build-14.mjs`, rebuild, use a separate test workflow, and change it back.

### 3. n8n

1. Run `sh scripts/all-14.sh` in `docs/14/n8n`. It must say ALL PASS.
2. Import `n8n/build/14-delivery-LIVE.n8n.json` as a new workflow. ⛔ Never edit that file or the nodes by hand. Edit the sources and rebuild.
3. Open each red node and check its login. They're the four that offer 11 uses, copied by ID. ⚠ Joel hasn't confirmed that 14 can share them, or 11's error email.
4. In Settings, check the error workflow is still set. Pasting a flow can drop it, and then a failed order emails nobody.
5. Turn it on in the n8n editor, not through the API.

The test workflow, `Ypcmg6TZrl7wKdsj`, is switched off and can stay. It holds the current build, with re-orders.

### 4. Stripe

Send `checkout.session.completed` to the n8n flow's address (path `twelve-words-delivery`). There's already a "Live Stripe Router" workflow in n8n that hands events to each funnel. Check how offer 11 is connected and do the same.

### 5. PostHog

The funnel name is `twelvewords` on both sides. Run the `posthog-track-funnel` skill, then create the two reports: the funnel, and revenue by `utm_campaign`.

### 6. Production

1. Development and Production have different histories. Apply this as one squashed commit on a branch from `origin/Production`. ⛔ Don't merge development in.
2. Set `readyForMoney: true` there, and update the test that expects `false`.
3. Merging to Production deploys by itself.
4. Make one real purchase with your own card. Check both emails, the PDF link and the PostHog revenue. Then refund it and delete the test contact.

### 7. Sales emails

Three letters, sent in this order. Leave the days between them to Joel.

| # | File in `sales-emails/` | Subject | Link numbers |
|---|---|---|---|
| 1 | `14-E1-esl-v1` | `😱 {{ subscriber.first_name \| capitalize }}, someone talked behind your back` | `c=1` to `c=5` |
| 2 | `promo/14-E3-same-card-three-times` | `💔 {{ subscriber.first_name \| capitalize }}, the betrayal card came up 3 times` | `c=21` to `c=25` |
| 3 | `promo/14-E5-face-down` | `⚠️ {{ subscriber.first_name \| capitalize }}, the gossip card came up for you` | `c=41` to `c=45` |

In the merge tag, type a plain `|`. The backslash above is only for this table. The other letters in `promo/` aren't being sent.

- Paste each letter's `.html` and its `.txt`. To change one, edit the `.md` and run `python3 scripts/build-14-email.py`.
- The preheader is already in the HTML.
- Upload the three pictures first, from `v1-one-time-BEs`: `node scripts/host-be-asset.cjs file docs/14/sales-emails/img/<name> evelyn/backend-14/<name>`, for `hero-twelve-words.jpg`, `hero-betrayal-card.jpg` and `hero-face-down.jpg`. Check each address opens before sending.
- Every link already carries its number and UTM tags (`be14_e1`, `be14_e3`, `be14_e5`). ⚠ Send a test and check AWeber fills in the first name inside the links.
- ⛔ Joel confirms the lists and the date. Never send it to 6972552, the customer list. Check that people who already bought are left out.

### 8. Packing

Tell whoever packs orders the two names they'll see:
- New Words Ritual + Clear Crackle Quartz Bracelet
- Citrine Bracelet, Set by Evelyn

Joel says both are in stock. Nothing extra goes in the parcel.

## Tested, and not tested

| Tested | How |
|---|---|
| Pages, upsells, thank-you page | 260 of 260 checks in a browser with fake payments. One upsell line was reworded afterwards, and its unit tests pass |
| Reading picker, PDFs, every stop | 24 of 24 made-up orders pass on the Mac, and 17 of 17 PDFs are clean |
| n8n and PDFShift | 24 of 24 made-up orders on the real n8n, re-orders included (2026-12-26, runs 60359 to 60382). All 11 PDFs it made are clean |
| App code for re-orders | Unit tests, and the lookup was run once against the live tables, read-only |

**Not tested:** a real Stripe payment, AWeber, the PDF upload and link, and the real 23.5-hour wait.

**Failing before this work, and not caused by it:** four tests in `beFulfilment.test.ts` (offer 08), three receipt tests for offers 11 and 12, and two files, `funnel.judgement.test.ts` and `funnel.twinflame.test.ts`. The type check shows 45 errors with and without this branch.

## Open questions for Joel

1. The bump, The Answer, is one fixed page. Someone who buys it twice gets the same page twice. Is that all right? A second page is drafted for Joel to read: `booking-page/14-C5-the-second-answer.md`. It isn't in the build.
2. The opening of a **third** reading (`product/14-P8-again.md`, part 3) is new. Joel approved the second one only.
3. Can 14 share offer 11's n8n logins and error email?
4. Are the two bracelet emails right?

## Rules that must survive any edit

- Never say or hint who said the twelve words.
- Never show or mention a number, a sum or numerology.
- The readings are sold all year, so nothing in Evelyn's "tonight" can belong to a season.
- A later reading never suggests the earlier words came back, or that the first reading didn't work.

## Where things are

| What | Where (in `improve-v1/v1-one-time-BEs/docs/14/`) |
|---|---|
| The twelve readings | `product/14-P8-reading-NN.md`. P4 to P7 are older drafts |
| Passages, and the repeat openings | `product/14-P4-passages.md`, `product/14-P8-again.md` |
| The delivery flow | `n8n/HANDOVER.md` |
| Booking, bump and thank-you text | `booking-page/` |
| Upsells | `upsells/` |
| General launch checklist | the `be-offer-launch` skill |
