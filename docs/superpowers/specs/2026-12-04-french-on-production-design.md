# French on Production — design

**Date:** 2026-12-04
**Decision owner:** Mike (media buyer) · **Reviewers before go-live:** Mike + Joel
**Branch:** `prod/french-eur` (off `origin/Production`)

## Intent & why

Ship the French (`fr-FR`) `/fb` funnel on the real `theseerwithin.com` (Production) domain. French is already built, tested and live on `development`, but Production and development diverged ~3.5 months ago (merge-base 2026-08-21) into two parallel codebases, so French cannot be merged across — the shared files were rewritten independently on both sides. We therefore **re-add French directly onto Production's current files** (the artifact's "Option 2"), rather than merge or reconcile the branches.

The overriding requirement: **no existing, working flow may change.** The live English `/fb` funnel is the main revenue path and the primary fear. Everything here is designed so English is provably untouched.

## Goals

- A French visitor (`?lang=fr`, or the `seer_locale` cookie) gets the full French `/fb` experience on Production: French landing card, French chat (replies + static copy), EUR checkout rendered in French, French upsells, French reading delivery, French AWeber lists, French recovery link, EUR reporting.
- French ships **dark** (`fr-FR.live = false`) and is turned on by a single final flag flip, after a Production smoke test.
- The build lands on Production as a reviewable PR; it is not merged on the author's say-so.

## Non-goals

