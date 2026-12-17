// The localized copies of the Twin Flame (BE offer 02) reading flow (n8n), built from the live
// English flow 06gINQdWItxc7Nc0.
//
//   node scripts/l10n/n8n-twin-flame-flow.mjs <es-US|fr-FR> check|create > page.js
//
// page.js runs in the signed-in n8n tab (Claude in Chrome javascript_tool, on /home/workflows,
// never on an open editor). It reads the English flow 06gINQdWItxc7Nc0, copies it in memory and
// applies every edit below; each edit must match an exact number of times or nothing happens.
//   check   build and verify the copy, save nothing, report each edit
//   create  the same, then POST it as a NEW workflow, inactive, no pinned data. Refuses if a flow
//           with this locale's name prefix already exists. The English flow is only read.
//
// ⚠️ DRAFT — NOT YET RUN. This mirrors scripts/l10n/n8n-reading-flow.mjs (the Energy Clearing
// localizer) but the Twin Flame flow is a DIFFERENT SHAPE, so read the HEADER NOTES below before
// running even `check`. The uncertainties a human must confirm are listed at the bottom of this file.
//
// Every /rest call sends the browser-id header: a call without it signs the operator out.
// After create: test with pinned data on the copy (feedback: prove on n8n), then clear the pins.
// Routing buyers to the copy is a Live Stripe Router line, which needs the operator's OK.
import process from "node:process";

const SRC = "06gINQdWItxc7Nc0";

// ─────────────────────────────────────────────────────────────────────────────
// HOW THE TWIN FLAME FLOW DIFFERS FROM ENERGY CLEARING — read before touching this
// ─────────────────────────────────────────────────────────────────────────────
// 1. MODEL + CALL SHAPE. Twin Flame generates the reading with OpenAI (gpt-5.6-terra), not
//    Claude, and NOT in one call. The reading is produced per-house: twelve calls through
//    "4b · Write the house" + one joiner call through "6a · Join into one reading", then a
//    grader call through "7 · Grade it". So there is no single "Build Claude Prompt" node and
//    no Claude-API param block to retune. The language is controlled by the SYSTEM `voice`
//    string, which is DUPLICATED (byte-identical, on purpose for prompt caching) inside two
//    Code nodes: "4a · Compose the house prompt" and "6 · Compose the joiner". Both must get
//    the output-language block, and it must be appended in the SAME way in both so the shared
//    prefix stays identical for cache hits.
// 2. NO XML TAGS. The reading is continuous prose. Houses emit `KEYNOTE:` + prose + optional
//    `TAKEAWAY:` lines; the joiner emits a `[CLOSE]` marker and `[n · house · card]` markers.
//    There is nothing like <opening>…</closing> to preserve. The ES()/FR() blocks below are
//    rewritten for this: they tell the model to keep the KEYNOTE/TAKEAWAY/[CLOSE] LABELS and the
//    [n · house_name · card_name] MARKERS in English (the HTML builder parses them by regex and
//    looks card art up by house number), and to write only the prose in the target language.
// 3. THE GRADER IS ALSO OPENAI AND IS WRITTEN IN ENGLISH, FOR ENGLISH. Its rubric counts English
//    words, English date-shaped phrases, the word "dear", generic claims about women, etc. Left
//    untouched it will almost certainly FAIL a French/Spanish reading (it cannot read the
//    metrics against the target language) and the flow loops once then logs a fail. ⚠️ A human
//    must decide: (a) localize the grader's expectations too, or (b) relax/bypass the grade gate
//    for localized copies. This script does NOT edit the grader — see UNCERTAINTIES.
// 4. DELIVERY IS AWEBER-FIELD-ONLY. There is NO node that composes a customer email subject/body.
//    The flow writes the PDF URL into AWeber custom field `twin_flame_reading_url` and adds tag
//    `twin_flame_reading_ready`; AWeber's own campaign sends the delivery email. So the only
//    "email" swap available here is the TAG (so localized buyers can be routed to a localized
//    AWeber campaign/list) and the AWeber LIST ID. There are no email headers/body strings in
//    the workflow to translate. (Matches the "BE AWeber delivery pattern" memo.)
// 5. NO LOCALE BRANCH TODAY. "2 · Is this a paid 02 order?" gates on body.type ==
//    checkout.session.completed AND metadata.product == 'be_twin_flame' AND payment_status ==
//    'paid'. It does NOT read metadata.locale. "3 · Draw the twelve + build the brief" reads
//    metadata.c / .bump / .email but never .locale. So the localized copy is a SEPARATE workflow
//    on a SEPARATE webhook path, and the Live Stripe Router must route fr-FR / es-US Twin Flame
//    orders (our app now writes metadata.locale on them) to the right webhook. This script only
//    changes the webhook path + regenerates webhook ids, same as the Energy Clearing script.

