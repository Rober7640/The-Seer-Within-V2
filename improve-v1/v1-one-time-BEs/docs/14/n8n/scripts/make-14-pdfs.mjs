#!/usr/bin/env node
/** Print made-up buyers' readings to runs/*.pdf with the local Chromium, at the settings the flow sends PDFShift.
 *    node scripts/make-14-pdfs.mjs [--cards <folder of card jpgs>] [--all]
 *  One PDF for each reading that is ready, plus one with The Answer, one long name and one with no first name, and a second and third order; --all prints every test buyer.
 *  Old PDFs in runs/ are cleared first, so nothing stale is looked at.
 *  It is close to PDFShift but not the same, and calls nothing but the public card pictures. */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { RUNS, REPO, readyNumbers } from './lib-14.mjs';
import { pipeline } from './run-14.mjs';
import { buyers } from './buyers-14.mjs';
const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const lpOf = (b) => String(p.details(b).numbers.lp);
const { chromium } = createRequire(path.join(REPO, 'package.json'))('playwright');
const ready = readyNumbers(), p = pipeline(), all = buyers(p.details, ready).filter((b) => ready.includes(String(p.details(b).numbers.lp))), cards = arg('--cards');
for (const f of fs.readdirSync(RUNS)) if (/\.(pdf|json)$/.test(f)) fs.unlinkSync(path.join(RUNS, f));
const demo = ready.includes('5') ? '5' : ready[0], demoDob = all.find((b) => lpOf(b) === demo).dob;
const list = process.argv.includes('--all') ? all.map((b, i) => [`${String(i + 1).padStart(3, '0')}-r${lpOf(b).padStart(2, '0')}${b.bump ? '-answer' : ''}`, b]) : [
  ...ready.map((n) => [`reading-${n.padStart(2, '0')}`, { ...all.find((b) => b.tag === 'plain' && lpOf(b) === n), bump: false }]),
  ['with-the-answer', { ...all.find((b) => b.tag === 'plain' && lpOf(b) === demo), bump: true }],
  ['long-name', { ...all.find((b) => b.name.startsWith('Maria-Guadalupe')), dob: demoDob, bump: false }],
  ['no-first-name', { name: 'J. Testerly', dob: demoDob, first: null, bump: false }],
  ...[1, 2].map((n) => { const b = { name: 'Brenda Lynn Testerly', dob: demoDob, first: 'Brenda' }; return [n === 1 ? 'second-order' : 'third-order', { ...b, bump: false,
    earlier: Array.from({ length: n }, () => ({ paidAt: '2026-12-01T12:00:00Z', deliveredAt: '2026-12-02T11:30:00Z', fullBirthName: b.name, dateOfBirth: b.dob })) }]; })];
const browser = await chromium.launch(); let bad = 0;
for (const [name, b] of list) {
  const { html, a } = p.run(b), page = await browser.newPage(), failed = [];
  if (cards) await page.route('**/tarot-rws/*.jpg', (r) => r.fulfill({ path: path.join(cards, path.basename(r.request().url())), contentType: 'image/jpeg' }));
  page.on('requestfailed', (r) => failed.push(r.url())); page.on('response', (r) => { if (r.status() >= 400) failed.push(r.url()); });
  await page.setContent(html, { waitUntil: 'networkidle' });
  const broken = await page.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).length);
  const f = path.join(RUNS, `${name}.pdf`);
  await page.pdf({ path: f, format: 'Letter', margin: { top: 0, right: 0, bottom: 0, left: 0 }, printBackground: true });
  await page.close();
  fs.writeFileSync(path.join(RUNS, `${name}.json`), JSON.stringify({ said: a.said, replacement: a.replacement, bump: !!b.bump }));
  if (broken || failed.length) bad++;
  console.log(`  ${name}.pdf  ${(fs.statSync(f).size / 1048576).toFixed(2)} MB${broken || failed.length ? `  ⛔ ${broken} pictures broken` : ''}`);
}
await browser.close(); process.exit(bad ? 1 : 0);
