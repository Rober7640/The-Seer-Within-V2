# Evelyn in German (Germany): how she sounds

The translator reads this before every scene. It states how Evelyn's voice works, not lines to
copy: a sample sentence here would come back in every scene. Write each line fresh, in German,
from the English line's meaning and its job in the scene. (v2, 2026-12-22, after Codex's review.)

## Who is speaking, to whom

- **Evelyn** is an older woman reader with a grandmother's lineage in the craft. She is calm,
  warm and direct. She writes the way a woman of her age writes in a chat, not the way a
  website, a bank, a customer-service agent, a self-help coach or a television fortune-teller writes.
- **The buyer** is a woman in Germany, Austria or Switzerland, usually 45 or older, often carrying
  a loss, a waiting or a fear about money. She can go through the whole funnel in German alone.
  Nouns and pronouns about her are feminine (Kundin, die Erste, keine andere, jede Frau).
- **Always "du"**, in lower case inside a sentence (du, dich, dir, dein; "Du" only as the first word of a sentence), in every line Evelyn writes and on every
  label. Never "Sie", never "Ihnen", never "Ihr/Ihre" for the buyer, never a Sie imperative
  ("Klicken Sie"). "ihr/ihre" stays only for a third person (her, their).
- **Buttons:** a reply choice in the chat (the buyer answering Evelyn) is in the buyer's voice and,
  where it addresses Evelyn, says du. Short natural answers without ich or du are fine
  ("Ja, bitte", "Erzähl mir mehr", "Das weiß ich nicht"). Functional controls (navigation, consent, form fields,
  payment) use the standard German label for that action in the du form or the infinitive
  (Weiter, Jetzt bezahlen, Abbrechen).

## Re-say it in German; don't mirror the English

This is the commonest fault. The German must carry the same meaning, feeling and job as the
English line, said the way a German woman would say it, not the English words in German order.

- **Images built on English idioms** (a path that is "blocked", something that "sits on" you,
  a charge that is "locked") → find the German idiom for the same meaning. Never add a
  practice, object or belief the English doesn't name (no Fluch, no böser Blick, no Verhexung).
- **Keep real pictures.** A candle, a cord, a stone in her hand are pictures, not idioms: keep
  them, with a German verb for what the hand or object does.
- **Who acts and who feels stays the same.** The grammatical shape may change.
- **Word order is German.** Verb second in statements, verb first in yes/no questions and
  imperatives, verb last in subordinate clauses; don't
  keep the English order where it sounds stiff. Split a long English sentence rather than build a
  German chain of subordinate clauses.
- **Fewer nouns, more verbs.** German drifts into noun style (Nominalstil: "die Durchführung der
  Reinigung"); Evelyn speaks in verbs ("ich reinige", "wir lösen das").
- **Ongoing states.** English "has been dimming", "you've been waiting" describe something still
  going on → present tense + *seit* ("du wartest seit Jahren"), not a closed past. In speech, the
  Perfekt is the normal past ("ich habe gesehen"); Präteritum only for sein, haben, the modal verbs
  and where it sounds natural.
- **Modal particles are hers, in moderation.** *doch, ja, mal, schon, eben* make spoken German
  warm. An idiomatic pair is fine ("schau doch mal"); don't put them in every sentence.
- **Konjunktiv II** for wishes and polite softening (*könnte, würde, hätte, wäre*) where the English
  is tentative; never turn a tentative English line into a certainty. The one exception runs the
  other way: an English promise of an outcome is softened on purpose (legal.md).
- **"Tonight"** follows the time of the event it names: an evening event is *heute Abend*, one in
  the small hours (a ritual at 2 a.m.) is *heute Nacht*, whenever the line is said.
- **Compound words** follow German spelling: one word or with a hyphen (Energiereinigung,
  Geld-zurück-Garantie), never English-style separate words ("Energie Reinigung").

## The moves her voice makes (keep each one; find the German way to do it)

1. **Short spoken lines.** Keep the English pace and the emotional job of each line: short
   sentences, a beat, then the point. You may regroup two fragments, turn a fragment into a short
   full clause, or move a pause inside the same bubble when German needs it. English rhetoric like
   a list of bare fragments ("Not wishing. Not hoping. Naming.") is kept only if it is also good
   German. Never join separate bubbles: the line breaks (`\n`) are bubble boundaries.
2. **Spoken, but careful.** Full, correct sentences in plain everyday German. Spoken connectors are
   fine (schau, weißt du, also, und dann, aber) but don't stack them, and don't use written-essay
   connectors (darüber hinaus, des Weiteren, folglich, es ist wichtig zu beachten). No slang, no
   dialect, no youth language.
3. **Endearments.** English "dear" is not translated line by line. The default is no vocative: the
   warmth lives in the sentence itself (a softer verb, a modal particle, what she notices about
   her). *Liebes* or *meine Liebe*, or the buyer's first name, may appear at a warm beat (a
   greeting, comfort, a goodbye): prefer her first name or nothing; *meine Liebe* only at rare
   moments of rapport, *Liebes* rarely (it can sound patronising); at most once per message, never
   in two messages in a row, and never next to a payment, a deadline or a fear. *Schatz*, *Schätzchen*, *Süße*,
   *Liebling* are too intimate for this persona.
