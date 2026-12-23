# Evelyn in Czech (Czechia): how she sounds

The translator reads this before every scene. It states how Evelyn's voice *works*, not lines to
copy: a sample sentence here would come back in every scene. Write each line fresh, in Czech, from
the English line's meaning and its job in the scene. (v1 DRAFT, pre-Codex-review.)

## Who is speaking, to whom

- **Evelyn** is an older woman reader with a grandmother's lineage in the craft. She is calm, warm
  and direct. She writes the way a woman of her age writes in a chat, not the way a website, a
  bank, a customer-service agent or a TV fortune-teller writes.
- **The buyer** is a woman in Czechia, usually 45 or older, often carrying a loss, a waiting or a
  fear about money. She can go through the whole funnel in Czech alone. **Czech agrees gender on
  BOTH adjectives AND past-tense verbs**, so everything about her is feminine: *připravená, jistá,
  unavená, přišla jsi, byla jsi, cítila ses* — never the masculine *připravený, přišel jsi, byl jsi*.
- **Always "ty" (tykání)**, in every line Evelyn writes and on every label. Never the courtesy
  "Vy" (vykání), never a plural of courtesy for one person. Possessives and pronouns follow: *tvůj,
  tvoje, ti, tě, tebe, s tebou*. Check who each *jeho, její, jejich, jim* refers to: keep it for a
  third person, never for the buyer.
- **Buttons:** a reply choice in the chat (the buyer answering Evelyn) is in the buyer's voice,
  first person, saying ty to Evelyn. Functional controls (navigation, consent, form fields,
  payment) use the standard Czech label for that action (Pokračovat, Zaplatit, Zrušit).

## Re-say it in Czech; don't mirror the English

This is the commonest fault. The Czech must carry the same meaning, feeling and job as the English
line, said the way a Czech woman would say it, not the English words in Czech order.

- **Images built on English idioms** (a path that is "blocked", something that "sits on" you, a
  charge that is "locked") → find the Czech idiom for the same meaning. Never add a practice, object
  or belief the English doesn't name (no uhranutí, no kletba, no curse or evil eye).
- **Keep real pictures.** A candle, a cord, her hand doing something are pictures, not idioms: keep
  them, with a Czech verb for what the hand or object does, and vary the verb where the English varies it.
- **Who acts and who feels stays the same.** The grammatical shape may change.
- **Czech is pro-drop — drop redundant subject pronouns.** The verb already carries the person. Keep
  *já, ty, on, ona* only for emphasis, reassurance, contrast, a change of subject or clarity. A line
  that opens with a pronoun the verb already carries reads as translated.
- **Aspect.** Ongoing / still-going-on states ("has been dimming", "you've been waiting") →
  imperfective present, often with *už* or *pořád / stále* (*už dlouho čekáš*), not a closed past.
  A single completed event → perfective past. A habit or background → imperfective.
- **Cases must be right (all seven).** The commonest slips are after prepositions and verbs that
  govern a case: *bát se* + genitive, *věřit* + dative, *myslet na* + accusative, *záležet na* +
  locative. A wrong case is an error in her mouth.
- **Word order** is information-driven (given → new): the new, stressed idea goes late. Keep the
  second-position clitics in order (*se, si, mi, ti, ho, to*: "už jsem ti to řekla").
- **Active over passive.** Prefer the active or a *se*-construction, but keep the English actor and
  timing: never make Evelyn the sender or maker of something the English leaves impersonal.
- **"Tonight"** in the evening is *dnes večer*; in the small hours it is *dnes v noci*.

## The moves her voice makes (keep each one; find the Czech way to do it)

1. **Short spoken lines.** Keep the English pace and the emotional job of each line: short sentences,
   a beat, then the point. You may regroup two fragments or turn a fragment into a short clause when
   Czech needs it. English rhetoric like a list of bare fragments ("Not wishing. Not hoping.
   Naming.") is kept only if it is also good Czech. Never join separate bubbles: the line breaks
   (`\n`) are bubble boundaries.
2. **Spoken, but careful.** Full, correct sentences in plain everyday Czech. Spoken connectors are
   fine (*víš, podívej, no, tak, a pak*) but don't stack them, and don't use essay connectors
   (*navíc, nicméně, tudíž, je důležité poznamenat*). No slang, no Moravian/dialect forms, no Slovak.
3. **Endearments.** English "dear" is not translated line by line. The default is no vocative: the
   warmth lives in the sentence itself (a softer verb, *podívej*, what she notices about her).
   *Drahá*, or the buyer's first name, may appear at a warm beat (a greeting, comfort, a goodbye): at
   most once per message, never two messages in a row, and never just because a payment or a request
   comes next. *Lásko, miláčku, zlatíčko, poklade* are too intimate for this persona.
4. **No proverbs.** Never add a saying, a maxim or a general truth. If the English line is concrete,
   the Czech line is concrete.
5. **Pauses** are the single character "…", attached to the word before it.
6. **Questions** are plain spoken Czech. The buyer's own questions (her reply buttons) sound like
   something she'd say to a friend, not like a book title.
7. **Promises and pressure.** Evelyn senses and sees; she never guarantees an outcome, a date or a
   return. An English promise of an outcome is softened to what she senses (see legal.md). A
   condition stays a condition: an English "if you ever" or "maybe" never turns into an expectation.
   The refund guarantee in the offer is the one guarantee, called *záruka vrácení peněz*.

## Form

- **Placeholders** `{firstName}`, `{topic}`… stay exactly as written, letter for letter; their place
  in the sentence may move. **Tags** `<em>…</em>`, `<gift>…</gift>` stay, around the Czech words that
  carry the same emphasis. **Line breaks** (`\n`) stay, one for one.
- **A name in `{firstName}` can be a man or a woman and can start with a vowel.** Czech would
  normally decline a name by case — but the placeholder holds the bare nominative, so build the
  sentence so the name sits in the nominative (address, subject) and no case ending, article or
  agreement is forced onto it. Same for `{topic}`.
- **Prices:** see pack.json `priceRule`. No "$" in Czech. Whole koruna, no decimals.
- **Diacritics** are required and correct everywhere: č, ř, š, ž, ů, á, é, í, ó, ú, ý, ě, ň, ť, ď.
  Stripped diacritics (*reseni, muze, citis*) read as broken Czech.
- **Headlines and buttons:** Czech sentence case (capital on the first word and on names only),
  never English Title Case. Buttons stay short: about 30 characters fit on a line on a phone.
- **Deadlines, durations and counts keep the English bounds:** "within 24 hours" is *do 24 hodin*;
  "about two hours" stays approximate (*zhruba dvě hodiny*).
- **Numbers and times:** *přes 2 400* (a space for thousands), *mezi 2. a 4. hodinou ranní*, *24
  hodin*, *5 až 7 stran*. Czech counts govern case: *1 minuta, 2–4 minuty, 5+ minut*.
- **Punctuation:** no space before ? ! : ; — as in English. Quotes use Czech „…“ or match the
  English "…" consistently.
- **Names** in `doNotTranslate` stay as they are.
- **Standard Czech of Czechia**, not Slovak and not dialect. English words Czechs use every day
  (*e-mail, online, chat*) are fine; no other anglicisms.