- **Spanish (es-US).** Fully excluded from Production — not dormant, *absent*. On Production the engine is English + French only: `LocaleCode = "en" | "fr-FR"`, no es assets, no es entry in `LOCALES`/`serverBundles`, no es branch in any helper (Mike's call 2026-12-04, "strip to French-only"). This is a deliberate Production-only fork of the engine; Lewis re-adds Spanish to Production later as his own effort. (The additive-engine commit on the branch currently still carries es dormant — it must be rebuilt English+French only; see "What's left to the builder".)
- **Payments.AI / backend offers / SMS / lanes / home funnel / other dev-only work.** None of the 3.5 months of other development changes are brought over. French is Stripe-only and Production is Stripe-only, so French needs none of the PAI code.
- Refactoring or "improving" any Production code beyond what French requires.

## Anti-goals (what makes this a failure even if French works)

- Any English (or palm/tarot/gdn/soulmate/backend) order, page, chat turn, price, pixel, or AWeber write that differs — in any byte — from today.
- Shipping Spanish or PAI code to Production as a side effect.
- A change that can only be verified by "it looked fine" — English non-regression must be **proven**.

## Constraints

- Production is live; the build happens on `prod/french-eur` off `origin/Production` and is verified before any merge.
- `tsc` must stay at Production's baseline (45 pre-existing errors; 0 new).
- The l10n engine is additive and already committed on `prod/french-eur` (`8fda7791`, 87 files, 0 new type errors) — the foundation is proven.
- The Production backend plumbing is already staged **dark** and must stay so until the flip: the Live Stripe Router French line, the `v1_fb_chat_flow_fr_2026` experiment (draft), and the prod French reading flow (`gJ5ZPAQzJxk3OYyw`, PDF → `analysis_pdf/French/`, French lists).

## Approaches considered

1. **Merge development → Production.** Rejected: 92 file conflicts, drags the entire PAI gateway + all dev-only work onto the live site. Unsafe.
2. **Reconcile the two branches (artifact Option 3).** Rejected for now: the correct long-term fix, but a major project and Joel's strategic call, not a French go-live.
3. **Additive engine + locale-gated hand-port + byte-identical English proof (CHOSEN).** Keep Production's code as the base; add the l10n engine (additive, proven) and hand-apply only the French `/fb` wiring, every change gated so English takes today's exact path; prove English is unchanged. Smallest blast radius, English safety is structural + proven. This is the artifact's Option 2 executed with the strongest safety gate.

## The safety mechanism (the core of this design)

**1. Locale gating — English is structurally unchanged.** Every French behavior sits behind a locale check. The shape, everywhere:

```
if (requestLocale() !== "en") { /* French */ } else { /* TODAY'S EXACT CODE */ }
```

On `/fb`, an English visitor sends no `?lang` and has no `seer_locale` cookie → the server's locale middleware resolves `en` → every gated branch runs the English path unchanged. French only activates on `?lang=fr` / the French cookie. The same gate protects palm, tarot, gdn, soulmate and backend offers — none send `fr-FR`, so all run today's code.

**2. Byte-identical English proof — not assumed, verified (client AND server).** Before/after the French edits, capture Production's English output and assert it is identical:
- **Client:** the English funnel-output snapshot tool (`scripts/l10n/en-snapshot.*`, in the engine) run against Production's base (pass `origin/Production`, not its default `origin/development`) → English chat/page HTML **byte-for-byte identical** before vs after. Any diff fails the work.
- **Server (NEW — review gap #1):** the client snapshot stubs every `/api` call, so it is blind to the highest-risk output. Add a **golden-file proof for the English server surfaces**: for a representative English order, assert the Stripe checkout args (currency `usd`, no `locale`, English product name, no `metadata.locale`, base shipping countries), the resolved AWeber list id, the Claude prompt text (no output-block appended), and the reported pixel currency (`USD`) are all **byte-identical to today**. This is the actual proof for `routes.ts`/`aweber.ts`/`claude.ts`/`facebook.ts`, which the HTML snapshot cannot see.
- **English experiment allocation (NEW — review gap #5):** making the chat-flow selector locale-aware must not perturb the live English `v1_fb_chat_flow_2026` split. The selector is gated so an English visitor resolves to exactly today's key and bucketing; a test asserts English enrollment + exposure are unchanged.
- `tsc` == Production baseline (45, 0 new).
- Full `vitest` run: the pass/fail set equals untouched Production's.
- A Playwright **English `/fb` walk** (greeting → bucket → deepening → pitch → checkout) asserting it is unchanged, and a **French `/fb` walk** proving French renders end-to-end.

**3. Dark ship + single flip.** `fr-FR.live` stays `false` through the whole build and merge. Production serves exactly as today. After merge + a Production smoke test, one flag flip (`false → true`) turns French on; reverting the flag instantly turns it back off with no other change.

## Surface map — the Production files French touches (all gated)

Additive (already on `prod/french-eur`, no behavior change): the l10n engine — `shared/i18n.ts`, `shared/locales.ts`, `shared/lang/*`, `shared/l10n/fr-FR/*`, `client/src/l10n/*`, `client/src/lib/{i18n,locale,langPack,countryName,rich}.ts(x)`, `server/lib/{locale,aweberLocale,checkoutProductCopy}.ts`, French legal pages, scripts/tests.

Gated edits onto Production's current files (the build work):

| # | Production file | French adds (gated) | English when `en` |
|---|---|---|---|
| 1 | `server/index.ts` | mount `localeMiddleware` (reads `seer_locale`) | no cookie → locale `en`, same as today |
| 2 | `client/src/App.tsx` + client boot | capture `?lang`/cookie; wrap legal routes in `localizedPage` | `en` → today's components |
| 3 | `client/src/pages/LandingPage.tsx` | `pick('landing.variants')` for the card | `en` → today's English variants |
| 4 | `client/src/hooks/useConversation.ts` | `t()` on static chat copy; French flow-A gate | `en` → today's literals/flow |
| 5 | `client/src/content/fbChatFlowB.ts` | `t()` on flow-B scripted lines | `en` → today's lines |
| 6 | `server/lib/claude.ts` | append French output-block to the prompt | `en` → prompt unchanged |
| 7 | `server/lib/prompts.ts` | French safety/crisis/hotline + predictions bits | `en` → today's prompt |
| 8 | `server/routes.ts` (checkout ~main/bump/upsell) | EUR currency, Stripe `locale:'fr'`, French product name, `metadata.locale`, FR shipping country, French lead list, French experiment key, EUR reporting, resume_url lang | `en` → `usd`, no locale, English name, no metadata.locale, base shipping, English list/key, USD |
| 9 | `client/src/pages/UpsellPage.tsx` / `Upsell2Page.tsx` | `t()` + EUR price label | `en` → today |
| 10 | `client/src/hooks/useUpsellChat.ts` / `useUpsell2Chat.ts` | `t()` on bot/bubble lines; French upsell copy | `en` → today's constants |
| 11 | `client/src/components/upsell/*` (CTAs, ShippingForm, EvelynChat) | `t()`; France in the shipping dropdown | `en` → today |
| 12 | `server/lib/aweber.ts` | `localizedAweberList` → French lists | `en` → English lists |
| 13 | `server/lib/facebook.ts` + client pixel libs | report EUR currency | `en` → USD |
| 14 | `server/lib/experiments.ts` + `client/src/lib/fbChatFlow.ts` | French experiment key / enrol fr on `/fb` | `en` → English experiment |

**Extraction method (review gap #2):** the dev diff on the shared files tangles French with 3.5 months of unrelated dev work (PAI test routes, `refundReply` refactors, `src`-attribution, `upsellRepeatGuard`, etc.). So this is **not** a mechanical copy. Per file, the builder applies **only the French-gated hunks** by hand, re-seated onto Production's differently-shaped functions, explicitly filtering out every non-French change (bringing any of it would breach the anti-goals). Completeness is proven two ways: the French Playwright walk must exercise every French surface, and the English byte-identical proof (client + server) catches any accidental over-pull. Any locale-generic dev helper is **forked to French-only** on Production (no es branch), per the Spanish-excluded decision. Exact line-level changes are the implementation plan's job (next step).

## Rollout

`fr-FR.live` is a **code constant** in `shared/locales.ts` read at boot (review gap #3) — not a runtime/dashboard toggle. So on/off is a code edit + Railway redeploy, done as **two PRs**:

1. **PR A (the build), shipped dark:** rebuild the engine English+French only, apply the gated French `/fb` wiring on `prod/french-eur` in reviewable chunks (server checkout, chat/prompt, upsells, infra wiring, reporting), committing per chunk. `fr-FR.live` stays **`false`**.
2. Run the full verification gate (client + server English byte-identical proof, English-experiment-allocation test, tsc baseline, vitest set, English + French Playwright walks).
3. Open **PR A → `Production`** — **not** self-merged; Mike + Joel review, with attention on the `routes.ts` checkout diff and the server golden-proof. Merge → Railway prod builds. Production is **still exactly as today** (French dark).
4. Confirm English is unchanged in prod; set/confirm the 5 `*_FRNCH` AWeber env vars on the **prod** Railway service; confirm the Live Router French line + the `v1_fb_chat_flow_fr_2026` experiment (draft).
5. **PR B (the flip):** one line, `fr-FR.live` `false → true`. Merge → redeploy → French live. Run a real French EUR smoke order (card → French checkout → French reading PDF in `analysis_pdf/French/` → French paid list), then set the experiment to `running`.
6. **Rollback:** revert PR B + redeploy (~minutes). No instant runtime kill-switch (Mike's call 2026-12-04 — redeploy rollback is acceptable; a runtime toggle was declined as out of scope).

## What's left to the builder

- **Rebuild the additive engine English+French only.** The current `prod/french-eur` additive commit (`8fda7791`) still carries es dormant; redo it so `LocaleCode = "en" | "fr-FR"`, no es assets, no es in `LOCALES`/`serverBundles`/`bundle`, and confirm it still compiles at the Production tsc baseline.
- The exact line-level edits per file in the surface map, produced as an implementation plan (via writing-plans), each gated and committed per chunk.
- Build the **server-side English golden-proof** (Stripe args / AWeber list / prompt / pixel currency) and wire the client `en-snapshot` against `origin/Production` — both as hard gates.
- Build the **English-experiment-allocation test** proving `v1_fb_chat_flow_2026` bucketing/exposure is unchanged.
- The AWeber `resume_url` custom field on the French free list (6988000) is an operational prerequisite (manual, AWeber UI).
- Confirm the 5 `*_FRNCH` AWeber env vars on the **prod** Railway service with Mike (set vs needs setting).

## Calls I made (for your check while you read)

- **Spanish fully excluded from Production** (engine forked to en+fr only), per your "strip to French-only" — rather than carrying es dormant. Trade-off: a Production/dev engine fork Lewis reconciles when Spanish ships.
- **Server golden-proof + experiment-allocation test added** to the safety gate (from the review) — makes the English server path provably unchanged, not just the pages.
- **Two-PR go-live** (dark build, then one-line flip), rollback by revert+redeploy (~minutes) — no runtime kill-switch, per your call.
- **French extraction is line-by-line, not a merge/copy** — only French-gated hunks, filtering out all other dev work.
