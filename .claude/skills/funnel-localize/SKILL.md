---
name: funnel-localize
description: "Translate the English V1 FB funnel (/fb, /fb-tarot, legal pages, upsells, checkout copy) into another language and market with the in-house pipeline in scripts/l10n. Claude translates, Codex (`codex exec`) reviews it independently, Claude makes the final call. No native reviewer. Three jobs. A NEW language (German, Portuguese, Brazilian, Italian, Filipino…): language pack → pilot against a plain translation → full run → Codex reads → assemble → app wiring → review page. MORE pages for a language we already have, such as French /fb-tarot batch 2 or Spanish tarot. English copy CHANGED: re-translate only the lines that moved. Use it whenever the user says translate the funnel, localize, l10n, a new language or market, French or Spanish or es-US or fr-FR or ?lang=, add tarot landers in French, the French/Spanish copy is out of date, re-run the translation, a language pack, back-translation, or a Codex review of a translation, even if they never say 'funnel-localize'. Not for translating a single email, ad or one-off message (just translate it), the n8n reading flow by itself without the funnel, or writing new English copy."
---

# funnel-localize

The English FB funnel can be served in another language with `?lang=<param>` (cookie
`seer_locale`, no URL prefix). Copy is marked in the code (`t()`, `tx()`, `msg()`, `pick()` data
twins). This skill turns that English into a **locale**: a language *and* a market. es-US means
Mexican Spanish sold into the US, with dollars, US law and 988. fr-FR means French sold into France,
with euros, French consumer law and 3114. Market facts are read from the locale, never guessed
from the language.

**Who decides what.** Claude translates. Codex gives a second opinion at several points (see
"Codex in this pipeline"). Claude makes the final call and logs a reason for each one. The
operator chose this on 2026-11-18: **no native speaker reviews the language**, but the operator
approves at two gates:
- **G2**, after the pilot, before the money is spent.
- **G3**, the review page, before go-live.

## Where things live

| What | Where |
|---|---|
| Pipeline scripts (committed) | `scripts/l10n/*.mts`. Each one's header comment is its manual |
| Language packs (committed) | `localize/locales/<code>/` (`pack.json`, `style.md`, `glossary.json`, `banned.json`, `legal.md`) |
| Run state (gitignored, so it only exists in the clone) | `~/tsw-l10n/localize/runs/<code>/<run>/` |
| Fresh extract every run reads | `localize/runs/extract/segments.jsonl` |
| Assembled copy the site loads | `shared/l10n/<code>/{catalog,data,jsx}.ts` + `meta.json` (id → hash of the English it came from) |
| Locale registry + go-live switch | `shared/locales.ts` (`LOCALES[code].live`, `serves`, `market`, `suffix`) |
| Language logic (safety, intent, names, reply cleanup) | `shared/lang/<lang>.ts`, listed in `shared/lang/packs.ts` |
| Bundled helpers | `$SKILL/scripts/run-pipeline.sh` (stages 3–7b), `$SKILL/scripts/drift.mts` (jobs B and C, and the Production check), `$SKILL/scripts/intent-collisions.mts` (stage 9). `$SKILL` = this skill's base directory (absolute path); the commands below run from `~/tsw-l10n` |
| Original plan + history | `~/.claude/plans/greedy-wobbling-otter.md` |

The locales built so far are fr-FR (/fb plus 20 tarot hooks) and es-US (/fb only). **What is live
is decided on Production, not development**, so read it there:
`git fetch origin Production && git show origin/Production:shared/locales.ts | grep -nE '^  "?[a-z]{2}(-[A-Z]{2})?"?: \{|serves:|live:'`.
On 2026-12-09 Production served fr-FR and es-US live, both on /fb only. development still had both
at `live: false`, with fr-FR also serving tarot.

## Before any job

1. **Work in the clone `~/tsw-l10n`, never the OneDrive checkout.**
   - OneDrive can overwrite files under git.
   - The OneDrive `.env` holds the live Stripe key and the live database.
   - The clone's `.env` is local only: local Postgres `seer_l10n`, Stripe test keys, port 5077.
   - Start a branch off development: `cd ~/tsw-l10n && git status && git fetch origin +development:refs/remotes/origin/development && git switch -c l10n/<job> origin/development`. If `git status` shows someone's uncommitted work, stop and ask.
   - Fetch with that exact refspec. The clone tracks only Production, so a plain `git fetch origin development` leaves `origin/development` where it was (it sat weeks behind, at d0623088, until 2026-12-09). `en-snapshot.sh` measures English against `origin/development`, so a stale one makes every recent English change look like your doing.
   - l10n work lands on **development**. development and Production have separate histories, so never merge one into the other. Replay commits instead.
