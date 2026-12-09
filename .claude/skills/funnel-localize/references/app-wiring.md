# Wiring a new language into the app (first time only)

The translation fills `shared/l10n/<code>/`, but the app needs more pieces before a buyer can use
the new language. Each step below names the file and gives the existing locale to copy from.
**English must stay byte-identical throughout:** a language pack only *adds* behaviour for its own
sessions, and English code paths are never edited to make room.

Before you start, read `git log --oneline origin/development | grep -iE "l10n|es-US|fr-FR"`. The
Spanish and French launches are the worked examples, and their commit messages say why each piece
exists.

**Some places name French in code instead of reading the locale.** Find them all with:

```bash
grep -rn "'fr-FR'\|\"fr-FR\"" server client/src shared --include=*.ts --include=*.tsx | grep -v "/l10n/\|\.test\.\|shared/lang/fr\|shared/locales.ts"
```

Each hit is a decision for the new locale, not something to copy blindly. On 2026-12-09 they were:
- **The withdrawal-consent line at payment** (EU law): Stripe's `custom_text` in `server/routes.ts`
  and the card form's `consentNotice` in `client/src/pages/PaiCheckoutPage.tsx`. Needed for any EU market.
- **Stripe-only checkout** (`server/lib/paiLive.ts`, section 6).
- **The chat-flow test key** (`server/lib/experiments.ts`) and its dashboard lists (section 7).
- **Typography** (`shared/typography.ts`, section 1).

## 1. Register the locale

- **`shared/locales.ts`:**
  - Add the code to `LocaleCode`.
  - Add a `LOCALES` entry: `param`, `htmlLang`, `label`, `languageName`, `register`, `market`
    (Stripe `currency` and `stripeLocale`, `intl`, `hotlineCountry`), `suffix` (product and AWeber), and `serves`.
  - `serves` holds the funnels by their PostHog key, such as `["fb"]`, plus the legal paths.
  - Set **`live: false`**. Until G3 the locale is served only by the dev server and `PREVIEW_HOSTS` (the Railway development site).
- **The `currency` type.** If the market's currency isn't `usd` or `eur`, widen the union and
  every `money()` / Intl formatter that switches on it (`tests/l10n/locale-currency.test.ts`).
- **Typography.** `shared/typography.ts` only has rules for French today, such as no-break spaces
  before `: ; ! ?` and « ». Add the new language's rules if it has any (Spanish has none).

## 2. The language pack: `shared/lang/<lang>.ts`

This file holds the `LangPack` from `shared/lang/types.ts`, and it is the biggest piece of work.
Copy `shared/lang/es.ts` and translate the *mechanisms*, not just the words. It holds:

- **`safety` (`SafetyPack`):**
  - `crisis`, `crisisDenialTail`, `reportedCrisis`, `figurative` (idioms masked before both crisis scans);
  - `deathContext`, `followTheDead`, `reportedSpeech`, `softCrisis`;
  - `minor` / `notMinor`, `inappropriate`, `injection`, `harassment`;
  - `foreignWords` and `foreignThreshold` (what counts as "not this language").
- **The intent pack:** positive, decline, price objection, skepticism, AI question, and the rest.
  - **`intent.englishMask`.** The English patterns in `client/src/lib/intent.ts` still run on the
    buyer's reply in every language, and most of them match *inside* words: "bs" (skepticism) is in
    German "Abschied" and "Herbst" and in French "obstacle" and "absence"; "cost" (price objection)
    is in Spanish "costumbre". A buyer saying goodbye to someone would be answered as a sceptic.
    The mask blanks such words before the English patterns run (see `shared/lang/es.ts`). Find them with
    `npx tsx "$SKILL/scripts/intent-collisions.mts" --locale <code> [--words <frequency list>]`,
    after assemble, and run it again once the mask is written: "INSIDE a longer word" should be
    empty. French has no mask: on 2026-12-09 "Il y a un obstacle entre nous" came out as
    skepticism in a French session.
