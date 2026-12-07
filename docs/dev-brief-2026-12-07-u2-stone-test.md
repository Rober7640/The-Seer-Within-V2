# Dev brief: /fb Upsell 2 stone test, 7 Dec 2026

One new test on /fb Upsell 2. It sells three different bracelets, so this is more than a copy change: the charge, the shipper and the emails must all know which bracelet she bought. All file:line refs are on `origin/Production` (4a3b0445), which is what's live.

| | |
|---|---|
| Key (placeholder) | `v1_fb_u2_stone_2026` |
| Arms | A 50% today's eight-stone Manifestation Bracelet, untouched · B 25% Clear Crackle Quartz ("Clear Sight Bracelet") · C 25% Rose Quartz ("Rose Quartz Bracelet") |
| Who's in | Same as the magnet test: English /fb, no belief lane, known topic, Path A and Path B |
| Price | $47, and $30 downsell, in every arm |
| Box | B and C ship the bracelet only. No manifestation guide. |
| Size | ~16 /fb sales a day, so ~4 Upsell 2 chats a day per stone arm. 300 per stone arm takes ~75 days. |
| Before it starts | Joel ends `v1_fb_u2_copy_2026` himself in /admin/experiments (pause, or conclude with **A**) |

---

## 1. What we're testing and why

- Today's bracelet has eight stones that each "draw" something. We want to know if one plain, well-known stone with one job sells better.
- Crackle quartz sells clear sight (stop second-guessing). Rose quartz sells self-love (fill the space the clearing leaves).
- Scripts: `docs/superpowers/specs/2026-12-07-v1-fb-u2-stone-2026-crackle-C2-clear-sight.md` and `docs/superpowers/specs/2026-12-07-v1-fb-u2-stone-2026-rose-R2-fill-the-space.md`. Each has a NOTES FOR BUILD section; follow it.
- Mockups of both chats: https://claude.ai/artifact/ACTCM1QQ6K2FWWKhJFQCTB. Research: `improve-v1/fb-u2-stone-test-pitches-2026-12-07.md`.
- Photos: `client/public/products/crackle-quartz-1.jpg` and `client/public/products/rose-quartz-1.jpg`. Both are untracked today. `rose-quartz-1.jpg` is byte-identical to `rose-1.jpg`, which is already live on the /products storefront.

## 2. The rule that drives the build

**The bracelet she saw is the bracelet she's charged for and shipped.**

- The arm is decided on the server, but the page falls back to today's script if the answer takes over 2s (`client/src/lib/fbU2Copy.ts:33`, `:60-62`). So the server's arm and the script she saw can differ. The charge must use what the page actually showed.
- So the page sends `bracelet: "crackle" | "rose"` with the charge. No `bracelet` means `manifestation`, so arm A and every other funnel send exactly what they send today. The server accepts a stone only for an order that passes `fbU2CopyIneligible()` (`server/lib/fbU2Copy.ts:55-62`), otherwise it charges `manifestation` and logs a warning. The price never depends on it.
- **Keep `metadata.product = "manifestation_bracelet"` on every arm** and add a new `bracelet` key. The spec suggests new product ids (`clear_sight_bracelet`). Don't: all of these match the product string exactly and would silently skip a renamed product:
  - n8n "Live Stripe Router" (routes by `metadata.product`; nothing in the repo shows what it does with this one)
  - `/api/upsell2/confirm-fallback` refuses any other product (`server/routes.ts:4546`)
  - Trackdesk mapping in the webhook (`server/routes/webhooks.ts:826-834`), PostHog (`server/lib/purchaseAnalytics.ts:44`), Meta CAPI (`server/lib/facebook.ts:240`, `:280-281`, `:318`), Google Ads (`server/lib/googleAds.ts:42`)
  - Payments.AI card completion check (`server/lib/paiLive.ts:1409`)
- No new Stripe price ids are needed. Upsell 2 is charged with inline amounts everywhere (`server/routes.ts:3834`, `:4296-4305`; `server/lib/paiLive.ts:958-960`).

## 3. What to build