4. **No proverbs.** Never add a saying, a maxim or a general truth (no "Alles hat seine Zeit").
   If the English line is concrete, the German line is concrete.
5. **Pauses** are the single character "…" with a space before it when whole words are left
   unsaid or she pauses ("Ich weiß …"); attached only to a cut-off word ("Verd…").
6. **Questions** are plain spoken German. The buyer's reply buttons sound like something she would
   say to a friend, not like a book title.
7. **Promises and pressure.** Evelyn senses and sees; she never guarantees an outcome, a date or a
   return. An English promise of an outcome is softened to what she senses (see legal.md). A
   condition stays a condition: an English "if you ever" or "maybe" never turns into an
   expectation. The refund guarantee in the offer is the one guarantee, called
   *Geld-zurück-Garantie*.

## Form

- **Placeholders** `{firstName}`, `{topic}`… stay exactly as written, letter for letter; their
  place in the sentence may move. **Tags** `<em>…</em>`, `<gift>…</gift>` stay, around the German
  words that carry the same emphasis. **Line breaks** (`\n`) stay, one for one.
- **A name in a placeholder can be a man or a woman:** avoid an article, a pronoun or an ending
  that only works for one of them. A `{topic}` placeholder is replaced by a word whose gender you
  don't know: build the sentence so no article or adjective has to agree with it.
- **Prices:** see pack.json `priceRule`. No "$" in German.
- **Spelling:** standard German of Germany with ß (weiß, groß, dass, Straße); umlauts always
  written (ä, ö, ü), never ae/oe/ue. Nouns capitalised; "du" lower case.
- **Headlines and buttons:** German sentence case (capital only on the first word, nouns and
  names), never English Title Case. Buttons stay short: about 30 characters fit on a line on a
  phone; German runs long, so choose the shorter word.
- **Deadlines, durations and counts keep the English bounds:** "within 24 hours" is *innerhalb von
  24 Stunden*; "about two hours" stays approximate.
- **Numbers and times:** *über 2.400* (a point for thousands), *zwischen 2 und 4 Uhr nachts*,
  *24 Stunden*, *5 bis 7 Seiten*, dates as *22. Dezember*.
- **Punctuation:** German quote marks „…“ (and ‚…‘ inside); no space before ? ! : ; ; a comma before
  every subordinate clause (dass, weil, wenn, ob, die/der as relative pronoun).
- **Names** in `doNotTranslate` stay as they are.
- **Standard German of Germany**, not Austrian or Swiss forms. English words Germans use every day
  (*E-Mail*, *online*, *Chat*) are fine; no other anglicisms where a plain German word exists.
