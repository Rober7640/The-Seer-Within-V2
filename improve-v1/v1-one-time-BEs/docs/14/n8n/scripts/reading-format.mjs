/** ⭐ THE ONE PLACE THAT KNOWS HOW A READING FILE IS LAID OUT. ⭐
 *  If the readings get a new structure (a contents list, one question per card …), change THIS file. Everything after it
 *  (nodes/assemble.js, nodes/html.js, the checks) only sees what parseReading() returns:
 *
 *    { cards: [12 card keys], said, replacement,
 *      sections: [{ title, after?: 'cards', keepEnd?: true, blocks: [{ kind, text } | { kind: 'list', items }] }] }
 *
 *  kinds: p · practice (never split) · list (stays with the block before it) · old / new (the two sentences) ·
 *         sofar (the line so far) · signed (the signature)
 *  after 'cards' = the twelve-card page comes after this section. keepEnd = its last lines never sit alone on a page.
 *  Inside a text: **bold**, *italic*, ⟨Leave.⟩ = a word a card brought, ⟦EXPRESSION A⟧ = a passage goes here,
 *  {{FIRST_NAME}} {{BIRTH_NAME}} {{DOB}}.  A first name is always ", {{FIRST_NAME}}" in a sentence, or "Dear {{FIRST_NAME}},".
 */
export const SOCKETS = ['EXPRESSION A', 'SOUL URGE A', 'EXPRESSION B', 'SOUL URGE B'];
const WORDS_SECTION = 'The Twelve Words', PRACTICES = 'For the Next Thirty Days';
const need = (ok, why) => { if (!ok) throw new Error(why); };
const norm = (s) => s.toLowerCase().replace(/[^a-z']/g, '');

export function parseReading(raw, file, cardsOf) {
  const cards = cardsOf(raw.match(/^Cards in order: ([^.]+)\./m)?.[1] || '', file);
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
  let next = 0, q = 0;                 // the card words are matched in order against the sentence
  const mark = (t) => t.replace(/\*\*([^*]+)\*\*/g, (all, s) => (next < 12 && norm(s) === norm(words[next]) ? (next++, `⟨${s}⟩`) : all));
  const [front, ...rest] = md.split(/^## /m);
  need(front.includes('# The Twelve Words'), `${file}: no title`);   // the title and the italic line under it are the cover
  const sections = rest.map((s, i) => {
    const at = s.indexOf('\n'), title = s.slice(0, at).trim(), chunks = s.slice(at).trim().split(/\n\s*\n/), last = i === rest.length - 1;
    const blocks = chunks.map((c, k) => { const t = c.trim();
      if (t.startsWith('> ')) return { kind: q++ ? 'new' : 'old', text: t.replace(/^> \*\*|\*\*$/g, '') };
      if (t.startsWith('- ')) return { kind: 'list', items: t.split('\n').map((l) => mark(l.replace(/^- /, ''))) };
      if (last && k === chunks.length - 1) return { kind: 'signed', text: t };
      if (/^\*[^*]+\*$/.test(t)) return { kind: 'sofar', text: t };
      return { kind: title === PRACTICES ? 'practice' : 'p', text: mark(t.replace(/\n/g, ' ')) }; });
    return { title, ...(title === WORDS_SECTION ? { after: 'cards' } : {}), ...(title === WORDS_SECTION || last ? { keepEnd: true } : {}), blocks };
  });
  need(next === 12, `${file}: only ${next} of the twelve card words found in order (next would be "${words[next]}")`);
  need(sections.filter((s) => s.after === 'cards').length === 1, `${file}: needs one "${WORDS_SECTION}" section`);
  return { cards, said, replacement, sections };
}
/** Every piece of text in a parsed reading, in order. */
export const textsOf = (r) => r.sections.flatMap((s) => [s.title, ...s.blocks.flatMap((b) => b.items || [b.text])]);