### A. Experiment and assignment
1. **Server module `server/lib/fbU2Stone.ts`**, a copy of `server/lib/fbU2Copy.ts` that reuses `fbU2CopyIneligible` and `fbU2Path`. Answer `{ bracelet: 'manifestation' | 'crackle' | 'rose', candle }`. Compute `candle` (via `sawCandle`) for the rose arm only. Every failure answers `manifestation`. Log the exposure only when enrolled, on `hashEmail(email)`, surface `upsell2_chat_start`, context `{ conversationId, funnel, path, topic, candle, bracelet }`.
   Check: unit tests mirroring `server/lib/fbU2Copy.test.ts`, plus a malformed payload (`{"bracelet":"ruby"}`) answers manifestation.
2. **Key and resolver** in `server/lib/experiments.ts` next to `V1_FB_U2_COPY_EXPERIMENT_KEY` (`:2246-2286`): `V1_FB_U2_STONE_EXPERIMENT_KEY` and `resolveFbU2Stone(email)`, `assign(key, email, { funnel: 'v1-fb' })`. A stone is applied only when the arm is applied and its payload is exactly `{"bracelet":"crackle"}` or `{"bracelet":"rose"}`. `pickVariant` (`:91-102`) already handles 50/25/25.
3. **Route `GET /api/fb/u2-stone`** in `server/routes.ts`, built like `/api/fb/u2-copy` (`:1917-1941`): `no-store`, deps object, any throw answers manifestation.
4. **Client `client/src/lib/fbU2Stone.ts`**, a copy of `client/src/lib/fbU2Copy.ts`: same English-only `/fb` route check (`:36-40`), same 2s race, preview `?u2stone=original|crackle|rose` (rose takes `&chatflow=b` for the candle) that never calls the server.
5. **Page** `client/src/pages/Upsell2Page.tsx:203-216`: ask `/api/fb/u2-stone` instead of `/api/fb/u2-copy`. Never ask both. Keep the magnet code and its `?u2copy=` preview for now. A buyer back from a declined fallback (`declined=true`) or a retarget buyer is still never asked.
   Check: on /fb/welcome2 the network shows one call to `/api/fb/u2-stone` before the first bubble and none to `/api/fb/u2-copy`.
6. **Dashboard gate**: add the key to `UPSELL2_FUNNEL_KEYS` (`server/routes/admin/experiments.ts:177`), or the create is refused.
7. **Draft SQL** `improve-v1/create-fb-u2-stone-experiment-2026-12-07.sql`, copied from `improve-v1/create-fb-u2-copy-experiment-2026-11-27.sql`: status `draft`, subject `email`, variants `[{"key":"A","weight":50,"payload":{}},{"key":"B","weight":25,"payload":{"bracelet":"crackle"}},{"key":"C","weight":25,"payload":{"bracelet":"rose"}}]` (A first), scope `{"funnel":["v1-fb"]}`, conversion `{"type":"upsell2_funnel","targetN":300}`. targetN is read against the smallest arm, so 300 means 300 per stone arm.

### B. Copy objects and AI prompts
8. **`client/src/lib/upsellCopy/fbU2Crackle.ts` and `fbU2Rose.ts`**, built like `fbU2Magnet.ts`: `fbU2MagnetCopy()` (`:356`), typed-answer detectors (`:322-347`), the candle and altar lines (`:186-188`), the $47 success extra (`:287`), `acceptLabel` (`:390`), `aiPrompts` (`:393`). Every line, OTHER TOPICS swap, button, fallback and typed-answer pattern comes from the spec. Rose's candle line replaces RITUAL_INSTRUCTION bubble 1 (spec NOTES, line 310). Crackle has no candle line.
   Check: tests parse each spec and match it line for line for all four topics (rose: candle on and off), like `fbU2Magnet.test.ts`.
9. **`Upsell2Copy` type** (`client/src/lib/upsellCopy/types.ts:149-183`): widen `aiPrompts` to `"magnet" | "crackle" | "rose"`. Add optional `bracelet`, `braceletImage`, `ctaHeadline`, `ctaPriceNote`, `downsellPriceNote`, `shippingLabel`. Unset means today's text for every other caller.
   Check: arm A still resolves `V1_UPSELL2` byte for byte (the existing `upsell2Fields.test.ts` fingerprint stays green).
