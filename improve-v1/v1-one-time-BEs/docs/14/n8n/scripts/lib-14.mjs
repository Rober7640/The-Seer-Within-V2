/** 14's source files, read and checked: the readings (laid out by reading-format.mjs), the passage bank, The Answer, the email subject.
 *  Used by build-14.mjs and every checker. Throws when a source file isn't in the shape the flow needs. */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import { parseReading, textsOf, SOCKETS } from './reading-format.mjs';
export { textsOf, SOCKETS };
export const SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
export const N8N = path.dirname(SCRIPTS), DOCS = path.dirname(N8N), REPO = path.resolve(DOCS, '../../../..');
export const BUILD = path.join(N8N, 'build'), RUNS = path.join(N8N, 'runs');
export const NUMBERS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '11', '22', '33'];
export const CARD_NAMES = { 'the-fool': 'the Fool', 'the-magician': 'the Magician', 'the-high-priestess': 'the High Priestess',
  'the-empress': 'the Empress', 'the-emperor': 'the Emperor', 'the-hierophant': 'the Hierophant', 'the-lovers': 'the Lovers',
  'the-chariot': 'the Chariot', 'the-hermit': 'the Hermit', 'wheel-of-fortune': 'the Wheel of Fortune', 'the-hanged-man': 'the Hanged Man',
  death: 'Death', temperance: 'Temperance', 'the-devil': 'the Devil', 'the-tower': 'the Tower', 'the-star': 'the Star',
  'the-moon': 'the Moon', judgement: 'Judgement', 'the-world': 'the World' };
const KEY = Object.fromEntries(Object.entries(CARD_NAMES).map(([k, v]) => [v.replace(/^the /, '').toLowerCase(), k]));
KEY.wheel = 'wheel-of-fortune';
const read = (p) => fs.readFileSync(path.join(DOCS, p), 'utf8');
const need = (ok, why) => { if (!ok) throw new Error(why); };
const cardsOf = (list, where) => { const got = list.split(/\s*[,|]\s*/).map((c) => c.trim()).filter(Boolean).map((c) => { const k = KEY[c.toLowerCase()]; need(k, `${where}: unknown card "${c}"`); return k; });
  need(got.length === 12 && new Set(got).size === 12, `${where}: needs twelve different cards, has ${got.length}`); return got; };

/** ⛔ Words that would show the hidden numerology. Checked on every source text at build time. */
export const LEAK = /\b(number|numbers|numerolog\w*|sums?|digits?|vowels?|consonants?|life path|expression|soul urge|destiny|master number)\b/i;

/** The only digits a reading may print: "Card 7," and "Within 30 days". */
export const DIGITS_OK = /\bCard \d{1,2}(?=,)|\bWithin (?:7 days|30 days|3 months)(?=\.)/g;

export const readingFile = (n) => `14-P8-reading-${n.padStart(2, '0')}.md`;
export const rawReading = (n) => read(`product/${readingFile(n)}`);
/** Ready = its P8 file is there and check-14-reading.py says OK. ⛔ Never falls back to an older draft: a buyer whose reading isn't ready HOLDs. */
const status = {};
export function readingStatus() {
  for (const n of NUMBERS) if (!status[n]) {
    if (!fs.existsSync(path.join(DOCS, 'product', readingFile(n)))) { status[n] = { ready: false, why: 'not written yet' }; continue; }
    const r = spawnSync('python3', [path.join(SCRIPTS, 'check-14-reading.py'), n.padStart(2, '0')], { encoding: 'utf8' });
    if (r.error) throw r.error;
    status[n] = { ready: r.status === 0, why: r.status === 0 ? 'OK' : (r.stdout.trim() || r.stderr.trim().split('\n').at(-1)).slice(0, 300) };
  }
  return status;
}
export const readyNumbers = () => NUMBERS.filter((n) => readingStatus()[n].ready);

export function readings() {
  const shape = read('product/14-P2-shape.md').split('## Which card falls where')[1];
  const p0 = read('product/14-P0-sentences.md');
  return Object.fromEntries(readyNumbers().map((n) => {
    const f = readingFile(n), r = parseReading(rawReading(n), f, cardsOf);
    const row = cardsOf(shape.match(new RegExp(`^\\| \\*\\*${n}\\*\\* \\|(.+)\\|$`, 'm'))[1], `shape row ${n}`);
    need(r.cards.join() === row.join(), `${f}: its card list differs from 14-P2-shape.md`);
    const own = p0.split(`\n## ${n}\n`)[1].split('\n## ')[0];
    need(own.includes(`**Said:** "${r.said}"`) && own.includes(`**Replaces it:** "${r.replacement}"`), `${f}: a sentence differs from 14-P0-sentences.md`);
    for (const s of [r.said, r.replacement]) need(s.split(' ').length === 12, `${f}: "${s}" isn't twelve words`);
    const all = textsOf(r).join('\n');
    need([...new Set(all.match(/\{\{[^}]*\}\}/g))].every((t) => ['{{FIRST_NAME}}', '{{BIRTH_NAME}}', '{{DOB}}'].includes(t)), `${f}: unknown fill-in`);
    need(!all.replace(/, \{\{FIRST_NAME\}\}/g, '').replace('{{FIRST_NAME}},', '').includes('{{FIRST_NAME}}'), `${f}: a first name that isn't ", Name" can't be left out cleanly`);
    const plain = all.replace(/\{\{[^}]*\}\}|⟦[^⟧]*⟧/g, '').replace(DIGITS_OK, '');
    need(!LEAK.test(plain) && !/\d/.test(plain), `${f}: a numerology word or a digit: ${(plain.match(LEAK) || plain.match(/.{0,20}\d.{0,10}/))?.[0]}`);
    need(!plain.includes('—'), `${f}: em dash`);
    return [n, r];
  }));
}