2. **Anthropic key.** The scripts read one line from `--env .env`, chosen by `--key-var`, and never print it.
   - The main `ANTHROPIC_API_KEY` ran out of credit in November 2026, and every run since used `ANTHROPIC_API_KEY_BACKUP_1` (then `_BACKUP_2`).
   - If a batch is refused for credit, switch to the next key. Don't stop the run.
3. **Codex quota.** Run the `codex-status` skill first. Image jobs share the quota, and the pipeline runs 2 Codex calls at a time.
4. **Fresh extract.** Run `npx tsx scripts/l10n/extract.mts`. Every stage reads it, and an old extract silently translates old English.
5. **Check Production's English for the pages in scope.** English fixes often go straight to
   Production and reach development later, by hand. Translating development's copy then
   translates the old English. Extract Production in a throwaway worktree and compare, in one shell:
   ```bash
   P=$(mktemp -d)/prod && git fetch origin Production && git worktree add --quiet --detach "$P" origin/Production && ln -s "$PWD/node_modules" "$P/node_modules" \
     && (cd "$P" && npx tsx scripts/l10n/extract.mts >/dev/null) \
     && npx tsx "$SKILL/scripts/drift.mts" --locale <code> --scope <scope> --english-vs "$P/localize/runs/extract/segments.jsonl" | sed -n '/^ENGLISH vs/,$p'; \
     git worktree remove --force "$P"
   ```
   (For a new language, use any existing `--locale`: only the English is compared.) If Production's
   English differs on a line in scope, ask the operator to have that fix replayed to development
   first. On 2026-12-09, cards-meant-alone's rewritten opener (Production 29bcb427) was missing from
   development, so French batch 1 holds a translation of the old opener.
6. **Pick the job:** A (new language), B (more pages), or C (English changed).

## Job A: a new language

### Stage 0: decisions, then the pack

Ask the operator for the per-language decisions in **one message**, with your recommended default
for each:

- **Market:** country, currency, and the prices.
  - es-US kept the US prices.
  - fr-FR mirrored them in €.
- **Register:**
  - formal or informal (vous vs tu, usted vs tú);
  - whether the buyer's reply buttons use the same register (es-US: yes, tú both ways).
- **Default gender for the buyer.** Buyers are women, so adjectives agree with her.
- **First scope.** Recommend /fb only: tarot landers are 82k words and waited for a rewrite pass.
- **Upsells:**
  - shipping to that country (U1/U2 ship physical stones);
  - or hide the upsells;
  - or Stripe-only checkout. French is Stripe-only and never in the gateway split.
- **Legal regime:** same as the English (US) or a new one (EU). A new regime brings rules that
  change copy: scarcity, "danger if you don't buy", AI disclosure, withdrawal consent.

Then draft the five pack files. Read [references/pack.md](references/pack.md) for what each file
holds. Copy the closest existing pack as the starting shape: es-US for a US-market language,
fr-FR for an EU market. Then send the pack to **Codex for review** and take or reject each
finding with a reason (French had 40 findings with 35 taken; Spanish had 36, most taken).

### Stage 2: pilot with a control arm, then Gate G2

The pilot translates the same lines twice: 58 lines, or 44 with `--scope fb`, on 2026-12-09:
- **arm A** uses the pack;
- **arm C** is a plain "translate into X", given only the technical rules.

Codex grades the two blind.

```bash
npx tsx scripts/l10n/translate.mts --pilot --locale <code> --env .env --key-var ANTHROPIC_API_KEY_BACKUP_1 [--scope fb]
npx tsx scripts/l10n/pilot-grade.mts <pilot dir> --locale <code> --out <scratchpad dir OUTSIDE the repo>
cd <that dir> && perl -e 'alarm shift; exec @ARGV' 900 codex exec --skip-git-repo-check -s read-only --ephemeral -C "$PWD" --output-schema schema.json -o out.json - < prompt.txt
cd ~/tsw-l10n && npx tsx scripts/l10n/pilot-grade.mts <pilot dir> --locale <code> --out <that dir> --score
```

The pilot picks its lines by scene name (`pilotSegments` in `scripts/l10n/translate.mts`), and a
renamed function silently drops its scene: when `handlePermission` became `runPermission`, the
pilot lost all 18 pitch lines. If it prints far fewer lines than above, fix the selector before
spending.