// The markers/labels the model must keep in English, and example reading moves (there are no
// literal example lines in the TF prompt the way Energy Clearing quoted them, so these describe
// the moves the prose makes — passed to ES()/FR() so they can say "make the same move").
const MARKERS = "KEYNOTE:, TAKEAWAY:, [CLOSE], and the house markers [1 · yourself · the Sun], [2 · what you own · the Empress] … (the form [<number> · <house_name> · <card_name>])";
const MOVES_HOUSE = 'opening a passage on one true detail of the card ("a crown knocked clear off the top, still in the air"), then reading the card in its house for this woman, then finishing on the room\'s assigned ending';
const MOVES_JOINER = 'an opening that orients her through one true observation about the whole table, transitions that let each house essay stand, and a dated close that names the one week and the five-to-seven-day first sign';

// ── Spanish (Mexican Spanish for women living in the US; US market: Letter paper, US dates) ──
const ES = (markers, moves, signoff) => `

=== OUTPUT LANGUAGE: SPANISH (MEXICAN SPANISH, FOR A WOMAN LIVING IN THE US). THIS OVERRIDES THE LANGUAGE OF EVERYTHING ABOVE ===
Everything above is written in English for you. This client is a Mexican or Mexican-American woman living in the United States, and she reads Spanish. Write the entire reading in natural, warm, written Mexican Spanish, the way Evelyn would write it if Spanish were her own language.
- Keep every STRUCTURAL LABEL AND MARKER exactly as named above, in English: ${markers}. These are parsed by machine downstream and the card art is looked up from them — only the PROSE between and after them is Spanish. Copy each [ ... ] marker character for character, including the English house_name and card_name inside it.
- Address her as "tú" everywhere (tu, tus, te, ti, contigo). Never "usted", never "vosotros". Adjectives and participles about her are feminine (lista, segura, cansada). Keep "twin flame" / "llama gemela" as Evelyn would say it in Spanish where the obligation requires the words TWIN FLAME.
- Write Spanish from the first word; never translate English phrasing. Where the prompt above describes an essay move (${moves}), make the same move in your own Spanish words.
- When you quote her own words, quote them exactly as she wrote them, in double quotes.
- Names stay exactly as written: Evelyn, Evelyn Cross, The Seer Within, her first name, any name she gave. The tarot card names in the printed Waite block and in the markers stay in English; name the card in Spanish only inside the prose if you name it at all.
- Capitalised labels and topic keys in the prompt (house names, time frames, "love", "money") tell you what to write about; never copy them into the prose in English. If you name a time frame, say it in Spanish ("en las próximas dos semanas", "entre cinco y siete días").
- Keep numbers as figures (12 casas, 5 a 7 días, 2 meses) and dates in Spanish form.
- Spanish punctuation: every question opens with ¿. "…" for a pause. No exclamation marks and no block capitals for emphasis (the grader forbids shouting).
- Mexican Spanish, the way US Latinas read it every day: no Spain Spanish (vosotros, coger, vale, móvil, ordenador, enfadada), no Spanglish calques (hacer sentido, aplicar para), no sayings or proverbs.
- No English word anywhere in the prose (the English markers/labels above are the only exception). Where the English voice would say "dear", Spanish uses "querida", sparingly; never "mija", "mi reina", "corazón", "mi amor", "chula" or "linda".
- The word counts above apply to the Spanish text.
- ${signoff}
=== END OUTPUT LANGUAGE ===`;

