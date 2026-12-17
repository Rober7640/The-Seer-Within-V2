# Translation QA — how we check a translation is "good enough"

Mirrors Joel's audit process (team call, 2026-12-17): **Claude translates → Codex critiques → ChatGPT grades.** A translation ships only when it reads *conversational/native*, not literal.

## The three steps

1. **Translate with Claude.** For the funnel + app copy we run the funnel-localize pipeline (`scripts/l10n/translate.mts`, model `claude-opus-5-5`) on `--scope twinflame`. For emails, Claude translated against the locale packs (`localize/locales/<code>/`).

2. **Codex critiques.** The pipeline's `review.mts codex` stage runs Codex (read-only) over every segment and flags anything stiff/calqued/off-register; `review.mts adjudicate` then keeps or rewrites each flag. (Twin Flame: FR 44 lines rewritten, ES 28 — 0 left disputed.)

3. **ChatGPT grades (the audit).** Paste the copy into ChatGPT on a higher model (GPT-5.x, Joel prefers 6.1) with the prompt below. **It must score ≥ 8/10 for sounding conversational/native.** Fix the lines it flags, then re-grade until ≥ 8.

> Pass bar: **≥ 8/10** (Joel's floor is ~7; we hold 8). Prices stay EUR for French, USD for Spanish.

## The grading prompt

```
You are a senior native [French (France) / Mexican Spanish for women in the US]
copywriter and editor. Below is copy for a spiritual tarot brand ("The Seer Within"),
where a warm older card reader, Evelyn, speaks to a woman. I'll give the English original
(reference only) and the translation.

Judge the TRANSLATION, not the English. Grade how CONVERSATIONAL and NATIVE it sounds —
would a reader believe a native copywriter wrote it from scratch? Do NOT reward literal
accuracy. Weigh:
1. Register & voice — [French: always "vous", feminine agreement, warm not stiff /
   Spanish: always "tú", never "usted"/"vosotros", warm Mexican Spanish]; sounds like Evelyn.
2. Idiom — no English calques or anglicisms; native phrasing and word order.
3. Punctuation/typography — [French: « », non-breaking space before : ; ! ? /
   Spanish: ¿ and ¡ opened].
4. Fidelity — no claims added or dropped vs the English; no invented promises.
5. Preserved exactly — merge fields (%FIRSTNAME%, {{...}}), links, "Evelyn"/"The Seer Within".

Output:
- Overall score out of 10 (be strict; 8 is the passing bar).
- One-line verdict: PASS (>=8) or NEEDS WORK.
- Each weak/stiff/calqued/wrong line as:  current line  ->  better native rewrite.

ENGLISH ORIGINAL:
<paste English>

TRANSLATION TO SCORE:
<paste French or Spanish>
```

## Where things stand
- **Funnel + app copy:** FR scored 8 → 9, ES scored 8 → 9 (after applying the flagged fixes). Done.
- **Emails:** drafted + Codex-reviewed; awaiting the ChatGPT grade pass (Pauline). English originals to compare against: `improve-v1/v1-one-time-BEs/copy/02/`.