10. **Prompts** in `server/lib/prompts.ts`, next to the magnet pair (`:2462-2642`): `buildManifestReveal{Crackle,Rose}Prompt` and `buildManifestPersonalize{Crackle,Rose}Prompt`, written from each spec's two `[AI: ...]` lines, with no "Say something like" sample lines.
11. **Reply checks**, like `magnetReplyProblem` (`:2612-2642`), one ban list per arm and beat, stems included:
    - Both arms: em or en dash, "you know", "you've felt", "you've noticed" (the magnet check lacks "you've noticed").
    - Crackle REVEAL: energy, field, frequency, signal, broadcast, vibration, universe, door, magnet, manifest. PERSONALIZE: the same plus amplify and `crack\w*`.
    - Rose REVEAL: the magnet list plus space, stone, crystal, bracelet. PERSONALIZE: the magnet list plus draw, pull, attract. Both rose beats also drop "come back", "return", "move back".
    Check: a reply carrying any of these is dropped, and `/api/upsell2/reading` answers `{messages: []}`.
12. **Generators and route**: `server/lib/claude.ts:203-224` gets `generateManifest{Reveal,Personalize}{Crackle,Rose}`. The reading route (`server/routes.ts:3764-3811`) branches on `copy: "crackle" | "rose"`. The schema (`:351-363`) is already loose.
    Check: today's and the magnet prompts are byte-identical. A stone arm with an empty reply plays the spec's fallback line, never today's generic "energy" lines.

### C. Products and charging
13. **One shared name table** `shared/u2Bracelets.ts`, used by server and client: for each bracelet, the Stripe name for $47 and $30, the hosted-checkout line, the shipping label, the /success lines and the photo. `manifestation` holds today's exact strings, including the "(Attuned)" name the hosted path uses (`server/routes.ts:4254-4257`).
14. **DB column** `conversations.upsell2_bracelet text` (nullable; NULL means manifestation). Add it to `shared/schema.ts:141-147`. Write `improve-v1/add-conversations-upsell2-bracelet-column-2026-12-07.sql` like `improve-v1/add-conversations-lane-column-2026-11-18.sql`. `markUpsell2Purchased` (`server/lib/db.ts:575-595`) takes the bracelet.
    Check: **Joel applies the SQL to production before the deploy.** Drizzle names every column, so without it every `conversations` read fails. Never `db:push`.
15. **Stripe 1-click** (`/api/upsell2/charge`, `server/routes.ts:3814-4220`): add optional `bracelet` to `upsell2ChargeSchema` (`:333-340`). Use the table for `description` (`:3933-3938`, the Stripe dashboard column). Add `bracelet` to the PaymentIntent metadata (`:3958-3976`) and to both later metadata updates (`:4075-4125`). Pass it to `markUpsell2Purchased` (`:3999-4004`).
16. **Hosted fallback** (`/api/upsell2/fallback-checkout`, `:4222-4354`): add `bracelet` to the schema (`:342-349`), the line-item name and description (`:4296-4305`; today "Eight-stone manifestation bracelet attuned to your energy"), the PaymentIntent metadata (`:4311-4323`) and the session metadata (`:4331-4345`). The Payments.AI redirect (`:4241-4245`) adds `bracelet` to the `/pai/pay` URL.
17. **Confirm fallback** (`:4502-4678`): read `session.metadata.bracelet` and pass it to `markUpsell2Purchased` (`:4567`). Keep the product check at `:4546` as it is.
18. **Shipping save** (`/api/upsell2/shipping`, `:4356-4499`): the Stripe metadata update at `:4457-4486` keeps `bracelet`.
19. **Payments.AI**: thread `bracelet` through `chargeUpsell2Pai` (`server/lib/paiLive.ts:1268-1278`), `UpsellSpec` (`:908-914`), `upsellMetadata` (`:1148-1173`), `fulfilUpsell` (`:1020-1140`: DB at `:1026`, PostHog, AWeber tags at `:1129-1133`), and the card page: `UPSELL_NAMES`, `/upsell/info`, `/upsell/pay` (`server/routes/paiLive.ts:76-79`, `:203-227`, `:230+`) and `client/src/pages/PaiPayPage.tsx:61-67`.
    Payments.AI silently drops metadata keys it hasn't enabled (`server/lib/paiLive.ts:916-921`), so `bracelet` must also ride the page through 3DS. `completeUpsellWithCard` (`:1378-1430`) can't rely on reading it back.
    Check: in a Stripe TEST order for each arm, at $47 and at $30, 1-click and hosted fallback, the dashboard description names the right bracelet, and `metadata.bracelet` and `upsell2_bracelet` match it. Then one Payments.AI sandbox order per stone.

