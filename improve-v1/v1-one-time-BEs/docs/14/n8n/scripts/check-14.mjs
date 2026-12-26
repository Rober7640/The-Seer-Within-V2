#!/usr/bin/env node
/** Everything that can be proven about 14's delivery flow without n8n. Free, local, made-up buyers only.
 *    npx tsx scripts/check-14.mjs [--no-name] [--final]
 *  --no-name also prints every sentence that loses her name. --final fails unless all twelve readings are in. */
import fs from 'fs';
import path from 'path';
import { buildLive, buildDrive, scenarios, DOB_OF, C, CRED, TEST_WF_ID } from './build-14.mjs';
import { DOCS, BUILD, NUMBERS, SOCKETS, againOpenings, LEAK, readings, rawReading, readingStatus, readyNumbers, DIGITS_OK, textsOf, passages, deliverySubject } from './lib-14.mjs';
import { pipeline, execute, load, LIVE, DRIVE } from './run-14.mjs';
import { buyers } from './buyers-14.mjs';
import { calculateLifePath, calculateExpression, calculateSoulUrge, letterSum, reduceNumber } from '../../../../../../server/lib/numerologyEngine.ts';
let bad = 0; const need = (ok, what) => { if (!ok) bad++; console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); };
const P = pipeline(), R = readings(), { bank, match } = passages(), live = load(LIVE), drive = load(DRIVE);
const READY = readyNumbers(), FINAL = process.argv.includes('--final');
// The engine's Soul Urge; only when that is 0 (no a, e, i, o or u) the Ys are added up instead, as 11 does.
const soulUrge = (name) => calculateSoulUrge(name) || reduceNumber(letterSum(name.toLowerCase().replace(/[^y]/g, ''), 'all'));
const by = Object.fromEntries(live.nodes.map((n) => [n.name, n]));
const plain = (h) => h.replace(/<style>[\s\S]*?<\/style>/, '').replace(/<title>.*?<\/title>/, '').replace(/<\/(p|h1|h2|h3|li|div)>/g, '\n').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/[“”]/g, '"').replace(/’/g, "'");

console.log('1. the numbers, against server/lib/numerologyEngine.ts');
{ let s = 14; const rnd = (n) => (s = (s * 1103515245 + 12345) & 0x7fffffff) % n;
  const bits = ['mary', 'ANN', "O'Brien", 'Siobhán', 'de la', 'Zoë', 'lynn', 'Byrd', 'Smith-Jones', 'JR', 'iii', 'Wyn', 'Ngô', 'Łucja', 'Q.', 'x', 'Beatrix', 'McKay', 'ELIZABETH', 'Gwyn', 'İpek', 'ß', 'Peggy', 'Ulla', 'Fitzgerald', "D’Arcy", 'Kay  ', 'Opal'];
  let n = 0, held = 0, wrong = 0, ys = 0; const seen = { lp: new Set(), ex: new Set(), su: new Set() };
  for (let i = 0; i < 20000; i++) {
    const name = Array.from({ length: 1 + rnd(5) }, () => (rnd(3) ? bits[rnd(bits.length)] : Array.from({ length: 1 + rnd(9) }, () => String.fromCharCode(97 + rnd(26))).join(''))).join(' ');
    const dob = new Date(Date.UTC(1920, 0, 1) + rnd(32000) * 864e5).toISOString().slice(0, 10);
    const want = { lp: calculateLifePath(dob), ex: calculateExpression(name), su: soulUrge(name) }; n++; if (!calculateSoulUrge(name) && want.su) ys++;
    try { const got = P.details({ name, dob }).numbers; if (JSON.stringify(got) !== JSON.stringify(want)) wrong++; else for (const k in want) seen[k].add(want[k]); }
    catch (e) { held++; if (want.ex && want.su) wrong++; }
  }
  need(!wrong, `${n} names and dates: same three numbers every time (${ys} with no a, e, i, o or u counted their Y; ${held} had nothing to read, and all of those HOLD)`);
  need(ys > 0 && held > 0 && NUMBERS.every((k) => String(calculateLifePath(DOB_OF[k])) === k), 'both of those cases turned up, and the test orders\' twelve dates are right');
  need(Object.values(seen).every((x) => x.size === 12), 'all twelve values turned up for each of the three'); }