export function passages() {
  const raw = read('product/14-P4-passages.md');
  const bank = Object.fromEntries(NUMBERS.map((n) => { const own = raw.split(`\n## ${n}\n`)[1].split('\n## ')[0];
    return [n, Object.fromEntries(SOCKETS.map((s) => { const t = own.split(`**${s[0]}${s.slice(1).toLowerCase().replace(/ (.)/g, (_, c) => ' ' + c.toUpperCase())}**\n`)[1];
      need(t, `passages: ${n} has no ${s}`); const text = t.split(/\n\*\*(?:Expression|Soul)/)[0].trim();
      need(text && !text.includes('\n') && !LEAK.test(text) && !/\d|—|#/.test(text), `passages: ${n} ${s} isn't one clean paragraph`); return [s, text]; }))]; }));
  const line = (label) => { const m = raw.match(new RegExp(`^\\| ${label} \\| [^|]+ \\| ([^|]+) \\|$`, 'm')); need(m, `passages: no match line "${label}"`); return m[1].trim(); };
  return { bank, match: { lp_ex: line('Life Path = Expression'), lp_su: line('Life Path = Soul Urge'), ex_su: line('Expression = Soul Urge'), all: line('All three') } };
}

const typo = (t) => t.replace(/&/g, '&amp;').replace(/(^|[\s(*])"/g, '$1“').replace(/"/g, '”').replace(/'/g, '’').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
/** 14-C4's "## The page", as HTML. Title, paragraphs, bold and one numbered list; nothing else is allowed. */
export function answerPage() {
  const page = read('booking-page/14-C4-the-answer.md').split('\n## The page\n')[1].split('\n---\n')[0].trim();
  const words = page.replace(/[#*]/g, '').split(/\s+/).filter(Boolean).length; need(words <= 330, `14-C4: ${words} words, over 330`);
  return page.split(/\n\s*\n/).map((b) => { const l = b.trim().split('\n');
    if (l[0].startsWith('### ')) return `<h2>${typo(l[0].slice(4))}</h2>`;
    if (l.every((x) => /^\d+\. /.test(x))) return `<ol>${l.map((x) => `<li>${typo(x.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
    need(!l.some((x) => /^([-*>#|]|\d+\. )/.test(x) && !x.startsWith('**')), `14-C4: markup the page can't carry: ${b.slice(0, 50)}`);
    return `<p>${typo(l.join(' '))}</p>`; }).join('');
}

/** The delivery subject. T1, T3 and T4 must all name the same one. */
export function deliverySubject() {
  const t4 = read('order-emails/14-T4-delivery.md').match(/^\*\*Subject:\*\* (.+)$/m)[1].trim();
  const t1 = [...read('booking-page/14-T1-thank-you-page.md').matchAll(/^> ### (.+)$/gm)].map((m) => m[1].trim());
  const t3 = read('order-emails/14-T3-confirmation.md').match(/^> (.+)$/m)[1].trim();
  need(t1.length && [...t1, t3].every((x) => x === t4), `the delivery subject differs: T4 "${t4}", T1 "${t1}", T3 "${t3}"`);
  return t4;
}

export function fontFaces() {
  return [['Newsreader', 'normal', 400, 'text-regular'], ['Newsreader', 'italic', 400, 'text-italic'], ['Newsreader', 'normal', 600, 'text-semibold'],
    ['Newsreader Display', 'normal', 400, 'display-regular'], ['Newsreader Display', 'italic', 400, 'display-italic']].map(([fam, st, w, file]) =>
    `  @font-face { font-family: '${fam}'; font-style: ${st}; font-weight: ${w}; src: url(data:font/woff2;base64,${fs.readFileSync(path.join(SCRIPTS, `fonts/newsreader-${file}.woff2`)).toString('base64')}) format('woff2'); }`).join('\n');
}

/** The openings for a second and third reading (14-P8-again.md), and the usual lines they replace. */
export function againOpenings() {
  const usual = { paper: "I couldn't find a clean piece of paper in the house tonight.", first: 'First, there are twelve words that have to come out.', look: 'The date told me where to look, and the name told me the rest.' };
  const out = { usual };
  for (const part of read('product/14-P8-again.md').split(/^## /m).slice(1)) {
    const n = part.split('\n')[0].trim(), get = (k) => [...part.matchAll(new RegExp(`^${k}: (.+)$`, 'gm'))].map((m) => m[1].trim());
    out[n] = { welcome: get('WELCOME'), paper: get('PAPER')[0], first: get('FIRST')[0], look: get('LOOK')[0] };
    need(out[n].welcome.length && out[n].paper && out[n].first && out[n].look, `14-P8-again.md: part ${n} is missing a line`);
  }
  need(out[2] && out[3], '14-P8-again.md: needs parts 2 and 3');
  return out;
}
