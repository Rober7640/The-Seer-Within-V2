// The PDF page. PDFShift takes one HTML string; the card pictures come from the reading's own card list.
// The twelve-card page prints the old sentence, so reading-format.mjs puts it after the three scenes.
// It draws block kinds and knows nothing about how a reading file is written (that is reading-format.mjs).
// Plain print CSS and no scripts, so a local Chromium and PDFShift lay it out the same way.
const j = $input.first().json;
const S3 = '__S3__';
const NAMES = __CARD_NAMES__;
const ANSWER = __ANSWER__;
const hold = (why) => { throw new Error(`HOLD ${j.order_id} — ${why}`); };
if (j.bump && !ANSWER) hold('she bought The Answer and its page is not in this build');

// Straight quotes become book quotes. Looks back past any * so "*word*" still opens and closes the right way.
const curl = (t) => { let out = '';
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (c === "'") { out += '’'; continue; }
    if (c !== '"') { out += c; continue; }
    let k = i - 1; while (k >= 0 && t[k] === '*') k--;
    out += k < 0 || /[\s(\[\u2014\u201C-]/.test(t[k]) ? '“' : '”';
  } return out; };
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const saidWords = j.said.split(' ');
const inline = (t) => esc(curl(t)).replace(/⟨([^⟩]+)⟩/g, '<strong class="word">$1</strong>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>')
  // "Plus-One" and "Anne-Marie" never break across two lines.
  .replace(/(?<![\p{L}\p{M}-])\p{Lu}[\p{L}\p{M}’]*(?:-[\p{L}\p{M}’]+)+/gu, (w) => (w.length <= 22 ? `<span class="nb">${w}</span>` : w));
const count = (t) => t.split(/\s+/).filter(Boolean).length;

const cardHead = (b) => `<div class="card"><img src="${S3}${j.cards[b.n]}.jpg" alt="${esc(NAMES[j.cards[b.n]])}"><div><p class="which">${inline(b.label)}</p><p class="q">${inline(b.question)}</p><p class="a">${inline(b.answer)}</p></div></div>`;
// stick = never parted from what comes after it.
const block = (b) => { const p = (cls, body, words, stick) => ({ kind: b.kind, words, stick, html: `<p${cls ? ` class="${cls}"` : ''}>${body}</p>` });
  if (b.kind === 'card') return { kind: 'card', words: 85, stick: true, html: cardHead(b) };
  if (b.kind === 'sub') return { kind: 'sub', words: 25, stick: true, html: `<h3>${inline(b.text)}</h3>` };
  if (b.kind === 'list') return { kind: 'list', words: count(b.items.join(' ')), html: `<ul>${b.items.map((x) => `<li>${inline(x)}</li>`).join('')}</ul>` };
  if (b.kind === 'old' || b.kind === 'new') return p(b.kind, esc(curl(b.text)), 45);
  if (b.kind === 'signed') return p('signed', inline(b.text), 25);
  if (b.kind === 'name') return p('hername', inline(b.text), 30, true);
  if (b.kind === 'ask') return p('q', inline(b.text), 25, true);
  if (b.kind === 'answer') return p('a', inline(b.text), 25, true);
  return p(count(b.text) < 50 ? 'short' : '', inline(b.text), count(b.text), /:$/.test(b.text)); };
const keep = (bs) => ({ kind: 'keep', words: bs.reduce((a, b) => a + b.words, 0), html: `<div class="keep">${bs.map((b) => b.html).join('')}</div>` });

const render = (s) => {
  let b = s.blocks.map(block);
  if (s.title) b.unshift({ words: 40, stick: true, html: `<h2>${inline(s.title)}</h2>` });
  // A very short last line of a card ("Bright. For about a second...") stays with the paragraph before it.
  for (let k = b.length - 1; k > 0; k--) if (b[k].kind === 'p' && b[k].words < 26 && (!b[k + 1] || ['card', 'sub'].includes(b[k + 1].kind)) && b[k - 1].kind === 'p') b[k - 1].stick = true;
  // A list stays with the line that introduces it; a heading stays with its answer and the first words under it.
  for (let k = b.length - 1; k > 0; k--) if (b[k].kind === 'list') b[k - 1].stick = true;
  for (let k = b.length - 2; k >= 0; k--) if (b[k].stick) { const next = b[k + 1]; b.splice(k, 2, keep([b[k], next])); }
  // A page break follows this section, so its last lines are kept together and never sit alone on a page.
  if (s.keepEnd) { const tail = []; let n = 0;
    while (b.length > 1 && n < 165) { const x = b.pop(); n += x.words; tail.unshift(x); }
    b.push(keep(tail)); }
  return `<section${s.newPage ? ' class="fresh"' : ''}>${b.map((x) => x.html).join('')}</section>${s.after === 'cards' ? cardsPage() : ''}`;
};

const cardsPage = () => {
  const w = saidWords.slice(); w[0] = '"' + w[0]; w[11] += '"';
  const cell = (card, n) => `<div class="cell"><img src="${S3}${card}.jpg" alt="${esc(NAMES[card])}"><span>${esc(curl(w[n]))}</span></div>`;
  return `<div class="spread"><p class="label">What was said</p>
    <div class="grid">${j.cards.slice(0, 6).map((c, n) => cell(c, n)).join('')}</div>
    <div class="grid">${j.cards.slice(6).map((c, n) => cell(c, n + 6)).join('')}</div>
    <div class="turn"></div><p class="label">The twelve that replace it</p>
    <p class="big">${esc(curl('"' + j.replacement + '"'))}</p></div>`; };

if (!j.sections.length || j.sections.some((s) => !s.blocks.length)) hold('a section of the reading is empty');
const body = j.sections.map(render).join('\n');
const len = j.birth_name.length;
const size = len <= 20 ? 'n1' : len <= 32 ? 'n2' : len <= 60 ? 'n3' : 'n4';

const html = `<!DOCTYPE html><html lang="en-US"><head><meta charset="utf-8"><title>The Twelve Words</title><style>
__FONTS__
  /* Side margins are padding, not @page margin: a full-width cover beside narrower pages makes Chrome shrink every page. */
  @page { size: Letter; margin: .85in 0 .95in; @bottom-center { content: counter(page); font-family: Newsreader, Georgia, serif; font-size: 11pt; color: #4A5261; } }
  @page cover { margin: 0; @bottom-center { content: none; } }
  @page spread { margin: .9in 0 .9in; }
  .inner { padding: 0 1.08in; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: Newsreader, Georgia, 'Times New Roman', serif; font-size: 13.5pt; line-height: 1.52; color: #22262D; }
  p { margin: 0 0 10.5pt; orphans: 2; widows: 2; }
  .keep, ul, li, .short { page-break-inside: avoid; break-inside: avoid; }
  em { font-style: italic; } strong { font-weight: 600; color: #1C2B4A; }

  .cover { page: cover; width: 8.5in; height: 10.99in; overflow: hidden; background: #DCE3EC; padding: .9in 0 0; text-align: center; page-break-after: always; break-after: page; color: #1C2B4A; }
  .cover h1 { font-family: 'Newsreader Display', Newsreader, Georgia, serif; font-weight: 400; font-size: 50pt; line-height: 1.05; letter-spacing: -.01em; margin: 0 0 .5in; }
  .sheet { width: 6in; height: 7.6in; margin: 0 auto; background: #FFF; border: .75pt solid #A9B5C6; padding: .8in .6in 0; }
  .sheet .for { font-style: italic; font-size: 15pt; margin: 0 0 8pt; color: #4A5261; }
  .sheet .name { font-family: 'Newsreader Display', Newsreader, Georgia, serif; line-height: 1.14; margin: 0 0 9pt; overflow-wrap: anywhere; }
  .n1 { font-size: 35pt; } .n2 { font-size: 28pt; } .n3 { font-size: 22pt; } .n4 { font-size: 15pt; }
  .sheet .born { font-size: 15pt; margin: 0 0 .5in; color: #4A5261; }
  .lines { width: 4.2in; margin: 0 auto; font-size: 0; }
  .lines i { display: inline-block; width: 1.05in; height: .84in; margin: 0 .17in; border-bottom: 1.2pt solid #1C2B4A; }

  section { margin: 0 0 25pt; }
  h2 { font-family: 'Newsreader Display', Newsreader, Georgia, serif; font-weight: 400; font-size: 27pt; line-height: 1.12; color: #1C2B4A; margin: 0 0 15pt; padding: 0 0 11pt; text-wrap: balance; position: relative; page-break-after: avoid; break-after: avoid; }
  h2:after { content: ''; position: absolute; left: 0; bottom: 0; width: .8in; border-bottom: 1.4pt solid #1C2B4A; }
  .nb { white-space: nowrap; }
  .fresh { page-break-before: always; break-before: page; }
  h3 { font-family: 'Newsreader Display', Newsreader, Georgia, serif; font-weight: 400; font-style: italic; font-size: 21pt; line-height: 1.15; color: #1C2B4A; margin: 25pt 0 13pt; page-break-after: avoid; break-after: avoid; }
  h2 + h3, h2 + .keep > h3:first-child { margin-top: 4pt; }
  .hername { font-family: 'Newsreader Display', Newsreader, Georgia, serif; font-size: 30pt; line-height: 1.1; color: #1C2B4A; margin: 0 0 13pt; overflow-wrap: anywhere; }
  /* A card: its picture, the question she'll look for, and the answer beside a rule. The text runs full width underneath. */
  .card { display: flex; align-items: flex-start; margin: 22pt 0 12pt; page-break-inside: avoid; break-inside: avoid; page-break-after: avoid; break-after: avoid; }
  h3 + .keep > .card, h3 + .card { margin-top: 0; }
  .card img { flex: none; display: block; width: 1.02in; height: 1.749in; margin: 0 .24in 0 0; border: .75pt solid #4A5261; border-radius: 6pt; font-size: 9pt; }
  .card > div { flex: 1; min-width: 0; }
  .which { font-size: 12.5pt; line-height: 1.3; margin: 0 0 3pt; color: #4A5261; }
  .q { font-family: 'Newsreader Display', Newsreader, Georgia, serif; font-size: 22pt; line-height: 1.14; color: #1C2B4A; margin: 0 0 9pt; text-wrap: balance; }
  .a { font-weight: 600; font-size: 14.5pt; line-height: 1.36; color: #1C2B4A; margin: 0 0 12pt; padding: 0 0 1pt .15in; border-left: 2.2pt solid #1C2B4A; }
  .card .a { margin-bottom: 0; }
  .keep > .q { margin-top: 20pt; }
  /* The word that comes out: boxed, so she can find all twelve by leafing through. */
  .word { display: inline-block; font-size: 16pt; line-height: 1; padding: 4.5pt 7pt 1.5pt; margin: 0 2pt 0 0; border: 1.2pt solid #1C2B4A; white-space: nowrap; }
  ul { list-style: none; margin: 0 0 11pt; padding: 0; }
  li { position: relative; padding-left: .32in; margin: 0 0 6pt; }
  li:before { content: ''; position: absolute; left: 0; top: .72em; width: .17in; border-top: 1.3pt solid #1C2B4A; }
  .old, .new { font-family: 'Newsreader Display', Newsreader, Georgia, serif; text-align: center; line-height: 1.2; page-break-inside: avoid; break-inside: avoid; color: #1C2B4A; text-wrap: balance; }
  .old { font-size: 20pt; font-style: italic; margin: 4pt .3in 17pt; color: #4A5261; }
  .new { font-size: 25pt; margin: 16pt .1in 19pt; }
  .signed { font-family: 'Newsreader Display', Newsreader, Georgia, serif; font-style: italic; font-size: 32pt; line-height: 1.1; color: #1C2B4A; margin: 2pt 0 0; }

  .spread { page: spread; margin: 0 -.5in; page-break-before: always; break-before: page; page-break-after: always; break-after: page; page-break-inside: avoid; break-inside: avoid; text-align: center; color: #1C2B4A; }
  .label { font-style: italic; font-size: 15pt; margin: 0 0 12pt; color: #4A5261; }
  .grid { display: flex; justify-content: space-between; margin: 0 0 21pt; }
  .cell { width: 1.13in; }
  .cell img { display: block; width: 1.13in; height: 1.937in; border: .75pt solid #4A5261; border-radius: 6.5pt; /* the scans have black corners */ font-size: 9pt; }
  .cell span { display: block; margin: 7pt -.12in 0; font-size: 16.5pt; font-weight: 600; line-height: 1.15; white-space: nowrap; }
  .turn { width: .8in; border-top: 1.4pt solid #1C2B4A; margin: 24pt auto 20pt; }
  .big { font-family: 'Newsreader Display', Newsreader, Georgia, serif; font-size: 40pt; line-height: 1.12; letter-spacing: -.005em; margin: 0 .25in; text-wrap: balance; }

  .answer { page-break-before: always; break-before: page; page-break-inside: avoid; break-inside: avoid; }
  .answer ol { margin: 2pt 0 12pt; padding: 0 0 0 .3in; } .answer li { padding: 0 0 0 .06in; margin: 0 0 7pt; } .answer li:before { content: none; }
</style></head><body>
<div class="cover"><h1>The Twelve Words</h1><div class="sheet"><p class="for">A reading for</p><p class="name ${size}">${esc(curl(j.birth_name))}</p><p class="born">born ${esc(j.dob_text)}</p><div class="lines">${'<i></i>'.repeat(12)}</div></div></div>
<div class="inner">
${body}
${j.bump ? `<div class="answer">${ANSWER}</div>` : ''}
</div></body></html>`;
return [{ json: { order_id: j.order_id, email: j.email, paid_at: j.paid_at, bump: j.bump, mail_nth: j.mail_nth, birth_name: j.birth_name, first_name: j.first_name,
  html, pdfFileName: `${j.order_id}.pdf` } }];