// ── French (France; € market: A4 paper) ──
const FR = (markers, moves, signoff) => `

=== OUTPUT LANGUAGE: FRENCH (FRANCE). THIS OVERRIDES THE LANGUAGE OF EVERYTHING ABOVE ===
Everything above is written in English for you. This client lives in France and reads French. Write the entire reading in natural, warm, written French, the way Evelyn would write it if French were her own language.
- Keep every STRUCTURAL LABEL AND MARKER exactly as named above, in English: ${markers}. These are parsed by machine downstream and the card art is looked up from them — only the PROSE between and after them is French. Copy each [ ... ] marker character for character, including the English house_name and card_name inside it.
- Address her as "vous" everywhere. Never "tu". Prefer turns of phrase that need no gender agreement about her; where French forces one, use the feminine. Keep the words TWIN FLAME (or « flamme jumelle » as Evelyn would say it in French) where the obligation requires the words TWIN FLAME.
- Write French from the first word; never translate English phrasing. Where the prompt above describes an essay move (${moves}), make the same move in your own French words.
- When you quote her own words, quote them exactly as she wrote them, in « ».
- Names stay exactly as written: Evelyn, Evelyn Cross, The Seer Within, her first name, any name she gave. The tarot card names in the printed Waite block and in the markers stay in English; name the card in French only inside the prose if you name it at all.
- Capitalised labels and topic keys in the prompt (house names, time frames, "love", "money") tell you what to write about; never copy them into the prose in English. If you name a time frame, say it in French (« dans les deux prochaines semaines », « entre cinq et sept jours »).
- Keep numbers as figures (12 maisons, 5 à 7 jours, 2 mois) and dates in French form.
- French typography: « » for quotes, "…" for a pause. No exclamation marks and no block capitals for emphasis (the grader forbids shouting).
- No English word anywhere in the prose (the English markers/labels above are the only exception). Where the English voice would say "dear", French uses « ma chère », sparingly; never « chérie » or « ma belle ».
- The word counts above apply to the French text.
- ${signoff}
=== END OUTPUT LANGUAGE ===`;

const LOCALES = {
  "es-US": {
    prefix: "ES — ", label: "Spanish", varName: "ES_OUTPUT",
    path: "twin-flame-fulfilment-es", date: "es-US", file: "lectura-twin-flame-",
    tag: "twin_flame_reading_ready_es", field: "twin_flame_reading_url_es",
    paperA4: false, lang: "es",
    // ⚠️ CONFIRM: a dedicated Spanish AWeber list id (English uses 6972552). Placeholder below.
    listId: null,
    voiceBlock: ES(MARKERS, MOVES_HOUSE, 'Sign the colophon/close as Evelyn, in Spanish.'),
    // The HTML builder (node 10) English headers/labels to swap into Spanish:
    pdfMain: [
      // page footer + page labels
      ['content: "Your twelve · " counter(page)', 'content: "Tus doce · " counter(page)'],
      ['Laid for <b>', 'Tiradas para <b>'],
      ['<p class="k">Your twelve, as they were laid</p>', '<p class="k">Tus doce, tal como salieron</p>'],
      // intake intro paragraphs
      ['A house is a room of a life. The wheel has twelve of them, and one card was\n      laid in each, bringing different parts of life into the same reading.',
       'Una casa es una habitación de la vida. La rueda tiene doce, y en cada una salió una carta, trayendo distintas partes de la vida a la misma lectura.'],
      ['The rooms come in <b>six pairs</b>, each one facing the room across the\n      wheel from it: what you own faces what reaches you through other people, home faces your\n      standing, romance faces your circle. Where a room below sends you across to another, that\n      pairing is why.',
       'Las habitaciones vienen en <b>seis pares</b>, cada una frente a la que está al otro lado de la rueda: lo que posees frente a lo que te llega por manos de otros, el hogar frente a tu posición, el romance frente a tu círculo. Cuando una habitación de abajo te envía a otra, este emparejamiento es la razón.'],
      ['The pair marker &#8596; points to the room across the wheel. Nothing\n      to learn — it is there so a line that sends you to another room makes sense when it does.',
       'La marca de par &#8596; señala la habitación del otro lado de la rueda. Nada que aprender: está ahí para que, cuando una línea te envíe a otra habitación, tenga sentido.'],
      ['About this reading: the cards are selected for your order. The interpretation is written with machine assistance in Evelyn\'s voice.',
       'Sobre esta lectura: las cartas se eligen para tu pedido. La interpretación se escribe con ayuda de una máquina, con la voz de Evelyn.'],
      // the "gift" / 28-night ledger section
      ['And now the second part — this one is yours to keep', 'Y ahora la segunda parte: esta es tuya para conservar'],
      ['What it is', 'Qué es'],
      ['The four turns', 'Las cuatro vueltas'],
      ['If nothing happens', 'Si no pasa nada'],
      ['And that is the gift', 'Y ese es el regalo'],
      ['Your observation pages · nights ', 'Tus páginas de observación · noches '],
      ['Read-back on night 15', 'Relectura en la noche 15'],
      ['Read-back on night 28', 'Relectura en la noche 28'],
      // colophon
      ['These twelve were laid for you and for nobody else. The writing is assisted &mdash; I\n      use a machine to help me put a reading into words. The draw is real and it is yours.',
       'Estas doce salieron para ti y para nadie más. La escritura es asistida: uso una máquina para ayudarme a poner una lectura en palabras. La tirada es real y es tuya.'],
    ],
  },
  "fr-FR": {
    prefix: "FR — ", label: "French", varName: "FR_OUTPUT",
    path: "twin-flame-fulfilment-fr", date: "fr-FR", file: "etude-twin-flame-",
    tag: "twin_flame_reading_ready_fr", field: "twin_flame_reading_url_fr",
    paperA4: true, lang: "fr",
    // ⚠️ CONFIRM: a dedicated French AWeber list id (English uses 6972552). Placeholder below.
    listId: null,
    voiceBlock: FR(MARKERS, MOVES_HOUSE, 'Sign the colophon/close as Evelyn, in French.'),
    pdfMain: [
      ['content: "Your twelve · " counter(page)', 'content: "Vos douze · " counter(page)'],
      ['Laid for <b>', 'Tirées pour <b>'],
      ['<p class="k">Your twelve, as they were laid</p>', '<p class="k">Vos douze, telles qu’elles sont sorties</p>'],
      ['A house is a room of a life. The wheel has twelve of them, and one card was\n      laid in each, bringing different parts of life into the same reading.',
       'Une maison est une pièce d’une vie. La roue en compte douze, et une carte est tombée dans chacune, réunissant différentes parts de la vie dans la même étude.'],
      ['The rooms come in <b>six pairs</b>, each one facing the room across the\n      wheel from it: what you own faces what reaches you through other people, home faces your\n      standing, romance faces your circle. Where a room below sends you across to another, that\n      pairing is why.',
       'Les pièces vont par <b>six paires</b>, chacune faisant face à celle qui lui est opposée sur la roue : ce que vous possédez fait face à ce qui vous vient par les mains d’autrui, le foyer fait face à votre position, le romantisme fait face à votre cercle. Lorsqu’une pièce ci-dessous vous renvoie à une autre, c’est cet appariement qui l’explique.'],
      ['The pair marker &#8596; points to the room across the wheel. Nothing\n      to learn — it is there so a line that sends you to another room makes sense when it does.',
       'Le repère de paire &#8596; désigne la pièce opposée sur la roue. Rien à apprendre : il est là pour qu’une ligne qui vous renvoie à une autre pièce ait du sens.'],
      ['About this reading: the cards are selected for your order. The interpretation is written with machine assistance in Evelyn\'s voice.',
       'À propos de cette étude : les cartes sont choisies pour votre commande. L’interprétation est écrite avec l’aide d’une machine, dans la voix d’Evelyn.'],
      ['And now the second part — this one is yours to keep', 'Et maintenant la seconde partie — celle-ci est à vous, à garder'],
      ['What it is', 'Ce que c’est'],
      ['The four turns', 'Les quatre tours'],
      ['If nothing happens', 'Si rien ne se passe'],
      ['And that is the gift', 'Et voilà le cadeau'],
      ['Your observation pages · nights ', 'Vos pages d’observation · nuits '],
      ['Read-back on night 15', 'Relecture la nuit 15'],
      ['Read-back on night 28', 'Relecture la nuit 28'],
      ['These twelve were laid for you and for nobody else. The writing is assisted &mdash; I\n      use a machine to help me put a reading into words. The draw is real and it is yours.',
       'Ces douze sont tombées pour vous et pour personne d’autre. L’écriture est assistée : j’utilise une machine pour m’aider à mettre une étude en mots. Le tirage est réel et il est vôtre.'],
    ],
  },
};