- **Prediction rewrites:** guarantee, medical, legal, financial.
- **Name intro stripping.** "Je m'appelle Marie" must capture Marie, not "Je".
- **Accented vowels for the gibberish check.**
- **`outputBlock`:** appended to the English prompts so live Claude replies come back in this
  language and register. It includes **this market's crisis lines** for the prompt's SAFETY OVERRIDE.
- **`cleanReply`:** fixes recurring slips in live replies, such as an English "dear" leaking in.

Register the pack in `shared/lang/packs.ts`. Tests go in `tests/l10n/lang-<lang>.test.ts`; see
`lang-es.test.ts` and `lang-fr.test.ts`.

**Crisis detection is pattern-only.** The operator turned down an AI crisis check on 2026-11-21.
1. Train on your own probe set.
2. Have **Codex write a labelled blind set** (crisis, soft, safe, harassment, injection, plus a
   few hard look-alikes) in a packet outside the repo, and score on it without tuning to it.
3. Expect a plateau of about 60–70% crisis recall on unseen sets.
4. Report the numbers and let the operator accept or ask for more. Don't loop round after round.

Parity rules from Spanish:
- "I'd rather die" maps to soft.
- A quoted "he said: I want to kill myself" maps to crisis.
- Death plus a denial of following them maps to soft.

## 3. Crisis lines

Add the market's lines in the buyer's language to `LOCALE_LINES` in `server/lib/crisisHotlines.ts`.
The English entry is never changed.
- France: 3114, SOS Amitié, 15, 112.
- US Spanish: 988 press 2, or AYUDA to 988 or 741741, and 911.

**Check each number from a primary source before launch.** One directory said HOLA instead of AYUDA.

The hotline is chosen by the buyer's **country**, not the language. A country with no entry in the
directory (`HOTLINE_BY_CODE` in the same file) gets the US 988. So list every country the
language's buyers will come from and check each has an entry. For German, Germany has one, but
Austria and Switzerland do not, so Austrian and Swiss buyers in crisis would be shown 988.

## 4. Bundles

- **Server:** add the catalog import to `shared/l10n/serverBundles.ts`.
- **Client:** write `client/src/l10n/<code>/index.ts` as a copy of `es-US/index.ts`.
  - It calls `buildBundle({ catalog, data, jsx, lang })`.
  - The loader finds `../l10n/<code>/index.ts` automatically (`client/src/lib/i18n.ts`).
  - Copy that was keyed by hand, such as `flowBCopy.ts`, merges here.

## 5. Legal pages

- **Same law as the English (a US market):** use faithful translations, built by
  `scripts/l10n/build-legal-pages.mts <run> client/src/l10n/<code>` from a run with `--scope legal`.
- **A new legal regime:** the pages are rewritten for that market. French needed mentions
  légales, a consumer mediator, a withdrawal form and adults-only wording. That's a decision for
  the operator, and a lawyer is recommended.
- **Either way:** the bundle's `data` maps `legal.privacy`, `legal.terms` and `legal.refund` to the
  pages (`localizedPage` in `client/src/App.tsx`).

## 6. Checkout, orders, attribution

- **Stripe:** the currency and `locale` come from `market`.
- **Product names:** a translated display name is fine. **`metadata.product` and `bumpProduct`
  stay English**, because the n8n router matches them exactly.
- **`metadata.locale`** is set on every non-English order by `localeMetadata()` (`server/lib/locale.ts`).
  - The n8n router uses it.
  - Purchase analytics tags `purchase_completed` with it.
- **Checkout line:** `server/lib/checkoutProductCopy.ts` holds es-US's Spanish line under the
  product name. Decide per locale.
- **Gateway:** French is Stripe-only and never enters the gateway split (commit 1377bc12). Decide
  per locale, and check the alternative gateway supports the currency.
- **SMS opt-in** is US-only, and Spanish has none.
- **Shipping:** decide whether U1/U2 ship to this market (`shared/shippingCountries.ts`, the
  `allowed_countries` in routes) or are hidden.
