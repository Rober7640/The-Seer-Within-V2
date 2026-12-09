# The language pack: `localize/locales/<code>/`

A pack holds everything that differs by language or market. The scripts and prompts
(`scripts/l10n/prompts.mts`) are shared by every language, so **a new language is a new pack,
never an edit to the scripts.** If a new language seems to need a script change, look first for a
pack field that the script should read. Add the field, give it a default the existing packs keep,
and check the French prompts are still byte-identical (`localize/runs/prompt-dump.mts` in the
clone).

Start from the closest existing pack: `es-US` for a US-market language, `fr-FR` for an EU market.
Read both packs in full before drafting. They are the worked examples, and their `_doc` fields
explain each choice.

## pack.json

| Field | What it holds | Example (es-US) |
|---|---|---|
| `_doc` | Who the copy is for, and the operator's decisions with dates | "Mexican Spanish … for women living in the US … Operator decisions 2026-11-20: tú, /fb only first, same dollar prices." |
| `code`, `language` | The locale code and the language described for the model | `es-US`, "Mexican Spanish (for Mexican and Mexican-American women living in the US)" |
| `register` | How Evelyn addresses the buyer | `tú` |
| `registerBothWays` | Whether the buyer's reply buttons use the same register, `{value, decided}` | tú both ways ("Sí, dime más") |
| `buyerGender` | The default agreement for adjectives about her | feminine |
| `market` | `country`, `currency`, `stripeLocale`, `intl`, `hotline`, `shipping`, `legal` | US, USD, `es-419`, `es-US`, 988 press 2 … |
| `prices` + `priceRule` | The price table and how prices are written. The model reads `priceRule` | US prices unchanged; "keep `${x}` as is, never 'dólares'" |
| `suffix` | Stripe product and AWeber suffixes. Mirror them in `shared/locales.ts` | `" - ES"`, `"-es"` (French uses `"-frnch"`) |
| `lengthBands` | How much longer the translation may be than the English, per kind of line. Set them from the pilot (below): German and Portuguese run longer than French or Spanish | cta 1.2 … legal 1.5 |
| `doNotTranslate` | Names and brands that stay exactly as they are | Evelyn Cross, The Seer Within, Stripe, STOP, HELP |
| `prompts` | The wording the shared prompts need in this language | see below |
| `checks` | The language's mechanical checks | `currencyLeft` regex, `samePrices`, `openingMarks` (¿ ¡), `quotedSpan`, `notEnglish` |
| `review` | Labels for the review page: `lawName`, and `risk`, the market rule behind each risk tag | "US law"; danger → "FTC Act §5 …" |

The `prompts` block holds:
- `languageWord`, `writer` (who writes it, as a native copywriter would);
- `cardNames` (which tarot deck names to use);
- `editor`, `buyer`, `nativePerson`;
- `registerFlag` and `localeFlag` (what the reviewers flag as wrong register or wrong country variant: Spain forms, voseo, Spanglish calques);
- `intended`, the choices reviewers must **not** penalise. Without it, graders mark down the euros, the register and the endearments.
- `rejectExamples`.

Market is not the same as language. Code that needs a market fact (currency, shipping, hotline)
reads `market`, never the language code. Some locales share the US market's law: es-US runs under
the same law as the English. For those, keep the English's claims at the English strength and only
tag them. A new legal regime, such as France or the EU, brings rules that change the copy.

## Tune the free checks on the pilot

`check.mts` (stage 4) was tuned on French and Spanish. Its "English left in" test counts English
function words (`the`, `and`, `you`, `will`, `for`…), and some of those are ordinary words in other
languages: German "will" means "wants", so every German line with two of them fails as leftover
English. Its length test uses `lengthBands`, and a CTA over its band is a hard fail.

So once the pilot has run (stage 2), put arm A through the checker before you grade it:

```bash
node -e 'const p=require("path"),a=require(p.resolve(process.argv[1]));console.log(JSON.stringify(Object.fromEntries(Object.entries(a).map(([k,v])=>[k,v.fr])),null,1))' <pilot dir>/armA.json > <pilot dir>/armA.flat.json
npx tsx scripts/l10n/check.mts <pilot dir>/segments.jsonl <pilot dir>/armA.flat.json --locale <code>
```

Read every issue. Fix a false alarm in the pack, never in the script:
- **A word the language shares with English** goes in `checks.notEnglish` (`["will"]` for German).
- **Length:** widen a band only when good translations trip it. A long button is a real problem on
  a phone, so for `cta` shorten the wording before you widen the band.
- **A banned rule that fires on a correct line** gets a narrower `pattern`.

Then rerun the checker until only real problems are left. A full run with false alarms sends
hundreds of correct lines to the final-call stage to be "fixed".

## style.md: Evelyn's voice in this language

Describe how the voice *works*, as mechanisms: who is speaking, the register, sentence length,
contractions or their equivalent, endearments and where they belong, and what she never sounds
like (a bank, customer service, a horoscope column). Don't put sample sentences in it. A sample
line in a prompt comes back in every scene (see the memory "prompt examples become templates").
Name the regional variety, and the forms of nearby varieties to avoid.

## glossary.json: `{ _doc, terms: [...], tarot: [...] }`

Each term is `{ en, <lang code>: rendering, note }`, keyed by the language code (`es`, `fr`). Use
the note to **scope** a term. For example, "reading" is *tirada* only on /fb-tarot pages and in card
reads, and *consulta* on pages both funnels share, where the buyer may never have seen a card.
French got this wrong once (« tirage » on /fb). The `tarot` list holds the deck's card names in
that language's Rider-Waite tradition.

Cover at least:
- the product names (Energy Clearing, the order bump's "second reading", the upsells);
- the funnel nouns (reading / session / consultation, card, spread);
- "personalized" (only where the English says it);
- the deliverable's name (French: « étude »);
- the price and guarantee words.

## banned.json: `{ _doc, rules: [...] }`

Each rule is `{ group, level: "fail" | "review", scope: "all" | "voice", pattern, fix }`.
- `fail` blocks the line. `review` flags it for a person.
- `voice` = only in Evelyn's lines. `all` = everywhere.

Typical groups:
- **register:** the wrong address form, such as usted imperatives;
- **locale:** other countries' variants;
- **calques:** words lifted straight from English;
- **our banned words:** "energy" clichés and the rest, in this language;
- **legal:** words the market forbids.

## legal.md: the market's rules that change copy

It has two sections:
- **"For the translator (applies to every segment)":** what to tag and how strongly to keep claims.
- **"For the operator: decisions before any traffic":** for example AI disclosure, scarcity,
  "danger if you don't buy", proof numbers such as "2,400+", withdrawal consent, adults only.

The translator sets a `risk` tag on each line that touches one of these rules, and the review page
groups the tagged lines for the operator. Claude doesn't decide legal questions: it surfaces them.

## Codex review of the pack (stage 0)

Put the five files and a short brief in a packet folder **outside the repo**:
- who the buyer is;
- the operator's decisions;
- what to check: register consistency, regional variety, glossary scope, banned rules that would
  misfire, prices, crisis lines, the market's legal rules.

Ask for findings as JSON (`{id, file, severity, issue, fix}`) through `--output-schema`. Then:
- take or reject each finding with a reason;
- bump the pack's version in `style.md`'s header;
- note the review in `_doc`.