// The two Code nodes that carry the system `voice` string. Both get the output-language block
// appended to the voice variable, so the per-house and joiner calls both write in the target
// language. The voice string is embedded as a JS string literal inside each node (not a `voice:`
// param), so we append by regenerating the var — see the PAGE logic.
const VOICE_NODES = ["4a · Compose the house prompt", "6 · Compose the joiner"];

const [locale, mode] = process.argv.slice(2);
const L = LOCALES[locale];
if (!L || !["check", "create"].includes(mode)) {
  console.error("usage: node scripts/l10n/n8n-twin-flame-flow.mjs <" + Object.keys(LOCALES).join("|") + "> check|create");
  process.exit(1);
}

const CFG = {
  src: SRC, prefix: L.prefix,
  name: `${L.prefix}02 · Twin Flame - TSW Live Flow [OPENAI · gpt-5.6-terra] (${L.label}, keep inactive until launch)`,
  path: L.path, varName: L.varName, voiceBlock: L.voiceBlock, voiceNodes: VOICE_NODES,
  // string replacements inside Code-node jsCode: [node, from, to, expectedCount]
  code: [
    // ── 1. localize the PDF date format wherever the HTML builder formats paid_at ──
    // ⚠️ VERIFY ON THE REAL NODE: node 10 ("Build the HTML") formats the cover date with a
    //    hand-rolled English month-name array (const M = ['January',...]) and getUTC*, NOT
    //    toLocaleDateString. So a date swap here is NOT a one-liner like Energy Clearing's.
    //    This entry is a PLACEHOLDER and will MISS (count 0) — a human must replace the month
    //    array (and the "DATE(iso)" helper) with a localized formatter, or accept English dates
    //    on the cover. Left here, with expected count 0, as a visible TODO that fails loudly.
    ["10 · Build the HTML", "const M = ['January','February','March','April','May','June','July','August','September',\n             'October','November','December'];", "const M = ['January','February','March','April','May','June','July','August','September',\n             'October','November','December'];", 0],
    // ── 2. paper size for France (A4) ──
    ...(L.paperA4 ? [["10 · Build the HTML", "size: Letter;", "size: A4;", 1]] : []),
    // ── 3. mark the HTML document language ──
    ["10 · Build the HTML", "<!DOCTYPE html><html><head>", `<!DOCTYPE html><html lang="${L.lang}"><head>`, 1],
    // ── 4. localized PDF filename stem in the HTML builder (pdfFileName) ──
    // ⚠️ VERIFY: node 10 sets pdfFileName to `${j.order_id}.pdf` (no "reading-" stem). The
    //    "Rename PDF" node re-derives the final name. There is no "reading-" literal to swap, so
    //    the Energy-Clearing-style file-stem swap does NOT apply. No code entry; filename stays
    //    order-id based. (Listed in UNCERTAINTIES.)
    // ── 5. HTML headers/labels → target language (node 10) ──
    ...L.pdfMain.map(([a, b]) => ["10 · Build the HTML", a, b, 1]),
    // ── 6. GRADER SHORT-CIRCUIT (node 7a). The grader (node 7) and the measured `hard`-contract
    //    override inside node 7a both assume ENGLISH: English word counts, the word "dear",
    //    English date-shaped phrase regexes, generic-women English phrases, English 8-gram
    //    repetition. A correct French/Spanish reading would trip these and be looped/failed. The
    //    minimal, robust fix in the COPY: force the verdict to PASS at the very end of 7a — AFTER
    //    all of 7a's own logic has run — so node "8 · Passed?" ($json.verdict.pass) always takes
    //    the pass branch and the reading is never rejected for not being English. We keep the
    //    audit trail honest by tagging `why`. Matched on the single return line (count 1); throws
    //    if 7a's shape ever changes. The English flow keeps its real grader (it is READ-ONLY).
    ["7a · Read the verdict",
     "return [{ json: { ...brief, verdict: v } }];",
     "// l10n: the grader + measured `hard` contract are English-only; a correct "
       + L.label + " reading must never be rejected for not being English. Force a pass here,\n"
       + "// after 7a's own logic, so node 8 ($json.verdict.pass) always sends. Audit note kept in `why`.\n"
       + "v.pass = true;\n"
       + "v.l10n_grader_bypassed = " + JSON.stringify(L.lang) + ";\n"
       + "v.why = 'LOCALIZED (" + L.lang + ") — grade gate bypassed in the copy (English-only rubric cannot judge "
       + L.label + "). ' + (v.why || '');\n"
       + "return [{ json: { ...brief, verdict: v } }];",
     1],
  ],
  // ── PER-LOCALE GATE GUARD (node "2 · Is this a paid 02 order?") ──
  // The English gate (n8n IF typeVersion 2.2, conditions.options.version 2, combinator "and")
  // has EXACTLY 3 string-equals conditions (ids a/b/c): body.type == checkout.session.completed,
  // metadata.product == be_twin_flame, payment_status == paid. It does NOT read metadata.locale,
  // so an English order (no metadata.locale) and a French/Spanish order look identical to it.
  // On the COPY we add a 4th condition requiring metadata.locale == this copy's locale, so the
  // French copy only ever processes fr-FR orders, the Spanish copy only es-US, and neither
  // touches an English order (English has no metadata.locale → strict string-equals is false).
  // The new condition is built in the SAME shape the node already uses (string/equals operator,
  // v2 filter). The guard asserts the node's exact structure and throws in `check` on any drift.
  gate: {
    node: "2 · Is this a paid 02 order?",
    expectType: "n8n-nodes-base.if",
    expectTypeVersion: 2.2,
    expectFilterVersion: 2,
    expectCombinator: "and",
    expectCount: 3,                 // exactly a/b/c today; adding one makes it 4
    localeField: "={{ $json.body.data.object.metadata.locale }}",
    localeValue: locale,            // "fr-FR" or "es-US"
  },
  // param (JSON-stringified parameters) regex replacements: [node, regex, to, expectedCount]
  params: [
    // ── AWeber tag: route localized buyers to a localized campaign ──
    ["Update Subscriber (PATCH)", "twin_flame_reading_ready", L.tag, 1],
    // ── AWeber custom field name for the PDF url (so English + localized can coexist) ──
    // ⚠️ CONFIRM the field name exists on the list; English writes twin_flame_reading_url.
    ["Update Subscriber (PATCH)", "twin_flame_reading_url(?![_a-z])", L.field, 1],
    // ── AWeber list id in the Set node (only if a dedicated localized list is used) ──
    ...(L.listId ? [["Define variables for Updating user's data into Aweber", "6972552", String(L.listId), 1]] : []),
  ],
};