- **AWeber:** each language gets its own mirror of the English /fb lists, with list ids in env vars
  `AWEBER_<SLOT>_LIST_ID_<SUFFIX>` (`server/lib/aweberLocale.ts`). Without them, orders fall back
  to the English lists, so English buyers' sequences could reach this buyer. Set them before traffic.
- **Recovery emails:** `resume_url` carries the lead's language (`tests/l10n/resume-url.test.ts`).

## 7. Experiments

- Non-English /fb buyers sit out the English copy tests (U1/U2), so English results stay clean.
- The /fb chat-flow A/B test has its **own key per language** (`fbChatFlowKeyForLocale` in
  `server/lib/experiments.ts`).
- A new language needs a decision: no test, or its own key with a draft row, deployed dark.
  - Its own key also goes in the client's list of locales that enrol (`client/src/lib/fbChatFlow.ts`).
  - It also goes in both lists in `server/routes/admin/experiments.ts`: the funnel tests the
    dashboard tallies, and the visitor-keyed ones. Without them the test runs but the dashboard
    shows no sales for it (French hit this, fixed in c7dab145).
- Experiment rows in the live DB are created by the operator (SQL in `improve-v1/`).

## 8. The paid reading: n8n

1. Build the reading flow for this language with
   `node scripts/l10n/n8n-reading-flow.mjs <code> check|create > page.js`.
   - Add a table of edits for the new language first, modelled on the Spanish one.
   - It copies the English flow `UaLPiVVs7j5jzNyO` in memory and applies checked edits: an output
     block in the language, date format, PDF labels and paper size, file name, the AWeber tag
     `reading_ready_<lang>`. It also fixes "Prepare data" so all 6 of her answers reach the reading.
   - Then it creates a **new, inactive** flow.
   - Run `page.js` in the signed-in n8n tab with Claude in Chrome, on `/home/workflows`, never in an open editor.
   - Every `/rest` call needs the browser-id header, or the operator gets signed out.
2. Prove it on n8n with pinned test data, then clear the pins. Local checks are only a pre-flight.
3. **Needs the operator's OK:**
   - activate the copy;
   - then add the router line to the Live Stripe Router, above the Energy Clearing line:
     `} else if (paid && md.locale === '<code>' && (md.product === 'energy_clearing_ritual' || md.bumpProduct === 'double_reading')) { path = '<webhook path>';`
   - then create an AWeber campaign on the `reading_ready_<lang>` tag.

## Proof (run all of these, and report each)

- `npx vitest run tests/l10n` plus the new language's tests: all green.
- `tsc` error count equals development's baseline. It isn't zero today, so compare the counts.
- `bash scripts/l10n/en-snapshot.sh`: every English page identical. It compares against the commit
  your branch started from on `origin/development`, so fetch development the way "Before any job"
  says first. In a clone where `origin/development` is stale the base is weeks old, and every
  English change made since shows up as a difference.
- `npx playwright test tests/<language>-funnel.spec.ts`, modelled on `tests/spanish-funnel.spec.ts`:
  `?lang=` sets the locale, the legal pages swap, English is unchanged, prices are right, and the
  chat is in the language.
- **Live walk as a buyer** on the clone's dev server, at `http://localhost:5077/fb?lang=<param>`
  (start with `pg_ctl -D /opt/homebrew/var/postgresql@17 start`, then `npm run dev`). Walk:
  - the lander;
  - the chat: her name said the language's way, a yes, an objection, a refund ask, a crisis line
    (it must get *this market's* hotline), gibberish;
  - checkout with a Stripe test card;
  - both upsells, using `?session_id=demo` to reach them without paying;
  - the success page;
  - the legal pages.
  
  Note every English word you see. Each one is a missed `t()` wrap. French needed about ten
  commits of these.
- Add the new language's cases to `docs/test-ideas.md`.