console.log('2. made-up buyers through the flow\'s own nodes');
const list = buyers(P.details, READY), used = { lp: new Set(), a: new Set(), s: new Set(), m: {} };
{ const errs = [], err = (b, w) => errs.push(`${b.id} ${b.tag} "${b.name.slice(0, 30)}": ${w}`); let bumps = 0, noName = 0, waiting = 0, told = 0;
  for (const b of list) {
    // ⛔ a reading that isn't ready must HOLD, never fall back
    if (!R[calculateLifePath(b.dob)]) { waiting++; try { P.run(b); err(b, 'its reading is not ready, but it did not HOLD'); } catch (e) { if (!/^HOLD .*not in this build yet/.test(e.message)) err(b, e.message); } continue; }
    let r; try { r = P.run(b); } catch (e) { err(b, e.message); continue; }
    const { d, a, html } = r, { lp, ex, su } = d.numbers, text = plain(html), md = textsOf(a).join('\n');
    if (lp !== calculateLifePath(b.dob) || ex !== calculateExpression(b.name) || su !== soulUrge(b.name)) err(b, 'numbers differ from the engine');
    used.lp.add(lp); used.a.add(ex); used.s.add(su);
    // word for word: the approved text with only the fills changed
    const fill = (t) => (d.first_name ? t.split('{{FIRST_NAME}}').join(d.first_name) : t.replace('\n{{FIRST_NAME}},\n', '\n').replace(/, \{\{FIRST_NAME\}\}, than\b/g, ' than').split(', {{FIRST_NAME}}').join(''));
    const la = lp === ex ? match.lp_ex : '', ls = lp === ex && ex === su ? match.all : lp === su ? match.lp_su : ex === su ? match.ex_su : '';
    const kind = lp === ex && ex === su ? 'all three' : lp === ex ? 'reading = A' : lp === su ? 'reading = B' : ex === su ? 'A = B' : 'none'; used.m[kind] = (used.m[kind] || 0) + 1;
    // straight from the approved file, not through reading-format.mjs, so a parsing slip shows here
    let want = rawReading(String(lp)); const pas = { 'EXPRESSION A': [la, bank[ex]], 'EXPRESSION B': ['', bank[ex]], 'SOUL URGE A': [ls, bank[su]], 'SOUL URGE B': ['', bank[su]] };
    for (const k of SOCKETS) want = want.replace(new RegExp(`<!-- ${k} -->[\\s\\S]*?<!-- /${k} -->`), () => (pas[k][0] ? pas[k][0] + ' ' : '') + pas[k][1][k]);
    want = fill(want.replace(/<!--[\s\S]*?-->/g, '')).split('{{BIRTH_NAME}}').join(d.birth_name).split('{{DOB}}').join(d.dob_text);
    const flat = (t) => t.replace(/^\s*(#+|>|-) /gm, '').replace(/(Card \d+, [^:\n]+):/g, '$1').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
    const cover = `The Twelve Words A reading for ${d.birth_name}, born ${d.dob_text}`;
    let body = html.replace(/<div class="cover">[\s\S]*?<div class="inner">/, '').replace(/<div class="spread">[\s\S]*?<p class="big">.*?<\/p><\/div>/, '').replace(/<div class="answer">[\s\S]*/, '');
    if (d.first_name === '') noName++;
    if (`${cover} ${flat(plain(body))}`.replace(/’/g, "'") !== flat(want).replace(/’/g, "'")) err(b, 'the printed text differs from the approved reading + passages');
    if (b.tag === 'no first name' && d.first_name) err(b, 'found a first name'); if ('call' in b && d.first_name !== b.call) err(b, `called "${d.first_name}"`); if (b.printed && d.birth_name !== b.printed) err(b, `printed "${d.birth_name}"`);
    if (/\{\{|\}\}|⟦|⟧|<!--|-->|undefined|\[object|\bnull\b|NaN|\*|__/.test(text) || /<!--/.test(html)) err(b, 'a token, tag, comment or star is left');
    if (text.includes('—')) err(b, 'em dash');
    if (/,\s*[,.?!]|\s,|(?<!\.)\.\.(?!\.)/.test(md.replace(/Jr\.\./g, ''))) err(b, `punctuation: ${md.match(/.{12}(,\s*[,.?!]|\s,).{8}/)?.[0]}`);
    let bare = text.split(d.birth_name.replace(/’/g, "'")).join('').split(d.dob_text).join(''); if (b.bump) bare = bare.split('\nThe Answer\n')[0];
    bare = bare.replace(DIGITS_OK, ''); if (/\d/.test(bare)) err(b, `a digit: ${bare.match(/.{0,20}\d.{0,10}/)[0]}`); if (LEAK.test(bare)) err(b, `a numerology word: ${bare.match(LEAK)[0]}`);
    if (/life.?path|expression|soul.?urge|numbers/i.test(html.replace(/base64,[^)]+/g, ''))) err(b, 'the hidden logic shows in the page source');
    const cell = [...html.matchAll(/<div class="cell">.*?tarot-rws\/([a-z-]+)\.jpg.*?<span>(.*?)<\/span>/g)];
    if (cell.map((m) => m[1]).join() !== R[lp].cards.join()) err(b, 'cards out of order');
    if (plain(cell.map((m) => m[2]).join(' ')) !== `"${R[lp].said}"`) err(b, 'the words under the cards do not read as the sentence');
    const words = [...html.matchAll(/<strong class="word">(.*?)<\/strong>/g)].map((m) => plain(m[1]).toLowerCase().replace(/[^a-z']/g, '')).join(' ');
    if (words !== R[lp].said.toLowerCase().replace(/[^a-z' ]/g, '')) err(b, 'the bold words do not read as the sentence');
    if (text.split(`"${R[lp].said}"`).length !== 2 || text.split(`"${R[lp].replacement}"`).length < 3) err(b, 'a sentence is not exact');
    const at = (x) => html.indexOf(x), order = [at('<h2>The Twelve Words</h2>'), at('<h3>What was said</h3>'), at('<p class="old">'), at('<h3>The words that replace it</h3>'), at('<p class="new">'), at('<div class="spread">'), at('<h2>Before I Put the Cards Away</h2>')];
    if (order.some((x, i) => x < 0 || (i && x < order[i - 1]))) err(b, 'the cards page, or a scene, is out of order');
    const heads = [...html.matchAll(/<div class="card"><img src="[^"]*tarot-rws\/([a-z-]+)\.jpg"[^>]*><div><p class="which">Card (\d+), [^<]+<\/p><p class="q">[^<]+\?<\/p><p class="a">[^<]+<\/p>/g)];
    if (heads.length !== 12 || heads.map((m) => m[1]).join() !== R[lp].cards.join() || heads.some((m, i) => +m[2] !== i + 1)) err(b, 'the twelve card headings, pictures and answers are not all there in order');
    if ((html.match(/<p class="hername">/g) || []).length !== (d.first_name ? 1 : 0)) err(b, 'her name line is wrong');
    const ans = html.split('<div class="answer">').length - 1; bumps += ans; if (ans !== (b.bump ? 1 : 0) || (b.bump && !text.trim().endsWith('stirring your coffee.'))) err(b, `${ans} Answer pages`);
  }
  errs.slice(0, 15).forEach((e) => console.log('       ' + e));
  need(!errs.length, `${list.length - waiting} buyers: text word for word, no token, comment, digit, numerology word or em dash; twelve words read as the sentence; both sentences exact`);
  if (READY.length < 12) need(waiting > 0, `${waiting} buyers whose reading isn't ready: every one HOLDs, none falls back`);
  need(used.lp.size === READY.length && used.a.size === 12 && used.s.size === 12, `every ready reading (${used.lp.size} of 12) and every passage (A and B: ${used.a.size} of 12, ${used.s.size} of 12)`);
  need(['none', 'reading = A', 'reading = B', 'A = B', ...(READY.length === 12 ? ['all three'] : [])].every((k) => used.m[k]), `match cases: ${JSON.stringify(used.m)}`);
  { const out = list.filter((b) => R[calculateLifePath(b.dob)]); need(bumps === out.filter((b) => b.bump).length && bumps > 0 && bumps < out.length, `${bumps} bump buyers got one Answer page each, ${out.length - bumps} others got none`); }
  need(noName >= READY.length, `${noName} buyers with no usable first name`); }
{ // the whole grid: every ready reading × 12 × 12, straight into node 4 and 5
  const fn = (p) => new Function('$input', live.nodes.find((n) => n.name.startsWith(p)).parameters.jsCode), n4 = fn('4 ·'), n5 = fn('5 ·'); let n = 0, fail = 0;
  for (const lp of READY) for (const ex of NUMBERS) for (const su of NUMBERS) for (const first_name of ['Carol', '']) { n++;
    try { const j = { order_id: 'x', first_name, birth_name: 'Carol Testerly', dob_text: 'March 10, 1955', bump: false, numbers: { lp: +lp, ex: +ex, su: +su } }; const h = n5({ first: () => n4({ first: () => ({ json: j }) })[0] })[0].json.html; if (/\{\{|⟦/.test(plain(h))) fail++; } catch { fail++; } }
  need(!fail, `all ${n} combinations of reading, passages and name/no name build`); }

console.log('2b. she orders again');
{ const list = buyers(P.details, NUMBERS), past = (b) => ({ paidAt: '2026-12-01T12:00:00Z', deliveredAt: '2026-12-02T11:30:00Z', fullBirthName: b.name, dateOfBirth: b.dob });
  const again = againOpenings(), bad2 = []; let n = 0; const say = (b, w) => bad2.push(`${b.id} ${b.tag}: ${w}`);
  for (const b of list) { n++; const one = P.run(b), two = P.run({ ...b, earlier: [past(b)] }), three = P.run({ ...b, earlier: [past(b), past(b)] }), wed = P.run({ ...b, earlier: [past(b), past({ ...b, name: 'Carol Mae Newname' })] });
    const N = [one, two, three].map((x) => x.d.numbers), distinct = (k) => new Set(N.map((x) => x[k])).size === 3;
    for (const k of ['lp', 'ex', 'su']) if (!distinct(k)) say(b, `${k} repeats ${N.map((x) => x[k])}`);
    if (new Set([one, two, three].map((x) => x.a.said)).size !== 3) say(b, 'the same twelve words twice');
    if (wed.d.numbers.lp === N[0].lp) say(b, 'a changed name brought the first reading back');
    if (JSON.stringify(P.run({ ...b, earlier: [past(b)] }).d.numbers) !== JSON.stringify(N[1])) say(b, 'not the same every time');
    [two, three].forEach((x, i) => { const t = plain(x.html), o = again[i + 2], u = again.usual, q = (s) => s.replace(/’/g, "'");
      if (![...o.welcome, o.paper, o.first, o.look].every((l) => t.includes(q(l)))) say(b, `reading ${i + 2}: an opening line is missing`);
      if ([u.paper, u.first, u.look].some((l) => t.includes(l))) say(b, `reading ${i + 2}: a first-time line is left`);
      if (/\{\{|⟦|undefined/.test(t) || t.includes('—')) say(b, `reading ${i + 2}: a token or dash`); });
    if (again[2].welcome.some((l) => plain(one.html).includes(l))) say(b, 'a first reading got the second opening');
    for (const k of ['EXPRESSION A', 'SOUL URGE A', 'EXPRESSION B', 'SOUL URGE B']) { const f = k.startsWith('E') ? 'ex' : 'su'; const p1 = bank[N[0][f]][k].split('{{FIRST_NAME}}')[0].slice(0, 60); if (plain(two.html).includes(p1)) say(b, `${k} is the same as last time`); } }
  bad2.slice(0, 8).forEach((x) => console.log('       ' + x));
  need(!bad2.length, `${n} buyers ordering three times: three different readings and passages, the right opening each time, no first-time line left`);
  const other = P.run({ name: 'Wanda Fay Mockford', dob: DOB_OF[9], first: 'Brenda', earlier: [past({ name: 'Brenda Lynn Testerly', dob: DOB_OF[5] })] });
  need(other.d.first_name === 'Wanda' && other.d.nth === 1 && other.d.mail_nth === 2 && other.d.numbers.lp === 9, 'an order for somebody else: a first reading, by their own name, with the second tag'); }

console.log('3. the live flow file');
const txt = JSON.stringify(live);
need(JSON.stringify(buildLive()) === txt && JSON.stringify(buildDrive(buildLive())) === JSON.stringify(drive), 'build/ is what the generator makes now');
need(live.active === false && drive.active === false, 'both inactive');
need(live.settings.errorWorkflow === C.errorFlow && live.settings.saveDataSuccessExecution === 'none', 'a failed order emails the team; good runs keep no buyer data');
const http = live.nodes.filter((n) => n.type.endsWith('.httpRequest'));
need(http.length === 8 && http.every((n) => n.retryOnFail && n.maxTries === 4 && n.credentials), 'all 8 outside calls retry and use a saved login');
need(!/Bearer |"authorization"/i.test(txt), 'no token in the file');
need(!/unsent.letter|be-11|11_|\/11\//i.test(txt.replace(/base64,[A-Za-z0-9+/=]+/g, '')), "nothing of 11's left in it");
{ const code = live.nodes.filter((n) => n.parameters.jsCode).map((n) => n.parameters.jsCode).join('\n'); const lits = [...code.matchAll(/(?:Error|hold)\((`[^`]*`|'[^']*')\)/g)].map((m) => m[1].replace(/\$\{[^}]*\}/g, ''));
  need(lits.length > 12 && !lits.some((l) => l.includes(':')), `no colon in any of ${lits.length} error messages (n8n would cut the email)`); }
{ const model = JSON.parse(fs.readFileSync(path.join(DOCS, '../11/n8n/build/11-fulfilment-ASSEMBLY.n8n.json'), 'utf8'));
  const shape = (wf) => wf.nodes.filter((n) => !n.type.endsWith('.stickyNote')).map((n) => `${n.id}|${n.type}|${n.typeVersion}|${n.retryOnFail || ''}|${n.onError || ''}|${JSON.stringify(n.credentials || '')}`).sort().join('\n').replace(/Not 1[14]/g, 'Not');
  const wires = (wf) => { const id = Object.fromEntries(wf.nodes.map((n) => [n.name, n.id])); return Object.entries(wf.connections).map(([k, v]) => id[k] + '>' + v.main.map((o) => o.map((l) => id[l.node]).join()).join('/')).sort().join('\n'); };
  need(shape(live) === shape(model) && wires(live) === wires(model), "same steps, logins, retries and wiring as 11's live flow"); }
{ const offers = fs.readFileSync(path.join(DOCS, '../../../../shared/backendOffers.ts'), 'utf8').split("'twelve-words': {")[1].slice(0, 900), lists = fs.readFileSync(path.join(DOCS, '../../../../server/lib/backendCustomerList.ts'), 'utf8').split("'twelve-words': {")[1].slice(0, 700);
  need(offers.includes(`stripeProduct: '${C.product}'`) && [C.buyTag, C.bumpTag, C.deliveredTag, C.aweberList].every((t) => lists.includes(t)), "product key, tags and list match the app's code"); }
need(txt.includes(`Subject, word for word: **${deliverySubject()}**`), `delivery subject, the same in T1, T3 and T4: ${deliverySubject()}`);

console.log('4. the chain, every outside call faked');
/** Plays an order script against the LIVE file: real expressions, real wiring. */
function playLive(s) { const sent = []; const sc = s._script; let asked = 0;
  const r = execute(live, { start: '1 · Stripe webhook', seed: [{ json: { body: s.body } }], http: (q) => { sent.push(q); const p = q.node.split(' ')[0];
    if (p === '2a' || p === '8a') { const a = asked++ ? sc.app_recheck : sc.app_start; if (a.error) throw { refuse: a }; return a; }
    if (p === '6') return { json: {}, binary: { data: { fileSize: 1500000 } } }; if (p === '7') return { Key: 'ok' }; if (p === '8d') return { signedURL: '/object/sign/analysis_pdf/x.pdf?token=t' };
    if (p === '9') return sc.aweber; return { ok: true }; } });
  return { ...r, sent }; }
const due = JSON.stringify(scenarios()).split('__DUE_SOON__').join('2026-12-26T12:00:00.000Z').split('__DUE_NOW__').join('2026-12-26T12:00:00.000Z');
const outcome = (r) => { const end = r.trail.at(-1); if (end.startsWith('Done')) return 'delivered'; if (end.startsWith('Not 14')) return 'ignored'; return Object.entries(r.out).filter(([k]) => /^(2b|8b)/.test(k)).map(([, v]) => v.flat()[0]?.json.why).filter(Boolean).at(-1) || end; };
const pdfCalls = {};
for (const s of JSON.parse(due)) { const { label, expect } = s._script, WRITES = /^(9b|10) /; let got, sent = [];
  try { const r = playLive(s); got = outcome(r); sent = r.sent; pdfCalls[label] = r; } catch (e) { if (!e.trail) throw e; got = e.message; sent = Object.keys(e.out).map((node) => ({ node })); }
  const fine = new RegExp(expect).test(got) && (expect === '^delivered' || !sent.some((q) => WRITES.test(q.node)));
  need(fine, `${label}: ${got.slice(0, 120)}`); }
{ const { sent, out } = pdfCalls.bump, q = (p) => sent.find((x) => x.node.startsWith(p + ' ')), id = 'cs_test_14_drive_bump', link = `${C.supabase}/storage/v1/object/sign/analysis_pdf/x.pdf?token=t`;
  need(q('2a').url === `https://theseerwithin.com/api/be/twelve-words/fulfilment/${id}`, 'asks the app for offer twelve-words');
  need(q('6').body.format === 'Letter' && q('6').body.source.includes('<h2>The Answer</h2>') && !pdfCalls.normal.sent.find((x) => x.node.startsWith('6')).body.source.includes('The Answer'), 'PDFShift gets the page, with The Answer only for the bump buyer');
  need(q('7').url === `${C.supabase}/storage/v1/object/analysis_pdf/14-twelve-words/${id}/${id}.pdf`, 'the PDF goes to analysis_pdf/14-twelve-words/<session>/');
  need(out.waited_until === '2026-12-27T11:30:00.000Z', 'waits to paid + 23h30m'); need(q('8d').body.expiresIn === 315360000, 'her link lasts 10 years');
  const f = q('9b').body; need(f.custom_fields[C.field] === link && f.custom_fields.reading_url.includes('untouched') && f.custom_fields['11_unsent_letter_reading_url'].includes('untouched') && JSON.stringify(f.tags) === '{"add":["be-14-delivered"]}', `the send: ${C.field} + be-14-delivered, other offers' links untouched`);
  for (const [k, tag] of [['second-order', 'be-14-delivered-2'], ['third-order', 'be-14-delivered-3'], ['for-somebody-else', 'be-14-delivered-2']]) need(JSON.stringify(pdfCalls[k].sent.find((x) => x.node.startsWith('9b ')).body.tags) === `{"add":["${tag}"]}`, `${k}: sent with ${tag}`);
  need(q('10').url === 'https://theseerwithin.com/api/be/twelve-words/delivered' && q('10').body.sessionId === id && q('10').body.readingUrl === link, 'marks the order delivered'); }

console.log('5. the test drive file');
{ const t1 = drive.nodes.find((n) => n.name.startsWith('T1')); const items = new Function(t1.parameters.jsCode)(); let ok = 0;
  for (const it of items) { let got; try { got = outcome(execute(drive, { start: '1 · Stripe webhook', seed: [it], http: ({ node }) => { if (!node.startsWith('6 ')) throw new Error(`a real call from ${node}`); return { json: {}, binary: { data: {} } }; } })); } catch (e) { got = e.message; } if (new RegExp(it.json._script.expect).test(got)) ok++; else console.log('      ', it.json._script.label, got); }
  need(ok === items.length, `${ok} of ${items.length} invented orders end where they should`);
  const d = JSON.stringify(drive); need(drive.nodes.filter((n) => n.type.endsWith('.httpRequest')).length === 1 && !d.includes('errorWorkflow') && !d.includes(CRED.aweber.id) && !d.includes(CRED.supabase.id), 'only PDFShift is called; no AWeber or Supabase login, no team email');
  need(d.includes(TEST_WF_ID), `T2 calls the test workflow (${TEST_WF_ID})`); }

if (process.argv.includes('--no-name')) { console.log('6. every sentence that loses her name');
  const show = (n, t) => { for (const m of t.matchAll(/.{0,70}, \{\{FIRST_NAME\}\}.{0,40}/g)) console.log(`  ${n}  …${m[0].replace(/, \{\{FIRST_NAME\}\}, than/g, ' than').replace(/, \{\{FIRST_NAME\}\}/g, '¦')}`); };
  for (const n of NUMBERS) { if (R[n]) textsOf(R[n]).forEach((t) => show(n, t)); SOCKETS.forEach((k) => show(`passage ${n}`, bank[n][k])); } }
{ const st = readingStatus(); console.log(`readings: ${READY.length} of 12 ready (${READY.join(', ')})`); for (const n of NUMBERS) if (!st[n].ready) console.log(`  waiting for ${n}: ${st[n].why}`);
  if (FINAL) need(READY.length === 12, 'all twelve readings are in the build'); }
const PASS = READY.length === 12 ? 'ALL PASS' : `PASSES SO FAR, but only ${READY.length} of 12 readings are in. Don't put this live`;
console.log(bad ? `\nFAILED ${bad}\n` : `\n${PASS}\n`); process.exit(bad ? 1 : 0);
