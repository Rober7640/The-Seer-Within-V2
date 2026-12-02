# French Chat-Flow B + 20/80 Experiment + Checkout-Form Fixes — Implementation Plan

> **For agentic workers:** executed inline (superpowers:executing-plans) with TDD per task.

**Goal:** Put /fb chat flow B on the FRENCH funnel behind its OWN experiment at A=20% / B=80%, without touching the live English `v1_fb_chat_flow_2026`; plus fix the two French checkout-form gaps.

**Architecture:** Flow B's AI steps already output French (claude.ts appends the language-pack output block on any French session). So the only French-specific work is: (1) make flow B's STATIC client copy locale-aware, (2) reverse the client gate so French — and ONLY French — enrolls, routed to a NEW French experiment key, (3) resolve that key server-side by locale, (4) create the French experiment row (DB/admin, 20/80), (5) checkout-form fixes. English, Spanish, home, tarot, and every other funnel/flow stay byte-identical.

**Spec:** Joel 2026-12-02 ("implement v1_fb_chat_flow_2026 variant B onto France… set the test at 20/80, Rubie starts $100/day"); Mike scope: French only, separate experiment, don't touch anything already working/non-working on other funnels/flows.

## Global Constraints
- **French only.** No change to English /fb or /fb-tarot (Lewis owns those), Spanish (Lewis owns), home, or any other funnel/flow. Spanish stays gated to flow A.
- **English byte-identical** — every non-fr-FR path unchanged; prove with the existing English snapshot/suite.
- Separate French experiment key; the English `v1_fb_chat_flow_2026` weights/rows are never read or written by French code.
- Scope = French **/fb** (Rubie's cold campaigns land on /fb). French /fb-tarot is explicitly DEFERRED (not needed for launch; revisit on Joel's word).
- French candle/numerology COPY is a CONTENT dependency (funnel-localize + Joel approval, like the 2026-11-21 English approval). Code ships the wiring with French falling back to English copy until the French strings land (dormant pattern, same as AWeber).
- TDD every task; commit per task; branch `feat/french-eur-finish`.

## Review Focus
- A Spanish (es-US) visitor must STILL get flow A and never enroll in the French experiment (gate must be fr-FR-specific, not "non-English"). — test in Task 2.
- An English /fb visitor's assignment path and exposure key must be unchanged (still `v1_fb_chat_flow_2026`). — test in Task 3.
- With the French experiment row absent/draft, French visitors get flow A and nothing is logged (deploy-dark). — test in Task 3.
- FramePay wallet currency must be EUR for a French order but USD for every other order. — test in Task 4.
- Flow B's static French copy falls back to English per-line when a French twin is missing (no blank bubbles). — test in Task 1.

---

## Task 1: Locale-aware flow-B static copy
**Files:** `client/src/content/fbChatFlowB.ts` (+ French twins via the existing client l10n catalog `client/src/l10n/fr-FR/` / `shared/l10n/fr-FR/data.ts`); test alongside.
**Interfaces:** Produces `fbBNameLines`/`fbBTopicLines` that return French strings when `currentLocale()==='fr-FR'` and a French twin exists, English otherwise.
- [ ] Write failing test: `fbBNameLines`/`fbBTopicLines` under a fr-FR locale return the French twin; with no twin, fall back to the English line (no blank).
- [ ] Watch it fail.
- [ ] Route the static lines through the client l10n mechanism (the same one flow A's scripted copy uses — data-twin/catalog), keyed on the English source. English path returns byte-identical strings.
- [ ] Watch pass; run client suite.
- [ ] Commit.

## Task 2: French-only gate reversal (client)
**Files:** `client/src/lib/fbChatFlow.ts`; `client/src/lib/fbChatFlow.test.ts`.
**Interfaces:** Consumes `currentLocale()`. Produces: fr-FR calls the server (French experiment); es-US + any other non-en still short-circuit to 'a'; en unchanged.
- [ ] Failing test: fr-FR now CALLS the server (not short-circuit); es-US still returns 'a' without a call; en still calls the English path. (Replaces the current `!== 'en' → 'a'` test.)
- [ ] Watch fail.
- [ ] Change the gate: `if (currentLocale()==='es-US' || (non-en && not fr-FR)) return 'a'`; fr-FR falls through to a fetch against the French endpoint/param; en unchanged.
- [ ] Watch pass; run.
- [ ] Commit.

## Task 3: French experiment resolution (server)
**Files:** `server/lib/experiments.ts` (add `V1_FB_CHAT_FLOW_FR_EXPERIMENT_KEY` + a locale-aware resolve); `server/routes.ts` `/api/fb/chat-flow` (pick key by request locale); tests (`tsx --test`).
**Interfaces:** Consumes request locale. Produces: French session → resolves/logs the FRENCH key with funnel context `v1-fb`; English session → unchanged `v1_fb_chat_flow_2026`.
- [ ] Failing test: endpoint/ resolver uses the French key when locale=fr-FR and the English key otherwise; French candle/exposure never written to the English key.
- [ ] Watch fail.
- [ ] Add the French key constant + a `resolveFbChatFlow` call that takes the key; in the route, choose key = fr-FR ? FR_KEY : EN_KEY. Leave `fbChatFlowShowedCandle`/u1/u2 on the English key (French is out of those tests already).
- [ ] Watch pass; run server suite.
- [ ] Commit.

## Task 4: Checkout-form fixes
**Files:** `client/src/components/PaiCardForm.tsx` (EUR wallet amount; raise/record the FramePay card-field language question).
**Interfaces:** `transactionData.currency` = the order's currency (EUR for fr-FR, USD otherwise).
- [ ] Failing test: wallet `transactionData.currency` is 'EUR' for a fr-FR order, 'USD' otherwise.
- [ ] Watch fail.
- [ ] Source the currency from locale/order instead of the hardcoded 'USD'. Add a code comment + plan note on the FramePay card-field `language` param (open question to PAI/Lewis — don't guess an API we can't verify).
- [ ] Watch pass; run.
- [ ] Commit.

## Task 5: French experiment row + go-live notes (ops, documented not coded)
- [ ] Document the exact `/admin/experiments` row (or SQL) to create the French experiment: key, variants A `{}` / B `{flow:'b'}`, weights 20/80, scope.funnel `['v1-fb']`, status draft→running. Deploy-dark until Joel starts it.
- [ ] Note the French candle/numerology copy is pending funnel-localize + Joel approval; until then French B uses English copy — decide whether to start the experiment before the copy lands.