### D. Fulfilment
**Today the shipper cannot tell the bracelets apart.** Every Upsell 2 sale says "Manifestation Bracelet" everywhere:
- the Stripe description
- `metadata.product`
- the tags on AWeber list 6939683 (`bracelet-full` or `bracelet-downsell`)
- the DB (`upsell2_type` is just full or downsell)

Nothing in the repo builds a ship list for V1 upsells. `be_shipments` is backend offers only (`server/routes/webhooks.ts:1086-1092`).

20. After C, the bracelet shows in five places: the Stripe description, Stripe metadata, Payments.AI metadata (once enabled), the AWeber tag and custom field (item 22), and the DB column.
21. **Read-only ship list** `improve-v1/u2-ship-list.sql`: paid Upsell 2 orders since a date, with bracelet, $47 or $30, payment id, name, and the address (`shipping2_*`, else `shipping_*` for Path A; `shared/schema.ts:149-164`).
    Check: run on a dev DB with one order per arm, and every row shows the right bracelet and address.
    Note: a hosted-fallback buyer who closes the tab before /success never reaches the DB or AWeber. Confirm runs from `client/src/pages/SuccessPage.tsx:124`. For her, only Stripe knows, which is why Stripe must carry the bracelet too.

### E. Emails and messages
22. **AWeber** (`addUpsell2Subscriber`, `server/lib/aweber.ts:335-409`, list 6939683). Tags are set at `server/routes.ts:4132-4135` (1-click), `:4421-4429` (shipping form, adds `shipping-confirmed`), `:4645-4648` (fallback) and `server/lib/paiLive.ts:1129-1133`.
    - Keep every existing tag; AWeber campaigns match tags exactly.
    - Add one tag per stone. Proposed: `u2-bracelet-crackle` and `u2-bracelet-rose`.
    - Add custom field `bracelet`. It must exist on the list first.
    - What stone buyers receive from this list is item E1 in §4.
    Check: a test subscriber per arm carries the new tag and field.
23. **Messages a stone buyer would get wrong today, and the fix for each:**

| # | Where | Today says | Fix |
|---|---|---|---|
| a | In-chat SUCCESS, SUCCESS_HAS_SHIPPING, SUCCESS_NEEDS_SHIPPING, SHIPPING_CONFIRMED, SOFT_DECLINE | Arm A lines | Per arm, from the specs (item 8) |
| b | /success summary (`client/src/pages/SuccessPage.tsx:297-310`) | "Manifestation Bracelet. Your 8-stone bracelet ships within 48 hours" | Per bracelet from the table. `/api/order/details` (`server/routes.ts:2787-2811`) returns `upsell2Bracelet` |
| c | Hosted Stripe checkout page (`server/routes.ts:4296-4305`) | "Manifestation Bracelet (Attuned) - FB" and the eight-stone line | Item 16 |
| d | Payments.AI card page (`server/routes/paiLive.ts:76-79`) | "Manifestation Bracelet" | Item 19 |
| e | AWeber list 6939683 follow-ups, and campaigns on `seer-within-upsell2-fb`, `bracelet-full`, `bracelet-downsell`, `shipping-confirmed` | **Not in the repo.** If they deliver the manifestation guide or name eight stones, stone buyers get that today | Joel's decision E1 |
| f | n8n Live Stripe Router, `manifestation_bracelet` branch | **Not in the repo** (the n8n MCP lists no workflows) | Joel checks. Since `product` stays the same, stone orders take this branch; branch on `metadata.bracelet` if it sends anything named |
| g | Stripe receipts | Off account-wide (`server/lib/checkoutProductCopy.ts:5-6`) | None. If receipts are ever turned on, the 1-click description becomes customer-facing |
| h | Payments.AI receipts | Unknown | Joel checks the Payments.AI account setting |
| i | Shipping or tracking emails | No V1 code sends them. Only the /products storefront does (`server/lib/braceletOrders.ts`) | If the supplier emails tracking, check the product name it uses |
| j | Evelyn thank-you brief (`server/lib/evelynThankyouGift.ts:389-391`) | "Manifestation Bracelet: eight stones" | None: /fb-tarot retarget orders only, outside this test |

