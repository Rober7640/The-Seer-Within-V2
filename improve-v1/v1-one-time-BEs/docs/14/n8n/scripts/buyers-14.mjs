/** Made-up buyers only. Picks names and dates so that every reading, passage and match case turns up. */
import { NUMBERS } from './lib-14.mjs';
const FIRST = ['Carol', 'Peggy', 'Brenda', 'Donna', 'Sharon', 'Judith', 'Gail', 'Rhonda', 'Marsha', 'Linda', 'Wanda', 'Sandra', 'Cheryl', 'Norma', 'Joyce', 'Bonnie', 'Karen', 'Debra', 'Diane', 'Vicki', 'Lorna', 'Irene', 'Paula', 'Yvonne'];
const MID = ['', 'Ann', 'Mae', 'Sue', 'Lynn', 'Rose', 'Beth', 'Jean', 'Louise', 'Fay', 'Marie', 'Eve', 'Joan', 'Kay', 'Opal', 'Ruth'];
const LAST = ['Testerly', 'Samplewood', 'Mockford', 'Fakenham', 'Trialson', 'Dummett', 'Specimen', 'Proofield'];
const NAMES = FIRST.flatMap((f, i) => MID.flatMap((m) => LAST.map((l) => [f, m, l].filter(Boolean).join(' '))));
const DATES = []; for (let i = 0; i < 6000; i++) { const d = new Date(Date.UTC(1938, 0, 1) + i * 5 * 864e5); if (d.getUTCFullYear() < 1985) DATES.push(d.toISOString().slice(0, 10)); }
export function buyers(details, ready = NUMBERS) {   // ready = the readings in the build; buyers of the others must HOLD
  const dob = {}; for (const d of DATES) { const { lp } = details({ name: 'Carol Testerly', dob: d }).numbers; (dob[lp] ||= []).push(d); }
  const byPair = {}; for (const n of NAMES) { const { ex, su } = details({ name: n, dob: '1955-03-10' }).numbers; (byPair[`${ex}/${su}`] ||= []).push(n); }
  const pick = (want) => { const k = Object.keys(byPair).filter((p) => want(...p.split('/'))); return k; };
  const list = []; let turn = 0;
  const add = (tag, lp, pair, extra = {}) => { const ns = byPair[pair]; const name = ns[turn % ns.length]; const ds = dob[lp]; list.push({ tag, name, dob: ds[(turn * 37) % ds.length], first: name.split(' ')[0], bump: turn % 3 === 0, want: { lp, pair }, ...extra }); turn++; };
  const seen = { ex: new Set(), su: new Set() };
  for (const lp of NUMBERS) {
    // no match, preferring passages not used yet
    const p = pick((e, s) => e !== s && e !== lp && s !== lp).sort((a, b) => score(b) - score(a))[0]; if (ready.includes(lp)) note(p); add('plain', lp, p);
    for (const [tag, want] of [['lp=ex', (e, s) => e === lp && s !== lp], ['lp=su', (e, s) => s === lp && e !== lp], ['ex=su', (e, s) => e === s && e !== lp], ['all', (e, s) => e === lp && s === lp]]) {
      const c = pick(want).sort((a, b) => score(b) - score(a))[0]; if (c) { if (ready.includes(lp)) note(c); add(tag, lp, c); } }
  }
  function score(p) { const [e, s] = p.split('/'); return (seen.ex.has(e) ? 0 : 1) + (seen.su.has(s) ? 0 : 1); }
  function note(p) { const [e, s] = p.split('/'); seen.ex.add(e); seen.su.add(s); }
  for (const e of NUMBERS) if (!seen.ex.has(e)) { const p = pick((x) => x === e)[0]; if (p) { note(p); add('passage', ready[0], p); } }
  for (const s of NUMBERS) if (!seen.su.has(s)) { const p = pick((_, x) => x === s)[0]; if (p) { note(p); add('passage', ready.at(-1), p); } }
  // no usable first name anywhere, once per reading
  for (const lp of NUMBERS) list.push({ tag: 'no first name', name: 'J. Testerly', dob: dob[lp][3], first: null, bump: false, noName: true });
  // awkward names
  for (const [name, first, call, printed] of [
    ["siobhán o'connell-testerly", 'siobhán', 'Siobhán', 'Siobhán O\'Connell-Testerly'], ['MARY ANN MCTESTER', 'MARY ANN', 'Mary Ann', 'Mary Ann McTester'],
    ['Mary Louise Mockford', 'Mary Jones', 'Mary', 'Mary Louise Mockford'], ['Anne-Marie Dubois Testerly', 'Anne-Marie', 'Anne-Marie', 'Anne-Marie Dubois Testerly'],
    ['Renée Zoë Fakenham', '', 'Renée', 'Renée Zoë Fakenham'], ['Peggy', 'Peggy', 'Peggy', 'Peggy'], ['Dolores Sample Jr', 'dolores', 'Dolores', 'Dolores Sample Jr'],
    ['J. Testerly Jr.', null, '', 'J. Testerly Jr.'], ['donna mockford iii', 'Donna', 'Donna', 'Donna Mockford III'], ['Maria de la Testa', 'Maria', 'Maria', 'Maria de la Testa'], ['Mrs. Joan Testerly', 'friend', 'Joan', 'Mrs. Joan Testerly'],
    ['  Carol   Mae\tTesterly ', 'carol@example.com', 'Carol', 'Carol Mae Testerly'], ['Carol *Mae* {{DOB}} <b>Testerly</b>', 'Carol <i>', 'Carol', 'Carol Mae DOB bTesterlyb'],
    ["D'Arcy Testerly", "D'ARCY", "D'Arcy", "D'Arcy Testerly"], ['Dr. Q. Testerly-Moe', null, '', 'Dr. Q. Testerly-Moe'],
    ["Maria-Guadalupe Concepción Alejandrina O'Shaughnessy de la Fuente y Testerly-Samplewood Mockford-Fakenham", 'maria-guadalupe', 'Maria-Guadalupe', "Maria-Guadalupe Concepción Alejandrina O'Shaughnessy de la Fuente y Testerly-Samplewood Mockford-Fakenham"],
    ['Bernadette Wilhelmina Featherstonehaugh', 'Bernadette', 'Bernadette', 'Bernadette Wilhelmina Featherstonehaugh'],
    ['Jean Best', 'Jean', 'Jean', 'Jean Best'], ['Lynn Byrd', 'Lynn', 'Lynn', 'Lynn Byrd'], ['BRYN WYNN', '', 'Bryn', 'Bryn Wynn'],
  ]) { const lp = ready[turn % ready.length]; list.push({ tag: 'awkward', name, dob: dob[lp][5], first, bump: turn % 2 === 0, call, printed }); turn++; }
  return list.map((b, i) => ({ ...b, id: `cs_test_14_buyer_${String(i + 1).padStart(3, '0')}` }));
}
