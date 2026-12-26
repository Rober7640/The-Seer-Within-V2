// Her reading: the fixed text for her Life Path, with four passages picked by her birth name. No model.
// ⛔ HOLD, never guess. ⛔ No colons in errors.
const j = $input.first().json;
const READINGS = __READINGS__;
const BANK = __BANK__;
const MATCH = __MATCH__;
const AGAIN = __AGAIN__;
const { lp, ex, su } = j.numbers;
const hold = (why) => { throw new Error(`HOLD ${j.order_id} — ${why}`); };
let r = READINGS[lp];
if (!r) hold('the reading for this birth date is not in this build yet. Finish it, rebuild the flow, then start her order again');
if (!BANK[ex] || !BANK[su]) hold('no passages for this birth name');
// Her second or third reading: a new opening (14-P8-again.md), and three lines swapped in the usual one.
const again = j.nth > 1 ? AGAIN[j.nth] : null;
if (j.nth > 1 && !again) hold('no opening for this many readings');
if (again) {
  let swapped = 0;
  const swap = (t) => { for (const k of ['paper', 'first', 'look']) if (t.includes(AGAIN.usual[k])) { swapped++; t = t.replace(AGAIN.usual[k], () => again[k]); } return t; };
  const [open, ...rest] = r.sections, at = open.blocks[0].kind === 'name' ? 1 : 0;
  const blocks = open.blocks.map((b) => (b.kind === 'p' ? { ...b, text: swap(b.text) } : b));
  if (swapped !== 3) hold('the opening lines to swap for a repeat order were not found');
  blocks.splice(at, 0, ...again.welcome.map((text) => ({ kind: 'p', text })));
  r = { ...r, sections: [{ ...open, blocks }, ...rest] };
}
// When two of her numbers match, one line goes in front of the passage, in the same paragraph (14-P4-passages.md).
const lineA = !again && lp === ex ? MATCH.lp_ex + ' ' : '';
const lineS = again ? '' : lp === ex && ex === su ? MATCH.all + ' ' : lp === su ? MATCH.lp_su + ' ' : ex === su ? MATCH.ex_su + ' ' : '';
const put = { 'EXPRESSION A': lineA + BANK[ex]['EXPRESSION A'], 'SOUL URGE A': lineS + BANK[su]['SOUL URGE A'],
              'EXPRESSION B': BANK[ex]['EXPRESSION B'], 'SOUL URGE B': BANK[su]['SOUL URGE B'] };
const fill = (t) => {
  for (const [k, v] of Object.entries(put)) t = t.split(`⟦${k}⟧`).join(v);
  if (j.first_name) t = t.split('{{FIRST_NAME}}').join(j.first_name);
  // No first name: every use inside the text is ", Name", so the sentence closes up over it. Her line at the top is left out below.
  else t = t.replace(/, \{\{FIRST_NAME\}\}, than\b/g, ' than').split(', {{FIRST_NAME}}').join('');
  return t.split('{{BIRTH_NAME}}').join(j.birth_name).split('{{DOB}}').join(j.dob_text);
};
const fillAll = (b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, typeof v === 'string' ? fill(v) : Array.isArray(v) ? v.map(fill) : v]));
const sections = r.sections.map((s) => ({ ...s, title: fill(s.title), blocks: s.blocks.filter((b) => b.kind !== 'name' || j.first_name).map(fillAll) }));
// Last guards: nothing unfilled, no comment or tag, all four passages in, both sentences there word for word.
const texts = sections.flatMap((s) => [s.title, ...s.blocks.flatMap((b) => (b.kind === 'card' ? [b.label, b.question, b.answer] : b.items || [b.text]))]), all = texts.join('\n');
const left = all.match(/\{\{[^}]*\}\}|⟦[^⟧]*⟧|<!--|-->|undefined/g);
if (left) hold(`unfilled spot(s) left in the reading ${[...new Set(left)].join(' ')}`);
if (Object.values(put).some((v) => !all.includes(j.first_name ? v.split('{{FIRST_NAME}}').join(j.first_name) : v.split(', {{FIRST_NAME}}').join('')))) hold('one of her four passages is missing from the reading');
if (!texts.includes(`"${r.said}"`) || !texts.includes(`"${r.replacement}"`)) hold('one of the two sentences is missing from the reading');
return [{ json: { ...j, sections, cards: r.cards, said: r.said, replacement: r.replacement } }];
