# French on Production — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the French (`fr-FR`) `/fb` funnel onto Production's current code, locale-gated so the live English funnel is provably byte-identical, shipped dark behind `fr-FR.live=false`.

**Architecture:** Production and `development` diverged 3.5 months ago; French cannot be merged across. We re-apply French onto Production's files by hand — the additive l10n engine (English+French only) plus per-file gated edits of the form `if (requestLocale() !== "en") { French } else { today's exact code }`. The reference for the exact French content of each surface is the `origin/development` branch (the "dev diff"); the builder extracts **only** the French-gated hunks per file, filtering out all other dev-only work. English non-regression is proven by a client HTML snapshot, a server golden-proof, an experiment-allocation test, the ported l10n helper tests, and English + French Playwright walks.

**Tech Stack:** Node/Express, React (Vite), Stripe (`price_data` inline + PaymentIntents), Drizzle, AWeber REST, vitest, Playwright. The l10n engine: `shared/i18n.ts`, `shared/locales.ts`, `shared/lang/*`, `shared/l10n/fr-FR/*`, `client/src/l10n/*`, `client/src/lib/{i18n,locale,langPack,countryName,rich}`, `server/lib/{locale,aweberLocale,checkoutProductCopy}`.

**Spec:** `docs/superpowers/specs/2026-12-04-french-on-production-design.md` (read it; this plan argues from it).

## Global Constraints

- **English byte-identical.** Every change is gated on a non-English locale; `requestLocale()==="en"` / `currentLocale()==="en"` must run today's exact code. No English Stripe arg, pixel, AWeber list, prompt, page, chat turn, or experiment allocation may change.
- **French only; no Spanish on Production.** `LocaleCode = "en" | "fr-FR"` only. No es assets, no es in `LOCALES`/`serverBundles`/`bundle`, no es branch in any helper (fork locale-generic dev helpers to French-only).
- **No Payments.AI / backend-offer / SMS / lanes / home-funnel / other dev-only work.** French is Stripe-only; bring none of it.
- **tsc stays at Production's baseline: 45 errors, 0 new.**
- **Ships dark:** `fr-FR.live` stays `false` for the entire build. The flip is a separate one-line PR (not in this plan).
- **Reference, never copy wholesale:** apply only French-gated hunks from `origin/development` per file; filter out all non-French changes.
- Exact French copy/values (currency cents unchanged — €35=`3500`, etc.; Stripe `locale:"fr"`; `metadata.locale:"fr-FR"`; French list ids `AWEBER_*_FRNCH`) come verbatim from the dev diff and the spec.

## Review Focus

- **An English `/fb` order after the checkout edits** (Task 7): must produce today's exact Stripe args (`currency:"usd"`, no `locale`, English product name, no `metadata.locale`, base shipping list). → Task 7 server golden-proof + Task 1 harness.
- **An English visitor's A/B allocation after the selector becomes locale-aware** (Task 11): enrollment + exposure for `v1_fb_chat_flow_2026` must be unchanged. → Task 11 allocation test.
- **A non-`/fb` funnel (palm/tarot/gdn/soulmate/backend) with no locale** anywhere in the funnel: every gate must fall to the English path. → Task 1 server golden-proof covers a tarot order too.
- **A French off-session upsell charge with a stale/missing cookie** (Task 9): currency must come from the original order, not the live request. → Task 9 test (charge with no request locale still uses order currency).
- **es-US requested on Production** (query param `?lang=es` or a stale cookie): must resolve to English, never load a missing es bundle. → Task 2 test (`resolveLocale("es")` → `"en"`; no es bundle exists).

---

### Task 1: English server golden-proof harness (write FIRST, against unmodified Production)

The safety net. Captures today's English server output so any later English regression fails a test. Written before any French edit so it pins the true baseline.

**Files:**
- Test: `tests/l10n/english-server-golden.test.ts` (create)

**Interfaces:**
- Consumes: the real request→checkout path. Use the project's existing server-test harness if one exists (supertest against the Express app) with a **stubbed** `stripe.checkout.sessions.create` / `paymentIntents.create`; otherwise assert at the helper boundary the handler calls. Discover the harness by reading an existing `server/**/*.test.ts` that exercises a route.
- Produces: `english-server-golden.test.ts` — the English baseline gate every later task re-runs.

- [ ] **Step 1: Write the proof test** — for an **English `/fb`** main checkout (and one **tarot** order), assert the Stripe create args: `currency === "usd"`, no `locale` key, `product_data.name` is today's English name (e.g. `"Energy Clearing Ritual - FB"`), `unit_amount` the current cents, no `metadata.locale`, and `shipping_address_collection.allowed_countries` is today's exact list. Also assert `aweberLeadListId(...)` for an English `/fb` lead returns today's English list id, and `requestCurrency("en") === "usd"`.
- [ ] **Step 2: Run against unmodified Production — expect PASS** (this captures the real baseline). Run: `npx vitest run tests/l10n/english-server-golden.test.ts`. If the route cannot be invoked in isolation, narrow to the helper-boundary assertions and record (in the test file header) that the end-to-end English checkout args are additionally covered by the Task 12 English Playwright walk.
- [ ] **Step 3: Commit** `test(l10n): English server golden-proof (baseline, pre-French)`.

---

### Task 2: Rebuild the additive engine — English + French only

The branch's current additive commit carries es dormant; redo it so Production has no Spanish at all.

**Files:**
- Modify: `shared/locales.ts` (`LocaleCode = "en" | "fr-FR"`; `LOCALES` has only en + fr-FR), `shared/l10n/serverBundles.ts`, `client/src/l10n/bundle.ts` (drop every es import/reference)
- Remove: `shared/l10n/es-US/*`, `client/src/l10n/es-US/*`, `shared/lang/es.ts`, es-only tests (`tests/l10n/lang-es.test.ts`)
- Keep: all en+fr engine + `shared/lang/fr.ts` + `shared/l10n/fr-FR/*` + French legal pages

**Interfaces:**
- Produces: `LocaleCode` (`"en"|"fr-FR"`), `resolveLocale`, `localeDef`, `requestLocale`, `currentLocale` — the whole engine, es-free.

- [ ] **Step 1: Write the failing test** `tests/l10n/no-spanish-on-prod.test.ts`: `resolveLocale("es") === "en"`, `resolveLocale("es-US") === "en"`, and `Object.keys(LOCALES)` is exactly `["en","fr-FR"]`.
- [ ] **Step 2: Run — expect FAIL** (es still present). Run: `npx vitest run tests/l10n/no-spanish-on-prod.test.ts`
- [ ] **Step 3: Implement** — strip es from `locales.ts`/`serverBundles.ts`/`bundle.ts`, delete the es asset dirs + `shared/lang/es.ts` + es tests.
- [ ] **Step 4: Run — expect PASS**, then `npx tsc --noEmit` → **45** (baseline, 0 new), and `npx vitest run tests/l10n` green.
- [ ] **Step 5: Commit** `feat(l10n): engine English+French only on Production (no Spanish)`.

---

### Task 3: Locale capture (server middleware + client boot)

**Files:**
- Modify: `server/index.ts` (mount `localeMiddleware` after `requestIdMiddleware`), client boot (`client/src/main.tsx` or `App.tsx` — wherever the app settles locale; see dev diff) to capture `?lang`/cookie
- Test: `tests/l10n/locale-capture.test.ts` (create) + reuse engine `locale-off`/`locale-currency` tests

**Interfaces:**
- Consumes: `localeMiddleware`, `settleLocale`/`captureLocale`, `requestLocale`, `currentLocale` (engine).
- Produces: a request/visit resolves `fr-FR` from `?lang=fr` or the `seer_locale` cookie; English otherwise.

- [ ] **Step 1: Write failing tests** — server: a request with `seer_locale=fr-FR` → `requestLocale()==="fr-FR"`; no cookie → `"en"`. (Mirror the dev `locale.ts` middleware test.)
- [ ] **Step 2: Run — expect FAIL.**
- [ ] **Step 3: Implement** — apply the dev diff's `server/index.ts` localeMiddleware line + the client boot capture, **gated** (no cookie/param → `en`, unchanged).
- [ ] **Step 4: Run — expect PASS**; `tsc` 45; Task 1 golden green.
- [ ] **Step 5: Commit** `feat(l10n): capture request + visit locale (English default unchanged)`.

---

### Task 4: Landing page + legal pages

**Files:**
- Modify: `client/src/pages/LandingPage.tsx` (`pick('landing.variants', variants)`), `client/src/App.tsx` (wrap Privacy/Terms/Refund routes in `localizedPage(...)`)
- Test: reuse engine tests; add a render assertion if cheap

**Interfaces:**
- Consumes: `pick`, `localizedPage`, French legal page components (engine).
- Produces: `/fb?lang=fr` card + `/privacy|/terms|/refund?lang=fr` render French; English renders today's components.

- [ ] **Step 1:** Apply the dev diff's `LandingPage` + `App.tsx` gated edits (English path = today's `variants` / components).
- [ ] **Step 2: Verify** `tsc` 45; engine + Task 1 tests green; Task 12 Playwright later proves render.
- [ ] **Step 3: Commit** `feat(l10n): French /fb landing card + French legal pages`.

---

### Task 5: Chat static copy + flow gate

**Files:**
- Modify: `client/src/hooks/useConversation.ts` (`t()` on all static placeholders/strings; the `fbChatFlow` enrol gate), `client/src/content/fbChatFlowB.ts` (`t()` on scripted lines), `client/src/lib/fbChatFlow.ts` (French enrol on `/fb`)
- Test: port `tests/l10n/i18n.test.ts` + add a "no raw English placeholder" assertion

**Interfaces:**
- Consumes: `t`, `currentLocale`, French catalog (engine).
- Produces: French chat static copy; English literals unchanged.

- [ ] **Step 1: Write failing test** — the fr bundle resolves the chat placeholders (`"Votre prénom…"` etc.) and `fbChatFlow` returns `'a'` for a non-enrolled locale; English placeholders byte-identical.
- [ ] **Step 2: Run — expect FAIL.**
- [ ] **Step 3: Implement** — apply dev diff's `useConversation`/`fbChatFlowB`/`fbChatFlow` French hunks, gated.
- [ ] **Step 4: Run — expect PASS**; `tsc` 45; Task 1 green.
- [ ] **Step 5: Commit** `feat(l10n): French /fb chat copy + locale-gated flow enrolment`.

---

### Task 6: Chat AI French output

**Files:**
- Modify: `server/lib/claude.ts` (append `requestLangPack()?.outputBlock` when non-English), `server/lib/prompts.ts` (French safety/crisis/hotline + predictions bits)
- Test: `tests/l10n/claude-output-block.test.ts` (create)

**Interfaces:**
- Consumes: `requestLangPack`, `requestLocale`, `applyLocaleTypography` (engine); `withLocale`.
- Produces: a French session's Claude call carries the French output-block; English prompt byte-identical.

- [ ] **Step 1: Write failing test** — under `withLocale("fr-FR")` the built prompt ends with the French output-block; under `"en"` the prompt is unchanged (no block appended).
- [ ] **Step 2: Run — expect FAIL.**
- [ ] **Step 3: Implement** — apply dev diff's `claude.ts` + `prompts.ts` French hunks, gated (English prompt identical).
- [ ] **Step 4: Run — expect PASS**; `tsc` 45; Task 1 green.
- [ ] **Step 5: Commit** `feat(l10n): French reading/chat output for French sessions`.

---

### Task 7: Checkout — EUR, French page, product name, metadata, shipping, resume_url (HIGHEST RISK)

**Files:**
- Modify: `server/routes.ts` — main checkout (`price_data.currency`, Session `locale`, product name, `metadata.locale`), bump line, both upsell fallback checkouts + 1-click PIs (currency from original order), `aweberLeadListId` locale, `shippingCountries`, `buildResumeUrl` lang (already fixed on dev — port it), the V1 reporting call sites
- Test: `tests/l10n/checkout-currency.test.ts`, `tests/l10n/locale-metadata.test.ts` (port from dev) + extend Task 1 golden with the French assertions

**Interfaces:**
- Consumes: `requestCurrency`, `requestStripeLocale`, `localeMetadata`, `shippingCountries`, `customerProductName`, `localizedAweberList`, `localeProductSuffix` (engine).
- Produces: a French `/fb` order → `currency:"eur"`, `locale:"fr"`, French product name, `metadata.locale:"fr-FR"`, France in shipping, French lead list; **English order unchanged**. Off-session upsell currency = original order's currency (stale-cookie safe).

- [ ] **Step 1: Write failing tests** — (a) French main checkout: both line items `currency==="eur"`, session `locale==="fr"`, `metadata.locale==="fr-FR"`, `unit_amount` == English cents; (b) English: `currency==="usd"`, no `locale`, no `metadata.locale` (this is also Task 1's golden — keep green); (c) French upsell 1-click for a EUR original order uses `currency:"eur"` **even with no request cookie**; USD original → `usd`.
- [ ] **Step 2: Run — expect FAIL** on the French assertions, **PASS** on the English ones (Task 1 golden must stay green throughout).
- [ ] **Step 3: Implement** — apply the dev diff's French checkout hunks onto Production's `routes.ts`, **each gated**; use `session.currency` for off-session upsell currency, never the request locale.
- [ ] **Step 4: Run — expect all PASS**, **Task 1 English golden PASS**, `tsc` 45.
- [ ] **Step 5: Commit** `feat(l10n): French /fb checkout — EUR, French page, name, metadata, shipping, resume lang`.

---

### Task 8: AWeber French lists

**Files:**
- Modify: `server/lib/aweber.ts` (route free/paid/bump/upsell lists through `localizedAweberList(..., locale)`)
- Test: port `server/lib/aweberLocale.test.ts` (engine) + assert English list ids unchanged

**Interfaces:**
- Consumes: `localizedAweberList`, `aweberLangSuffix` (engine).
- Produces: French order → `AWEBER_*_FRNCH` lists; English → today's list ids.

- [ ] **Step 1: Write failing test** — French locale → the `_FRNCH` env-keyed list; English/unset → today's list id (byte-identical).
- [ ] **Step 2: Run — expect FAIL.**
- [ ] **Step 3: Implement** — apply dev diff's `aweber.ts` `localizedAweberList` calls, gated.
- [ ] **Step 4: Run — expect PASS**; Task 1 golden green; `tsc` 45.
- [ ] **Step 5: Commit** `feat(l10n): French orders route to the French AWeber lists`.

---

### Task 9: Upsell chat + CTAs + shipping country

**Files:**
- Modify: `client/src/hooks/useUpsellChat.ts`, `useUpsell2Chat.ts` (`t()` on bot/bubble lines; surface French upsell copy), `client/src/pages/UpsellPage.tsx`/`Upsell2Page.tsx` (`t()` + EUR price label), `client/src/components/upsell/{UpsellCTA,Upsell2CTA,Upsell2DownsellCTA,ShippingForm,EvelynChat}.tsx`
- Test: port `tests/l10n/upsell-locale.test.ts`, `shippingCountries.test.ts` (France in list for fr; English exactly the seven)

**Interfaces:**
- Consumes: `t`, `currentLocale`, `purchaseCurrency`, French upsell catalog, `countryOptions` (engine).
- Produces: French upsells render French incl. after-click bubbles + the CTA; France selectable in the in-chat shipping form; English unchanged (seven countries, `$`).

- [ ] **Step 1: Write failing tests** — fr bundle resolves the upsell Q2/Q3 + U2 copy and the CTA strings; `countryOptions()` for fr contains `FR` and English is exactly the seven; `formatUpsellPrice` → `47 €` for EUR, `$47` for English.
- [ ] **Step 2: Run — expect FAIL.**
- [ ] **Step 3: Implement** — apply dev diff's upsell French hunks, gated.
- [ ] **Step 4: Run — expect PASS**; `tsc` 45; Task 1 golden green.
- [ ] **Step 5: Commit** `feat(l10n): French upsell chat, CTAs, and France shipping option`.

---

### Task 10: Reporting currency (Meta + Trackdesk + client pixels)

**Files:**
- Modify: `server/lib/facebook.ts` (currency field, default `"USD"`), `server/routes.ts` V1 fire sites (already in Task 7 scope — keep together if cleaner), client `client/src/lib/{mainPurchaseEvents,retargetBuy}.ts` + the upsell pixel fires (`purchaseCurrency()`)
- Test: port `tests/l10n/reporting-currency.test.ts`

**Interfaces:**
- Consumes: `requestCurrency`/`purchaseCurrency` + the order currency; `sendFacebookEvent({currency})`, `reportTrackdeskConversion({currency})`.
- Produces: French purchase reports `EUR` to Meta + Trackdesk + client pixels; English reports `USD`.

- [ ] **Step 1: Write failing test** — French order → `currency:"EUR"` to Meta + Trackdesk; English → `"USD"`.
- [ ] **Step 2: Run — expect FAIL.**
- [ ] **Step 3: Implement** — apply dev diff's reporting hunks, gated.
- [ ] **Step 4: Run — expect PASS**; Task 1 golden green; `tsc` 45.
- [ ] **Step 5: Commit** `feat(l10n): report French orders in EUR (Meta, Trackdesk, pixels)`.

---

### Task 11: Experiment key — French-only fork + English allocation unchanged

**Files:**
- Modify: `server/lib/experiments.ts` (add `fbChatFlowKeyForLocale(locale)` — **French-only**: `fr-FR → v1_fb_chat_flow_fr_2026`, else `v1_fb_chat_flow_2026`; NO es branch), `server/routes.ts` `/api/fb/chat-flow` (resolve key by locale), `client/src/lib/fbChatFlow.ts` (enrol fr on `/fb`)
- Test: `tests/l10n/experiment-allocation.test.ts` (create)

**Interfaces:**
- Consumes: `fbChatFlowKeyForLocale`, `requestLocale`.
- Produces: French `/fb` uses the French experiment key; **English uses exactly today's key, bucketing, and exposure.**

- [ ] **Step 1: Write failing test** — `fbChatFlowKeyForLocale("en") === "v1_fb_chat_flow_2026"` (today's key), `fbChatFlowKeyForLocale("fr-FR") === "v1_fb_chat_flow_fr_2026"`, and there is **no** es branch. Plus: an English visitor's resolved key + the exposure logged are identical to the pre-change behavior (assert the English call path is unchanged).
- [ ] **Step 2: Run — expect FAIL.**
- [ ] **Step 3: Implement** — apply the dev diff's experiment hunks but **strip the es branch** (French-only fork, per spec).
- [ ] **Step 4: Run — expect PASS**; Task 1 golden green; `tsc` 45; full `vitest` set == Production baseline.
- [ ] **Step 5: Commit** `feat(l10n): French /fb experiment key (English allocation unchanged)`.

---

### Task 12: Playwright — English unchanged + French works

**Files:**
- Create: `tests/french-funnel-flow.spec.ts` + `tests/french-funnel.spec.ts` (port from dev), and an **English `/fb` walk** assertion
- Run: client `en-snapshot` against `origin/Production`

**Interfaces:**
- Consumes: the built funnel.
- Produces: proof French `/fb` renders French end-to-end (placeholder, upsell CTAs, checkout French name + `35,00 €`, France shipping) and the English `/fb` walk reaches checkout with today's behavior.

- [ ] **Step 1:** Port the French Playwright specs; add an English `/fb` walk that asserts the English chat/checkout is unchanged.
- [ ] **Step 2:** Run the client English snapshot with base `origin/Production`. Expected: **English pages/chat byte-identical** (0 diffs).
- [ ] **Step 3:** Run both Playwright specs against the dev-built branch (local `npm run dev` or the branch's preview). Expected: French green, English green.
- [ ] **Step 4: Commit** `test(l10n): French funnel Playwright + English-unchanged walk + snapshot gate`.

---

### Task 13: Final verification gate (dark; fr-FR.live stays false)

Not a code task — the go/no-go before the PR. Confirm `fr-FR.live === false`, then run the whole gate and record results in the PR description:
- `npx tsc --noEmit` → **45** (0 new vs Production).
- `npx vitest run` → pass/fail set **equals untouched Production's** (no new failures).
- Task 1 English server golden → **PASS**; Task 11 allocation test → **PASS**.
- Client `en-snapshot` vs `origin/Production` → **byte-identical**.
- Playwright English `/fb` walk → unchanged; French `/fb` walk → works.
- `grep` confirms no `es-US` / Payments.AI / backend-offer code was pulled in.

Then open **PR A → `Production`** (dark), reviewers Mike + Joel, focus on the `routes.ts` checkout diff + the server golden-proof. The flip (`fr-FR.live=true`) is a separate one-line PR B after a prod smoke test.