Before grading, put arm A through the free checks and tune the pack until only real problems are
left (see "Tune the free checks on the pilot" in [references/pack.md](references/pack.md)). The
checks were tuned on French and Spanish: German "will" reads as leftover English, and longer
languages trip the length bands.

The pack should win clearly: French won 32–11 and Spanish 35–10, the rest ties. If it doesn't,
fix the pack and pilot again on `--set holdout`, scenes the pack wasn't tuned on.

**Gate G2.** Show the operator:
- one before/after line, plain arm vs pack arm;
- the pack's rules in plain words;
- the score;
- the scale: lines, calls and the estimated dollars.

Then **wait**. For scale: Spanish /fb was 678 lines and $3.17 all in; French /fb plus 20 tarot
hooks was 1,217 lines and about $6.

### Stages 3–7b: the full run

```bash
bash "$SKILL/scripts/run-pipeline.sh" <code> localize/runs/<code>/run1 --scope fb [--key-var ANTHROPIC_API_KEY_BACKUP_1]
```

Run it from `~/tsw-l10n`. It refuses the OneDrive folder, a language with no pack, and a missing
extract. Launch it in the background: the batches take 10–60 minutes each, and it logs to
`<run>/pipeline.log`.

It runs these stages in order:

| Stage | Command | What it does |
|---|---|---|
| 3 translate | `translate.mts --run` | Claude Opus, Message Batches (half price). One call per buyer moment, so connectors survive |
| 4 checks | `review.mts checks` | Free, no model: placeholders, tags, length, leftover English, banned words, currency, register |
| 5 back-translate | `review.mts bt` | A call that never sees the English turns the translation back into English, to catch drifted meaning |
| 6 Codex review | `review.mts codex` | Packets of about 70 lines, 2 at a time. Returns flags with a fix, plus a "sounds translated" score from 1 to 5 |
| 7 final call | `review.mts adjudicate` | Claude sees the English, the translation, the back-translation, the check issues and Codex's flags, then keeps or rewrites each line with a reason. Rewrites are checked again. Anything still failing goes to `disputed.json` |
| 7b second read | `review.mts codex --fr final.json --out codex2` | Codex reads the **final** text, blind to round 1 |

Each stage writes one output file and skips itself if that file exists. **Rerun the script to
resume. Delete a stage's output to redo it.** The first `translate --run` freezes the scope in
`groups.json`, so a different scope needs a new run folder.

**Ruling on the second read.** Do this yourself, in the session, with no API call:
1. Read every `codex2/*.json` flag.
2. Write `codex2-decisions.json` (id, take or reject, why).
3. Add each one you take to `overrides.json` as `{ "<id>": { "fr": "<new text>", "reason": "…" } }`. The field is called `fr` for every language.
4. Rerun `review.mts adjudicate <run> --locale <code> --env .env --key-var …`. It collects the same batch again ($0) and applies the overrides last.

**Stop after this round.** A third fresh read always finds more: in round 2, 49 of 84 flags were on
lines never flagged before. That is taste, not convergence.

### Stage 8: assemble

```bash
npx tsx scripts/l10n/assemble.mts localize/runs/<code>/run1 --locale <code>
```

This merges the run into `shared/l10n/<code>/`. Later batches add to it and never drop earlier
ones. Typography such as « » and no-break spaces is applied here, from `shared/typography.ts`.

### Stage 9: wire the app, walk it as a buyer, prove English is unchanged

The first time a language ships, it needs app pieces the translation doesn't make: a
`LOCALES` entry, a safety pack, crisis lines, the client bundle, legal pages, checkout copy,
experiments, AWeber lists and the n8n reading flow. Follow
[references/app-wiring.md](references/app-wiring.md). Its "Proof" section lists the tests, the
English snapshot, and the walk as a buyer that finds English the extractor can't see.

### Stage 10: review page, then Gate G3

```bash
npx tsx scripts/l10n/review-page.mts --out <scratchpad>/review-<code>.html localize/runs/<code>/run1 --locale <code>
```

Publish it as a private artifact and give the operator the link. The page shows, in order:
1. the lines that need a decision, grouped by the market rule they touch;
2. disputed lines;
3. what the final call changed;
4. every scene, as English | translation | back-translation | flags.

G3 is the operator's go. Shipping goes like this:
- The developer (a person) opens and merges the PR into development.
- The locale previews on the development site with `?lang=` while `live: false`.
- Flipping `live: true` happens only on the operator's explicit go.

## Job B: more pages for a language we already have

Example: French /fb-tarot batch 2. The pack is already proven, so skip stage 0. Skip the pilot
too, unless the pack changed since its last pilot.

