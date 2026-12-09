// funnel-localize stage 9: which words of the new language set off an ENGLISH intent pattern.
//
//   npx tsx <skill>/scripts/intent-collisions.mts --locale de-DE [--words more-words.txt]
//
// Run from the repo root (the l10n clone), after assemble. In a non-English session
// client/src/lib/intent.ts still runs every English pattern on the buyer's folded reply, and
// most of them match INSIDE words: "bs" (scepticism) is in German "Abschied" and "Herbst",
// "cost" (price objection) in Spanish "costumbre", "porn" in "porno". A buyer saying
// goodbye to someone would be answered as a sceptic. The pack's `intent.englishMask`
// (shared/lang/<lang>.ts) blanks such words before the English patterns run.
//
// Words tested: every word of the locale's assembled translation (shared/l10n/<locale>/), a fair
// sample of the vocabulary buyers answer in, plus one word per line from --words (add a
// frequency list of the language when you have one). If the locale already has a language
// pack, its englishMask is applied first, so what is left is what the mask still misses.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const argv = process.argv.slice(2);
const arg = (k: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const LOCALE = arg("--locale");
if (!LOCALE) throw new Error("--locale <code> is required");
if (!fs.existsSync("client/src/lib/intent.ts")) throw new Error("run from the repo root (the l10n clone)");
const load = async (f: string) => (await import(pathToFileURL(path.resolve(f)).href));
const { foldText } = await load("shared/lang/fold.ts");
const { maskSpans } = await load("shared/lang/mask.ts");

// The English patterns, read from the source so this never goes stale.
const src = fs.readFileSync("client/src/lib/intent.ts", "utf8");
const patterns: { name: string; rx: RegExp }[] = [];
for (const line of src.split("\n")) {
  const m = line.match(/en\.match\(\/(.+?)\/([a-z]*)\)\s*\|\|\s*p\(\(i\) => i\.(\w+)\)/);
  if (m) patterns.push({ name: m[3], rx: new RegExp(m[1], m[2]) });
  const d = line.match(/const directedAtEvelyn = \/(.+)\/([a-z]*)$/);
  if (d) patterns.push({ name: "inappropriate", rx: new RegExp(d[1], d[2]) });
}
if (patterns.length < 8) throw new Error(`read only ${patterns.length} English patterns from intent.ts: its shape changed, update this script`);

// Words of the language.
const strings: string[] = [];
const walk = (v: unknown) => { if (typeof v === "string") strings.push(v); else if (v && typeof v === "object") Object.values(v).forEach(walk); };
const OUT = path.join("shared/l10n", LOCALE);
for (const [f, name] of [["catalog.ts", "CATALOG"], ["data.ts", "DATA"], ["jsx.ts", "JSX_TEXT"]]) {
  if (fs.existsSync(path.join(OUT, f))) walk((await load(path.join(OUT, f)))[name]);
}
if (arg("--words")) strings.push(...fs.readFileSync(arg("--words")!, "utf8").split("\n"));
if (!strings.length) throw new Error(`no words: assemble ${LOCALE} first, or pass --words`);
const words = [...new Set(strings.flatMap((s) => s.replace(/\{[^}]+\}|<[^>]+>/g, " ").toLowerCase().split(/[^\p{L}']+/u)).filter((w) => w.length > 1))];

// The locale's own mask, when its pack exists.
let pack: any;
try { pack = (await load("shared/lang/packs.ts")).LANG_PACKS.find((p: any) => p.locale === LOCALE); } catch {}
const mask: RegExp | undefined = pack?.intent?.englishMask;
// Exactly what detectIntent's English branches read: the folded text with the mask applied
// when the pack has one, otherwise the raw lower-cased text (accents kept).
const seen = (w: string) => (mask ? maskSpans(foldText(w), mask).text : w);

const inside = new Map<string, Set<string>>(); // trigger → words it sits inside
const whole = new Map<string, Set<string>>();  // the word IS the trigger (a real word in both languages)
for (const w of words) {
  const text = seen(w);
  if (!text.trim()) continue;
  for (const { name, rx } of patterns) {
    const m = text.match(rx);
    if (!m) continue;
    const key = `${name}: ${m[0]}`;
    const bucket = m[0].length < text.trim().length ? inside : whole;
    (bucket.get(key) ?? bucket.set(key, new Set()).get(key)!).add(w);
  }
}
const list = (b: Map<string, Set<string>>) =>
  [...b].sort((a, c) => c[1].size - a[1].size).map(([k, ws]) => `  ${k.padEnd(34)} ${[...ws].slice(0, 12).join(", ")}${ws.size > 12 ? ` (+${ws.size - 12})` : ""}`).join("\n") || "  none";
console.log(`${LOCALE}: ${words.length} distinct words tested against ${patterns.length} English intent patterns${mask ? " (after the pack's englishMask)" : pack ? " (its pack has no englishMask)" : " (no language pack yet)"}`);
console.log(`\nINSIDE a longer word: mask these in intent.englishMask\n${list(inside)}`);
console.log(`\nthe WHOLE word: the same word in both languages; mask it only if it means something else here\n${list(whole)}`);