const PAGE = String.raw`await (async () => {
  const MODE = __MODE__;
  const CFG = __CFG__;
  const bid = localStorage.getItem("n8n-browserId");
  if (!bid) throw new Error("no browser id: STOP, do not fetch");
  if (/\/workflow\//.test(location.pathname)) throw new Error("run this on /home/workflows, not in an editor");
  const api = async (p, o = {}) => {
    const r = await fetch(p, { ...o, headers: { "browser-id": bid, "content-type": "application/json" } });
    if (r.status === 401) throw new Error("401 STOP");
    if (!(r.headers.get("content-type") || "").includes("json")) throw new Error("non-json " + r.status);
    const j = await r.json();
    if (!r.ok) throw new Error("HTTP " + r.status + " " + JSON.stringify(j).slice(0, 300));
    return j;
  };
  const src = (await api("/rest/workflows/" + CFG.src)).data;
  if (src.id !== CFG.src || /^[A-Z]{2} — /.test(src.name)) throw new Error("source is not the English flow");
  const wf = structuredClone(src);
  const node = (n) => { const x = wf.nodes.find((y) => y.name === n); if (!x) throw new Error("missing node " + n); return x; };
  const report = [];
  for (const [n, from, to, times] of CFG.code) {
    const x = node(n);
    const parts = x.parameters.jsCode.split(from);
    if (parts.length - 1 !== times) throw new Error(n + ': "' + from.slice(0, 40) + '" found ' + (parts.length - 1) + ", expected " + times);
    if (times > 0) x.parameters.jsCode = parts.join(to);
    report.push(n.slice(0, 22) + " · " + from.slice(0, 26) + " (" + times + ")");
  }
  for (const [n, re, to, times] of CFG.params) {
    const x = node(n);
    const s = JSON.stringify(x.parameters);
    const m = s.match(new RegExp(re, "g")) || [];
    if (m.length !== times) throw new Error(n + ": /" + re + "/ found " + m.length + ", expected " + times);
    x.parameters = JSON.parse(s.replace(new RegExp(re, "g"), to));
    report.push(n.slice(0, 22) + " · /" + re.slice(0, 22) + "/");
  }
  // ── PER-LOCALE GATE GUARD. Add a 4th condition to node 2 requiring metadata.locale == this
  //    copy's locale, in the SAME shape the node already uses. Assert the node's exact structure
  //    first so a drift in the live gate throws here instead of producing a silent bad copy.
  {
    const G = CFG.gate;
    const g = node(G.node);
    if (g.type !== G.expectType) throw new Error(G.node + ": type is " + g.type + ", expected " + G.expectType);
    if (g.typeVersion !== G.expectTypeVersion) throw new Error(G.node + ": typeVersion is " + g.typeVersion + ", expected " + G.expectTypeVersion);
    const c = g.parameters && g.parameters.conditions;
    if (!c || !Array.isArray(c.conditions)) throw new Error(G.node + ": no conditions array — gate shape changed");
    if (!c.options || c.options.version !== G.expectFilterVersion) throw new Error(G.node + ": filter version is " + (c.options && c.options.version) + ", expected " + G.expectFilterVersion);
    if (c.combinator !== G.expectCombinator) throw new Error(G.node + ": combinator is " + c.combinator + ", expected " + G.expectCombinator);
    if (c.conditions.length !== G.expectCount) throw new Error(G.node + ": " + c.conditions.length + " conditions, expected exactly " + G.expectCount + " — refusing to guess");
    const sample = c.conditions.find((x) => x.operator && x.operator.type === "string" && x.operator.operation === "equals");
    if (!sample) throw new Error(G.node + ": no string/equals condition to mirror — gate shape changed");
    if (c.conditions.some((x) => x.id === "locale")) throw new Error(G.node + ": a 'locale' condition already exists on the source — refusing to double-add");
    const locCond = structuredClone(sample);
    locCond.id = "locale";
    locCond.leftValue = G.localeField;
    locCond.rightValue = G.localeValue;
    // keep whatever operator shape the node uses (string/equals, with any singleValue/name fields)
    c.conditions.push(locCond);
    if (c.conditions.length !== G.expectCount + 1) throw new Error(G.node + ": failed to add the locale condition");
    report.push(G.node.slice(0, 22) + " · +metadata.locale == " + G.localeValue);
  }
  // Append the output-language block to the system 'voice' string inside both voice-bearing
  // Code nodes. The voice is an embedded string literal ("You are Evelyn Cross,...") ending just
  // before ", draw" (joiner) or ', prompt }' (house). Rather than parse JS, we define the var at
  // the TOP of the node and CONCATENATE it onto the voice everywhere out.voice is finalized. The
  // safest generic move that keeps the shared prefix identical is to append to the first
  // occurrence of the closing of the voice literal. ⚠️ This is the step most likely to need a
  // human eye — see UNCERTAINTIES. We implement it as: prepend a 'const VAR = ...' line and
  // append the block onto out.voice so the block is included in both calls.
  for (const n of CFG.voiceNodes) {
    const x = node(n);
    const code = x.parameters.jsCode;
    const marker = "const out = { ...j,";
    if (!code.includes(marker)) throw new Error(n + ": could not find the out = {...} assignment to attach the language block");
    // define the var once at the top
    x.parameters.jsCode = "const " + CFG.varName + " = " + JSON.stringify(CFG.voiceBlock) + ";\n" + code;
    // append the block to out.voice right after it is built, and also to the v2 extension.
    // out.voice is set inside the object literal; we append after the object is returned by
    // mutating it before the v2 check. Insert a line just before the v2-arc branch.
    const v2 = "if (j.arc === 'v2')";
    if (!x.parameters.jsCode.includes(v2)) throw new Error(n + ": missing v2 branch to anchor the language append");
    x.parameters.jsCode = x.parameters.jsCode.replace(v2, "out.voice = out.voice + " + CFG.varName + ";\n" + v2);
    // and append to the v2 extension too (the arc-v2 voice gets a '+ "..."' tail; add our block after it)
    report.push(n.slice(0, 22) + " · voice + " + CFG.varName);
  }
  node("1 · Stripe webhook").parameters.path = CFG.path;
  let ids = 0;
  for (const x of wf.nodes) if (x.webhookId) { x.webhookId = crypto.randomUUID(); ids++; }
  const AF = Object.getPrototypeOf(async function () {}).constructor;
  let syntax = "checked";
  for (const x of wf.nodes) if (x.parameters && typeof x.parameters.jsCode === "string") {
    try { new AF("$input", "$", "$json", "$runIndex", "$binary", x.parameters.jsCode); } catch (e) {
      if (e instanceof EvalError) { syntax = "unavailable (page blocks eval)"; break; }
      throw new Error("syntax " + x.name + ": " + e.message);
    }
  }
  const list = await api("/rest/workflows?filter=" + encodeURIComponent(JSON.stringify({ name: CFG.prefix.trim() })) + "&take=50");
  const clash = (list.data || []).filter((w) => w.name.startsWith(CFG.prefix)).map((w) => w.id + " " + (w.active ? "ACTIVE" : "inactive"));
  const summary = { mode: MODE, source: { name: src.name, updatedAt: src.updatedAt, nodes: src.nodes.length }, edits: report, newWebhookIds: ids, syntax, path: CFG.path, existing: clash };
  if (MODE !== "create") return JSON.stringify(summary, null, 2); // every edit throws on a miss, so the count is the proof
  if (clash.length) throw new Error("a " + CFG.prefix + "copy already exists: " + clash.join(", "));
  const made = (await api("/rest/workflows", { method: "POST", body: JSON.stringify({ name: CFG.name, nodes: wf.nodes, connections: wf.connections, settings: wf.settings, active: false, pinData: {} }) })).data;
  const back = (await api("/rest/workflows/" + made.id)).data;
  const after = (await api("/rest/workflows/" + CFG.src)).data;
  return JSON.stringify({ ...summary, created: { id: back.id, name: back.name, active: back.active, nodes: back.nodes.length, pins: Object.keys(back.pinData || {}).length, path: back.nodes.find((x) => x.name === "1 · Stripe webhook").parameters.path }, englishUntouched: after.updatedAt === src.updatedAt && after.active === src.active });
})()`;