### F. Buy cards, shipping form, photo
24. **$47 card** `client/src/components/upsell/Upsell2CTA.tsx`: the header (`:18`, "Eight stones. One intention. Your desire, amplified.") and small print (`:42`, "...attuned bracelet + manifestation guide + free shipping") become props, defaulting to today's text. Use each spec's buy-card lines.
25. **$30 card** `Upsell2DownsellCTA.tsx:19` already takes `reassurance` and `priceNote`, but `Upsell2Page.tsx:458-464` passes neither. Wire both from the copy. Button, bubble and decline stay as today.
26. **Shipping form** label: `Upsell2Page.tsx:471` passes "manifestation bracelet", which renders "Where should I send your manifestation bracelet?" and "Ship My Manifestation bracelet" (`ShippingForm.tsx:124`, `:267`). Take `shippingLabel` from the copy.
27. **Photo** after INTRODUCE (`client/src/hooks/useUpsell2Chat.ts:316-321`): the page passes `/manifestation_bracelet.png` (`Upsell2Page.tsx:267`). Use the copy's `braceletImage`.
    Check: at phone size on all three previews, the right card text, label and photo show. Arm A's are unchanged.

### G. Analytics and dashboard
28. **PostHog**: keep `product: "manifestation_bracelet"` so existing insights hold. Add `bracelet` to:
    - server `purchase_completed`: `server/routes.ts:4021-4043`, `server/lib/paiLive.ts:1045-1061`, and the webhook's `buildPurchaseEvent` (`server/routes/webhooks.ts:853`), read from `metadata.bracelet`
    - client events: `client/src/hooks/useUpsell2Chat.ts:494`, `:609`, `:670`, `:695`, `:802`, `:860`
29. **Meta**: purchase values are already right (same prices). Optionally pass the bracelet name as `content_name` (`SuccessPage.tsx:192-196`, `server/lib/facebook.ts:240`). Keep the event ids. Trackdesk and Google Ads need no change.
30. **Tally** `tallyUpsell2` (`server/lib/experiments.ts:986-1008`) already lists every arm. But significance and SRM compare only the first two arms (`server/routes/admin/experiments.ts:676`, `:555-592`; `assembleRows` at `server/lib/experiments.ts:805-819`).
    - Add an A vs C result and show it in `Upsell2FunnelPanel`.
    - Add a per-arm count of buyers whose `upsell2_bracelet` differs from their arm. It should stay near 0; a timeout shows A and charges manifestation.
    Check: unit test with fixture rows for three arms.

### H. Previews
31. `/fb/welcome2?demo=true&u2stone=crackle`, `&u2stone=rose` (add `&chatflow=b` for the candle) and `&u2stone=original`. Demo mode is always Path A. Path B needs a real dev order with the same `u2stone=` param, which also lets QA charge a stone in Stripe TEST.

