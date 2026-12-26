/** ⭐ THE ONE PLACE THAT KNOWS HOW A READING FILE IS LAID OUT (14-P8-reading-NN.md, guide 14-P7-shape.md). ⭐
 *  If the readings get a new structure, change THIS file. Everything after it (nodes/assemble.js, nodes/html.js, the
 *  checks) only sees what parseReading() returns:
 *
 *    { cards: [12 card keys], said, replacement,
 *      sections: [{ title: '' | text, newPage?, after?: 'cards', keepEnd?, blocks: [{ kind, text } | list | card] }] }
 *
 *  kinds: name (her first name alone on the first line; left out when there isn't one) · p · sub (a light heading) ·
 *         card { n, card, label, question, answer } · ask / answer (a question and its bold answer outside the cards) ·
 *         list { items } (stays with the block before it) · old / new (the two sentences) · signed (the signature)
 *  newPage = starts a page. after 'cards' = the twelve-card page comes after this section.
 *  keepEnd = its last lines never sit alone on a page.
 *  Inside a text: **bold**, *italic*, ⟨Leave.⟩ = the word a card gave up, ⟦EXPRESSION A⟧ = a passage goes here,
 *  {{FIRST_NAME}} {{BIRTH_NAME}} {{DOB}}.  Except on the first line, a first name is always ", {{FIRST_NAME}}".
 *
 *  ⛔ The twelve-card page shows the old sentence AND the new one, so it goes after "The words that replace it".
 */
export const SOCKETS = ['EXPRESSION A', 'SOUL URGE A', 'EXPRESSION B', 'SOUL URGE B'];
export const WORDS_SECTION = 'The Twelve Words', CLOSE = 'Before I Put the Cards Away';
export const SUBS = { cards: ['How the words got in', 'Why it was said', "What they've stood in front of", 'How they lose their hold'],
  words: ['What was said', 'Why it was said', 'The words that replace it'] };
const need = (ok, why) => { if (!ok) throw new Error(why); };
const norm = (s) => s.toLowerCase().replace(/[^a-z']/g, '');
const same = (a, b) => a.join('|') === b.join('|');

export function parseReading(raw, file, cardsOf) {
  let md = raw;
  for (const s of SOCKETS) {
    const re = new RegExp(`<!-- ${s} -->\\n[\\s\\S]*?\\n<!-- /${s} -->`, 'g');
    need((md.match(re) || []).length === 1, `${file}: socket ${s} must be there exactly once`);
    md = md.replace(re, `⟦${s}⟧`);
  }
  md = md.replace(/<!--[\s\S]*?-->/g, '').trim();
  const quotes = [...md.matchAll(/^> \*\*"([^"]+)"\*\*$/gm)].map((m) => m[1]);
  need(quotes.length === 2, `${file}: needs exactly two quoted sentences, has ${quotes.length}`);
  const [said, replacement] = quotes, words = said.split(' ');
  const [front, ...rest] = md.split(/^## /m);
  const cover = front.match(/^# The Twelve Words\n+\*A reading for \{\{BIRTH_NAME\}\}, born \{\{DOB\}\}\*\n+/);
  need(cover, `${file}: no title and "A reading for" line`);   // these two are the cover
  need(same(rest.map((s) => s.split('\n')[0].trim()), [WORDS_SECTION, CLOSE]), `${file}: needs "${WORDS_SECTION}", then "${CLOSE}"`);

  let quoted = 0; const cards = [], out = [];
  const blocksOf = (text, where) => { let card = 0;
    const chunks = text.trim().split(/\n\s*\n/).map((c) => c.trim()), blocks = [];
    for (let k = 0; k < chunks.length; k++) { const t = chunks[k], bold = t.match(/^\*\*([^*]+)\*\*$/)?.[1];
      const head = bold?.match(/^Card (\d+), ([^:]+): (.+\?)$/);
      if (head) { card = +head[1]; const answer = chunks[++k]?.match(/^\*\*([^*]+)\*\*$/)?.[1];
        need(where === 'cards' && card === cards.length + 1, `${file}: "${bold}" is out of place`);
        need(answer, `${file}: card ${card} has no bold answer under its question`);
        cards.push(head[2]);
        blocks.push({ kind: 'card', n: card - 1, label: `Card ${card}, ${head[2]}`, question: head[3], answer }); continue; }
      if (t.startsWith('### ')) { blocks.push({ kind: 'sub', text: t.slice(4).trim() }); continue; }
      if (t.startsWith('> ')) { blocks.push({ kind: quoted++ ? 'new' : 'old', text: t.replace(/^> \*\*|\*\*$/g, '') }); continue; }
      if (t.startsWith('- ')) { blocks.push({ kind: 'list', items: t.split('\n').map((l) => l.replace(/^- /, '')) }); continue; }
      if (where === 'cards' && !k) { need(t === '{{FIRST_NAME}},', `${file}: the first line must be her first name alone`); blocks.push({ kind: 'name', text: t }); continue; }
      if (where === 'close' && k === chunks.length - 1) { blocks.push({ kind: 'signed', text: t }); continue; }
      if (where === 'close' && bold) { blocks.push({ kind: bold.endsWith('?') ? 'ask' : 'answer', text: bold }); continue; }
      blocks.push({ kind: 'p', text: t.replace(/\n/g, ' ').replace(/\*\*([^*]+)\*\*/g, (all, s) => {
        if (!card || out[card - 1] || norm(s) !== norm(words[card - 1])) return all;
        out[card - 1] = s; return `⟨${s}⟩`; }) });
    }
    return blocks; };
  const body = (s) => s.slice(s.indexOf('\n'));
  const sections = [
    { title: '', keepEnd: true, blocks: blocksOf(front.slice(cover[0].length), 'cards') },
    { title: WORDS_SECTION, newPage: true, after: 'cards', keepEnd: true, blocks: blocksOf(body(rest[0]), 'words') },
    { title: CLOSE, keepEnd: true, blocks: blocksOf(body(rest[1]), 'close') }];
  need(cards.length === 12, `${file}: ${cards.length} card headings`);
  for (let i = 0; i < 12; i++) need(out[i], `${file}: card ${i + 1} doesn't give up its word, "${words[i]}", in bold`);
  const subs = (s) => s.blocks.filter((b) => b.kind === 'sub').map((b) => b.text);
  need(same(subs(sections[0]), SUBS.cards) && same(subs(sections[1]), SUBS.words), `${file}: the light headings differ from the guide`);
  need(same(sections[1].blocks.filter((b) => ['sub', 'old', 'new'].includes(b.kind)).map((b) => b.kind), ['sub', 'old', 'sub', 'sub', 'new']), `${file}: each sentence must be set apart under its own heading`);
  return { cards: cardsOf(cards.map((c) => c.replace(/^the /, '')).join(', '), file), said, replacement, sections };
}
/** Every piece of text in a parsed reading, in order. */
export const textsOf = (r) => r.sections.flatMap((s) => [s.title, ...s.blocks.flatMap((b) => (b.kind === 'card' ? [b.label, b.question, b.answer] : b.items || [b.text]))]);