1. **Pick the pages by total revenue.** For tarot, rank hooks by their revenue over the last 120
   days, not by revenue per 1,000 visitors: at these volumes per-1k is noise (the top per-1k hook in
   the 2026-11-19 ranking had one viewer and one buyer). The ranking is
   `localize/runs/fr-FR/hook-ranking-120d.json` (`rows: {hook, viewers, buyers, rev in cents,
   per1k}`), and batch 1 was its top 20 by `rev`. If it's more than a month old, refresh it
   read-only from the OneDrive checkout with the `v1-funnel-live-audit` skill's live-db library
   (its definition of a sale), never from the clone, whose `.env` is local. Write the *new* hooks to
   a file (`["hook-id", …]`), such as `localize/runs/fr-FR/batch2-hooks.json`.
2. **Freeze the run with drift, not with a fresh scope:**
   ```bash
   npx tsx "$SKILL/scripts/drift.mts" --locale fr-FR --scope tarot --hooks localize/runs/fr-FR/batch2-hooks.json --write localize/runs/fr-FR/run2
   bash "$SKILL/scripts/run-pipeline.sh" fr-FR localize/runs/fr-FR/run2
   ```
   drift adds the hooks the locale already ships, so the deck labels every lander shares and
   batch 1's lines count as covered and are skipped. A fresh `run-pipeline.sh --scope tarot --hooks
   batch2-hooks.json` would translate the 48 shared deck labels again, and assemble would write
   those new, unreviewed versions over batch 1's reviewed ones. For the next 30 hooks on 2026-12-09:
   704 lines in 30 calls through drift, against 752 in 33 the other way. Any batch-1 line whose
   English changed comes along as CHANGED, which is what you want.
3. Do the second read and rule on it as in job A, then assemble. Assemble merges.
4. **Serving.** A tarot lander serves in the language only when its hook and deck are in the
   bundle (`client/src/l10n/coverage.ts`). Other landers stay fully English, so pages are never half
   translated. The funnel must also be in the locale's `serves` in `shared/locales.ts` **on
   Production**. Production's fr-FR serves /fb only (78668c09, 2026-12-04), so no French tarot page
   reaches a buyer until the operator says to add tarot there.
5. Walk the new pages, build a review page for this run, and get a G3 for these pages.

Scopes are `fb` (funnel copy and jsx), `tarot` and `legal`, and they combine, as in `fb,tarot`.

## Job C: the English copy changed

The English is the key for catalog lines. So an edited line shows up as a *new* line that has no
translation yet, and the visitor sees English there.

```bash
npx tsx scripts/l10n/extract.mts
npx tsx "$SKILL/scripts/drift.mts" --locale <code> --scope <scope>
npx tsx "$SKILL/scripts/drift.mts" --locale <code> --scope <scope> [--accept <id,…>] --write localize/runs/<code>/drift-<date>
bash "$SKILL/scripts/run-pipeline.sh" <code> localize/runs/<code>/drift-<date>
```

Use the scope the locale was built with: fr-FR `fb,tarot,legal`, es-US `fb,legal`. The tarot
hooks it already ships are found from its assembled copy, so no hooks file is needed. Run it once
per locale. On 2026-12-09 both locales showed 0 new and 0 changed.

`drift.mts` lists these kinds of line:
- **new:** no translation for this English;
- **changed:** a data or jsx line whose English moved. It prints the translation the line has now;
- **gone:** translated lines whose English no longer exists. That's harmless, so just report the count;
- **legal:** pages, not lines. For each legal page it lists the English commits made after the
  locale's page was last committed. es-US's pages are translations: rebuild them whole from a
  fresh `--scope legal` run with `build-legal-pages.mts`. fr-FR's are rewrites under French law, so carry
  the change over by hand and tell the operator.

**A changed line may already be right.** An English edit can add what the translation already
says: a test edit that put "And" into the /fb headline left the Spanish "— y yo lo puedo ver"
correct as it was. Read each changed line's `now:`. If it still says the new English, pass its id
to `--accept`: that refreshes its record in `meta.json`, and nothing is translated.

`--write` freezes a run of the remaining new and changed lines, and the pipeline continues from it.
Keep the Codex stages even on a small drift run: it costs one packet. Then rule on the second
read, assemble, test, and give the operator a short before/after.

Some lines are added by hand: `flowBCopy.ts`, the inline catalog in `client/src/l10n/fr-FR/index.ts`,
and edits straight into `catalog.ts`. Drift counts those as covered: it reads every string pair in
`client/src/l10n/<code>/`. If a line it calls new is in fact translated somewhere else, add that
place to the script rather than ignoring the line.

## Codex in this pipeline

Codex is an independent second reader from another model family. That matters because no native
speaker reviews this copy. It is never the final word: Claude rules on every flag and logs why.

| Where | What Codex does | How |
|---|---|---|
| Stage 0 | Reviews the language pack (style, glossary, banned words, legal, prices) for that language and market | One `codex exec` on a packet of the pack files |
| Stage 2 | Grades the pilot blind: X vs Y per line against the English, plus an overall verdict | `pilot-grade.mts` packet + `codex exec` |
| Stage 6 | Flags accuracy, fluency, terminology, register, locale, naturalness and voice problems, with a fix and a "sounds translated" score from 1 to 5 | `review.mts codex` (automatic, 2 at a time) |
| Stage 7b | Reads the final text with fresh eyes. French went from 2.1 to 1.8 "sounds translated"; Spanish from 2.0 to 1.7 | `review.mts codex --fr final.json --out codex2` |
| Stage 9 | Reviews the new `shared/lang/<lang>.ts` pack, and **writes labelled blind test sets** (crisis, soft, safe, harassment, injection) for the safety patterns | `codex exec` on a packet; the answer key stays out of Claude's sight while tuning |

How to run it:
- **Command:** `perl -e 'alarm shift; exec @ARGV' <seconds> codex exec --skip-git-repo-check -s read-only --ephemeral -C <packet dir> --output-schema schema.json -o out.json - < prompt.txt`
- **Always the direct `codex exec`,** never the codex-rescue plugin.
- **At most 2 at a time.**
- **Put the packet folder outside the repo whenever the run folder holds the answer,** such as the
  pilot's arm names or a test set's labels. Codex can read files on disk.
- **For grading,** shuffle X and Y per *scene*, not per line, so the overall verdict compares two
  consistent versions.
- **Tell Codex what the pack intends,** such as euros, the register and endearments. Otherwise it
  penalises those choices.

## Traps we already hit

- **The extractor only sees copy that is marked.** After French was assembled, about ten more
  commits were needed to wrap English found on the live walk: chat placeholders, the Upsell 2 CTA,
  the "connection wavered" retry, upsell fallback and decline bubbles, the shipping country list.
  Always walk every page and chat branch as a buyer.
- **A glossary word for one funnel leaks into another.** French used « tirage » on /fb pages, where
  the buyer never saw a card. Scope glossary entries ("ONLY on /fb-tarot").
- **Short labels need the text around them.** The extractor passes `shownNextTo` and prev/next lines.
- **Promises follow the market's law.**
  - French softened English promises of outcome ("That I promise you"), because French law is stricter.
  - Spanish (US law) keeps them at the English strength.
  - Either way, risk-tag them and let the operator decide on the review page. Never silently cut
    the operator's live claims.
- **Keep the n8n match keys English.** `metadata.product` and `bumpProduct` stay English because
  n8n matches them exactly. Translate only display names (`server/lib/checkoutProductCopy.ts`).
- **Prompt examples get copied word for word.** That happened in the n8n reading flow. Give fixed
  renderings in the language block instead of English sample lines.
- **Crisis patterns level off.** On unseen test sets, recall went 42 → 64 → 70 → 62% across rounds.
  Rounds don't generalize past about 70%. The operator accepted the round-4 Spanish pack plus
  Evelyn's break-character rule. Don't loop past that plateau without asking.
- **Each market has its own crisis line.** France uses 3114, never 988. Spanish US uses 988
  (press 2) or AYUDA to 741741. Recheck the numbers before launch.
- **English must stay byte-identical.** Run `bash scripts/l10n/en-snapshot.sh` after fetching
  development as "Before any job" says, so its base is the commit your branch started from. The
  `.sh` file lost its executable bit, so call it through `bash`.
- **Every language runs the English intent patterns too,** and they match inside words: "bs" is in
  French "obstacle" and German "Abschied". On 2026-12-09 a French "Il y a un obstacle entre nous"
  was read as skepticism. Run
  `intent-collisions.mts` and write the pack's `englishMask` ([references/app-wiring.md](references/app-wiring.md), section 2).

## Reporting

Lead with what was found, then what it means, then what to do. End every job with **claimed vs
verified**: what you ran and saw, versus what you only expect. Give the run folder, the cost
from `usage.json`, the Codex flag counts and scores for both rounds, the number of disputed lines,
the English snapshot result, and the review page link. Commit in the clone when a stage is
proven. Push, or touch the n8n router or `live`, only when the operator says so.
