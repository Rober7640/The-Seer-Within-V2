// Her details and her three hidden numbers. Same sums as server/lib/numerologyEngine.ts (check-14.mjs compares them),
// except that a name with no a, e, i, o or u counts its Y ("Lynn Byrd"), as 11 does. The engine gives 0 there.
// Everything comes from the APP's order, never the webhook body: that isn't signature-checked, so it only routes the run.
// ⛔ Field names only in errors, never her details. ⛔ No colons in errors.
const inp = $input.first().json;
const order = inp.order || {};
const orderId = order.stripeSessionId || (((inp.body || {}).data || {}).object || {}).id;
if (!inp.intake) throw new Error(`HOLD ${orderId} — no intake row. Her birth name and date never saved at checkout, so there is nothing to read from.`);
const intake = inp.intake;
const rawName = String(intake.fullBirthName || '');
const dob = String(intake.dateOfBirth || '').slice(0, 10);
if (!rawName.trim()) throw new Error(`HOLD ${orderId} — no full_birth_name on the intake`);
const [yy, mm, dd] = dob.split('-').map(Number);
const real = /^\d{4}-\d{2}-\d{2}$/.test(dob) && (() => { const d = new Date(Date.UTC(yy, mm - 1, dd));
  return yy > 1899 && d.getUTCFullYear() === yy && d.getUTCMonth() === mm - 1 && d.getUTCDate() === dd; })();
if (!real) throw new Error(`HOLD ${orderId} — no valid date_of_birth on the intake`);
const email = order.email || intake.email || null;
if (!email) throw new Error(`HOLD ${orderId} — the app's order has no email`);

// ─── the numbers: worked out on the name exactly as she typed it, as the engine does ───
const LV = { a:1,j:1,s:1, b:2,k:2,t:2, c:3,l:3,u:3, d:4,m:4,v:4, e:5,n:5,w:5, f:6,o:6,x:6, g:7,p:7,y:7, h:8,q:8,z:8, i:9,r:9 };
const sumDigits = (n) => String(Math.abs(n)).split('').reduce((a, d) => a + parseInt(d, 10), 0);
const reduce = (n) => { while (n > 9 && n !== 11 && n !== 22 && n !== 33) n = sumDigits(n); return n; };
const letters = rawName.toLowerCase().replace(/[^a-z]/g, '').split('').filter(Boolean);
const sumOf = (keep) => letters.reduce((a, l) => a + (keep(l) ? LV[l] : 0), 0);
const lp = reduce(reduce(mm) + reduce(dd) + reduce(sumDigits(yy)));
const ex = reduce(sumOf(() => true));
const su = reduce(sumOf((l) => 'aeiou'.includes(l))) || reduce(sumOf((l) => l === 'y'));
// The engine gives 0 when there is nothing to add up. Never guess: a person looks at it.
if (!ex) throw new Error(`HOLD ${orderId} — her birth name has no letters from a to z, so no passages can be picked. Ask her how it is written in English letters, fix the intake row, then start her order again.`);
if (!su) throw new Error(`HOLD ${orderId} — her birth name has no a, e, i, o, u or y, so the last two passages can't be picked. Ask her for her full birth name with any middle name, fix the intake row, then start her order again.`);

// ─── how her name is printed ───
const PARTICLES = new Set(['de','del','della','la','las','los','da','das','do','dos','di','du','van','von','der','den','ter','y','e','bin','binti','al','el','st','le']);
const SUFFIX = { jr: 'Jr.', sr: 'Sr.', ii: 'II', iii: 'III', iv: 'IV' };
const bare = (w) => w.toLowerCase().replace(/[.,]/g, '');
const cap = (w) => w.toLowerCase().replace(/(^|[-'’.(])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())
  .replace(/(['’])S$/u, '$1s').replace(/^Mc(\p{L})/u, (_, c) => 'Mc' + c.toUpperCase());
// Only letters, marks and name punctuation reach the page, so nothing typed can act as markup or a fill-in.
const clean = (s) => String(s || '').normalize('NFC').replace(/[^\p{L}\p{M}\s'’.,()-]/gu, '').replace(/\s+/g, ' ').trim();
const oneCase = (s) => s === s.toUpperCase() || s === s.toLowerCase();
const tidyName = (s) => { const flat = oneCase(s);
  return s.split(' ').map((w, i) => {
    const b = bare(w);
    if (i > 0 && SUFFIX[b] && (flat || w === w.toLowerCase())) return SUFFIX[b];
    if (flat) return cap(w);
    return i > 0 && w === w.toLowerCase() && !PARTICLES.has(b) ? cap(w) : i === 0 && w === w.toLowerCase() ? cap(w) : w;
  }).join(' '); };
const birthName = tidyName(clean(rawName));

// ─── what Evelyn calls her: the letter's ?fn=, then the order's, then her birth name, then nothing ───
const NOT_A_NAME = new Set(['friend','dear','there','customer','test','none','null','undefined','na','firstname','name','first','user','guest','unknown',
  'mrs','mr','ms','miss','dr','sister','rev','prof','jr','sr','ii','iii','iv']);
const usable = (w) => /^\p{L}[\p{L}\p{M}'’-]+$/u.test(w) && !NOT_A_NAME.has(bare(w)) && w.length <= 20;
const birthWords = birthName.split(' ');
const fromGiven = (raw) => {
  const s = String(raw || '').trim();
  if (!s || /[@\d_<>{}]/.test(s)) return '';
  const w = tidyName(clean(s)).split(' ').filter((x) => usable(x));
  if (!w.length) return '';
  // "Mary Ann" stays whole only when her birth name starts "Mary Ann" and goes on. "Mary Jones" is Mary.
  const two = w.slice(0, 2);
  const double = two.length === 2 && birthWords.length > 2 && two.every((x, i) => bare(x) === bare(birthWords[i]));
  return double && w.length === 2 ? two.join(' ') : w[0];
};
// The last word is her surname, so it's only used when it's the only one ("J. Testerly" has no first name to use).
const own = birthWords.filter((w) => !SUFFIX[bare(w)]);
const fromBirth = (own.length > 1 ? own.slice(0, -1) : own).find(usable) || '';
const firstName = [intake.firstName, order.displayFirstName, order.firstName].map(fromGiven).find(Boolean) || fromBirth;

const M = ['January','February','March','April','May','June','July','August','September','October','November','December'];
return [{ json: {
  order_id: orderId, email,
  first_name: firstName,      // '' = no usable first name anywhere: node 4 reads without one
  birth_name: birthName, dob_text: `${M[mm - 1]} ${dd}, ${yy}`,
  paid_at: order.paidAt || new Date().toISOString(),   // the 24h clock runs from here
  bump: order.bumpPurchased === true,
  numbers: { lp, ex, su },    // ⛔ hidden logic: never printed
} }];
