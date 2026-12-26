// Her reading: the fixed text for her Life Path, with four passages picked by her birth name. No model.
// ⛔ HOLD, never guess. ⛔ No colons in errors.
const j = $input.first().json;
const READINGS = __READINGS__;
const BANK = __BANK__;
const MATCH = __MATCH__;
const { lp, ex, su } = j.numbers;
const hold = (why) => { throw new Error(`HOLD ${j.order_id} — ${why}`); };
const r = READINGS[lp];
if (!r) hold(`no reading for this birth date (cleared so far ${Object.keys(READINGS).join(', ')})`);
if (!BANK[ex] || !BANK[su]) hold('no passages for this birth name');
// When two of her numbers match, one line goes in front of the passage, in the same paragraph (14-P4-passages.md).
const lineA = lp === ex ? MATCH.lp_ex + ' ' : '';
const lineS = lp === ex && ex === su ? MATCH.all + ' ' : lp === su ? MATCH.lp_su + ' ' : ex === su ? MATCH.ex_su + ' ' : '';
const put = { 'EXPRESSION A': lineA + BANK[ex]['EXPRESSION A'], 'SOUL URGE A': lineS + BANK[su]['SOUL URGE A'],
              'EXPRESSION B': BANK[ex]['EXPRESSION B'], 'SOUL URGE B': BANK[su]['SOUL URGE B'] };
const fill = (t) => {
  for (const [k, v] of Object.entries(put)) t = t.split(`⟦${k}⟧`).join(v);
  if (j.first_name) t = t.split('{{FIRST_NAME}}').join(j.first_name);
  else t = t.split('Dear {{FIRST_NAME}},').join('Dear friend,')
    // Every other use is ", Name" inside a sentence, so the sentence closes up over it.
    .replace(/, \{\{FIRST_NAME\}\}, than\b/g, ' than').split(', {{FIRST_NAME}}').join('');
  return t.split('{{BIRTH_NAME}}').join(j.birth_name).split('{{DOB}}').join(j.dob_text);
};
const sections = r.sections.map((s) => ({ ...s, title: fill(s.title),
  blocks: s.blocks.map((b) => (b.items ? { ...b, items: b.items.map(fill) } : { ...b, text: fill(b.text) })) }));
// Last guards: nothing unfilled, no comment or tag, all four passages in, both sentences there word for word.
const texts = sections.flatMap((s) => [s.title, ...s.blocks.flatMap((b) => b.items || [b.text])]), all = texts.join('\n');
const left = all.match(/\{\{[^}]*\}\}|⟦[^⟧]*⟧|<!--|-->|undefined/g);
if (left) hold(`unfilled spot(s) left in the reading ${[...new Set(left)].join(' ')}`);
if (Object.values(put).some((v) => !all.includes(j.first_name ? v.split('{{FIRST_NAME}}').join(j.first_name) : v.split(', {{FIRST_NAME}}').join('')))) hold('one of her four passages is missing from the reading');
if (!texts.includes(`"${r.said}"`) || !texts.includes(`"${r.replacement}"`)) hold('one of the two sentences is missing from the reading');
return [{ json: { ...j, sections, cards: r.cards, said: r.said, replacement: r.replacement } }];