### I. Tests: add to `docs/test-ideas.md` (new section)
- [ ] Each stone copy matches its spec line for line, all four topics; rose with candle on and off; crackle never names a candle
- [ ] Typed answers land on the spec's branches; a typed no never takes yes; curly apostrophes
- [ ] Arm A resolves `V1_UPSELL2` byte for byte; magnet copy and prompts unchanged
- [ ] Server: /fb only, no lane, known topic, both paths; draft, paused, bad payload or a throw answers manifestation and logs nothing; exposure context carries `bracelet`
- [ ] Client: only English /fb/welcome2 asks; non-OK, bad body or >2s gives arm A; `?u2stone=` never calls the server
- [ ] Reply checks drop every banned word, stem and phrase per arm and beat; the page plays the spec fallback
- [ ] Charge: `bracelet` absent gives manifestation; a stone on an ineligible order gives manifestation plus a warning; the price is $47 or $30 whatever is sent
- [ ] Stripe TEST, each stone x {1-click, hosted} x {$47, $30}: description, `metadata.bracelet`, DB column and AWeber tag match
- [ ] Payments.AI sandbox: 1-click and card page (with 3DS) keep the bracelet
- [ ] /success and the shipping form name the right bracelet; arm A unchanged
- [ ] Dashboard: three arms, A vs B and A vs C results, mismatch count
- [ ] Ship-list SQL returns the right bracelet and address for Path A and Path B

## 4. Decisions Joel still owes
1. **Names.** "Clear Sight Bracelet" and "Rose Quartz Bracelet" (spec proposals). Proposed Stripe names: "Clear Sight Bracelet" / "Clear Sight Bracelet (Standard)", and "Rose Quartz Bracelet" / "Rose Quartz Bracelet (Standard)", each with " - FB" added. Hosted-checkout lines: "Clear crackle quartz bracelet" and "Rose quartz bracelet".
2. **Is the rose bracelet the storefront's?** The rose photo is the $99 "Rose Quartz Wish Bracelet" on /products (`shared/braceletProducts.ts:104-131`). That one has a gold wish capsule, and the box holds a certificate and wish papers. If it's the same item, she can find it at $99, and "nothing else in the box" isn't true.
3. **Who ships, and from what?** Stripe dashboard, AWeber export, an n8n sheet, or the item 21 SQL? Also: supplier and stock for ~75 days of each stone, and how often crackle beads crack in transit.
4. **Emails.** E1: what list 6939683 and the n8n `manifestation_bracelet` branch send today (row 23e/f). For each, Joel picks one:
   - make it neutral for all bracelets,
   - write a crackle and a rose version, or
   - keep stone buyers out of it (new tags only, item 22).
   Also confirm the new tag names.
5. **Payments.AI**: ask them to enable a `bracelet` metadata field. Until they do, the DB and AWeber are the record for Payments.AI orders.
6. **/success wording**, proposed: "Clear Sight Bracelet: your crackle quartz bracelet ships within 48 hours" and "Rose Quartz Bracelet: your rose quartz bracelet ships within 48 hours".
7. **Rose Q3 typed answers**: fixed in the rose spec on 2026-12-07 (maybe is checked before yes, and a typed no never takes yes). Build it as the spec now says.

## 5. Don't
- Don't change arm A: `V1_UPSELL2`, its prompts, its card text and its photo stay byte for byte.
- Never conclude `v1_fb_u2_copy_2026` with B. A concluded winner is rolled out to every buyer. Joel ends it.
- Don't run both tests' assignment on /fb/welcome2.
- English only. French and Spanish sit out. Don't touch `shared/l10n/*`.
- Photos: never use `crackle-quartz-3.jpg` (it shows another brand's box). Commit only the two named photos, never the whole `client/public/products/` folder.
- Don't rename `metadata.product` or any existing AWeber tag.
- Once running, don't edit the weights (keep-arm is off) and never reuse the key.
- Never `db:push`. Apply the column SQL by hand.

## 6. Known, not part of this test
- Stripe's Upsell 2 1-click has no idempotency key and no already-bought check (`server/routes.ts:3947`). Payments.AI has both (`server/lib/paiLive.ts:1178-1187`).
- Conversation rows are reused per email, and the Upsell 2 flags are never reset (`server/lib/db.ts:263-305`). A returning Payments.AI buyer who bought any bracelet before is told "already purchased" and isn't charged (`server/lib/paiLive.ts:1184-1187`). The chat still says her new bracelet is on its way, and nothing new reaches the shipper.