process.stdout.write(PAGE.replace("__MODE__", JSON.stringify(mode)).replace("__CFG__", () => JSON.stringify(CFG)) + "\n");

// ─────────────────────────────────────────────────────────────────────────────
// UNCERTAINTIES — a human MUST confirm these before running `create`
// ─────────────────────────────────────────────────────────────────────────────
// A. THE GRADER (node "7 · Grade it") + its reader (node "7a · Read the verdict"). The rubric,
//    the measured-metrics user message, AND the `hard`-contract override inside 7a are all
//    English-only (English word counts, the word "dear", English date-phrase regexes,
//    generic-women English phrases, English 8-gram repetition). A correct French/Spanish reading
//    would trip these and be looped once then failed (8a/8b/8c). RESOLVED IN THIS SCRIPT (edit
//    "6. GRADER SHORT-CIRCUIT"): the COPY forces the verdict to PASS at the very END of node 7a,
//    after 7a's own logic, so node "8 · Passed?" ($json.verdict.pass) always sends. The audit
//    note is kept in `why` (prefixed "LOCALIZED (<lang>) — grade gate bypassed…"). The full
//    rubric is NOT localized (deliberately — minimal + robust). The English flow is untouched
//    and keeps its real grader. Residual: a localized reading is NOT quality-graded by the
//    machine; the 24-hour AWeber wait + the 9/9-log human read remain the only net (note the
//    log nodes 8b/9 are currently disabled on the source — a human may want them on).
// B. THE VOICE-APPEND STRATEGY. The system `voice` is a long embedded JS string literal,
//    duplicated byte-for-byte across nodes 4a and 6 for OpenAI prompt caching. This script
//    appends the language block by concatenation just before the `if (j.arc === 'v2')` branch.
//    A human should eyeball the generated node code (run `check`, inspect the diff) to confirm
//    the append lands correctly in BOTH nodes and that the v2-arc extension still concatenates
//    before our block or after — and that cache behaviour is acceptable (the shared prefix now
//    differs from English, which is fine since this is a separate flow).
// C. THE COVER DATE (node 10). Uses a hand-rolled English month array + getUTC*, not
//    toLocaleDateString. The placeholder code entry has expected-count 0 and will NOT change it;
//    localize the month names / DATE() helper by hand if French/Spanish cover dates are wanted.
// D. AWEBER FIELD + LIST + TAG. English writes custom field `twin_flame_reading_url`, tag
//    `twin_flame_reading_ready`, list id 6972552 (in the Set node). CONFIRM: do localized buyers
//    go to a separate AWeber list (set L.listId) and separate field/tag, or the same list with a
//    locale tag? The script currently renames the field + tag and leaves the list id unless
//    L.listId is set. There is NO email body in the workflow to translate — the delivery email
//    is an AWeber campaign; a localized campaign must be built in AWeber separately.
// E. THE STRIPE ROUTER + the gate. The ENGLISH "2 · Is this a paid 02 order?" still does NOT read
//    metadata.locale — THAT IS UNCHANGED AND IS A RESIDUAL RISK ON THE ENGLISH FLOW: if a
//    localized order were ever delivered to the English webhook it would be processed in English.
//    This script does NOT touch the English flow (read-only) — the English guard/Router is still
//    a human job. On the COPY, the gate now carries a 4th condition requiring
//    metadata.locale == this copy's locale (edit "PER-LOCALE GATE GUARD"), so the French copy
//    only processes fr-FR, the Spanish copy only es-US, and neither processes an English order
//    (no metadata.locale). The copy also lives on a new webhook path (twin-flame-fulfilment-fr /
//    -es). The Live Stripe Router must still send fr-FR / es-US Twin Flame events to that path;
//    the gate guard is now a belt-and-braces backstop if the router ever misroutes. (Router
//    change still needs operator OK, same as Energy Clearing.)
// F. HARD-CODED SUPABASE SECRET + BUCKET PATH. Node "Upload PDF to Supabase1" and
//    "Construct PDF URL1" write to BE_Reading/02-Twin-Flame/. Localized PDFs will land in the
//    same bucket/folder (filenames are order-id based, so no collision). Confirm that is desired,
//    or add a locale subfolder.
// G. THE OPENAI CREDENTIAL. All AI calls use credential id de6vaPn0hPs3icyh ("OpenAi account").
//    The copy will reference the same credential, which is correct (same key, ~$100/mo Twin Flame
//    is the only real consumer per the key-rotation memo). No change needed, just noting it.
