// funnel-localize jobs B and C: which English lines a locale does not cover yet.
//
//   npx tsx <skill>/scripts/drift.mts --locale fr-FR [--scope fb[,tarot,legal]] [--hooks new-hooks.json]
//                                     [--extract localize/runs/extract/segments.jsonl]
//                                     [--accept <id,id,…|ids.json>] [--write <run dir>]
//                                     [--english-vs <another branch's segments.jsonl>]
//
// Run from the repo root (the l10n clone) AFTER a fresh `npx tsx scripts/l10n/extract.mts`.
// Compares the extract, cut to the scope the same way translate.mts --run cuts it, with what
// the locale ships:
//   catalog lines  covered when the English text is a key of shared/l10n/<locale>/catalog.ts, or
//                  a string pair in client/src/l10n/<locale>/*.ts (hand-keyed copy: flowBCopy.ts,
//                  the inline catalog in index.ts). The English IS the key, so an edited line
//                  shows up as NEW.
//   data / jsx     covered when meta.json holds the same srcHash; a different hash = CHANGED
//                  (printed with the translation it has now); no meta record but a value at that
//                  path in data.ts / jsx.ts = covered by hand.
//   tarot          the hooks the locale already ships (keys of DATA["tarot.headlines"]) are always
//                  in scope, plus any --hooks. So job B (more landers) reuses batch 1's reviewed
//                  deck labels and hooks instead of translating them again over the top.
//   legal          whole pages, not lines (meta.json never records them): reported per page, by
//                  the English commits made after the locale's page was last committed.
// "gone" = meta.json ids the extract no longer has (old English): harmless, counted only.
//
// --accept marks CHANGED lines whose translation still says the right thing after the English
// edit (read the "now:" text first): their meta.json hash is refreshed, nothing is translated.
// --write <run dir> freezes a run of the remaining NEW + CHANGED lines (segments.jsonl,
// groups.json, run.json), so `translate.mts --run <run dir>` (or run-pipeline.sh) translates
// only those.
// --english-vs <file> compares this extract's in-scope English with another branch's extract
// (Production's, made in a worktree of origin/Production). development and Production have
// separate histories and English fixes are replayed by hand, so one can hold copy the other
// lacks; translating the stale side translates the wrong English.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const argv = process.argv.slice(2);
const arg = (k: string, d?: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const LOCALE = arg("--locale");
if (!LOCALE) throw new Error("--locale <code> is required (fr-FR, es-US, …)");
const SCOPE = arg("--scope", "fb")!.split(",");
const EXTRACT = arg("--extract", "localize/runs/extract/segments.jsonl")!;
const WRITE = arg("--write");
const ACCEPT = arg("--accept");
const VS = arg("--english-vs");
if (!fs.existsSync("scripts/l10n/translate.mts")) throw new Error("run from the repo root (the l10n clone)");
if (!fs.existsSync(EXTRACT)) throw new Error(`no extract at ${EXTRACT}: run npx tsx scripts/l10n/extract.mts first`);
const OUT = path.join("shared/l10n", LOCALE);
if (!fs.existsSync(OUT)) throw new Error(`${OUT} does not exist: a new language is job A, not drift`);

// translate.mts reads --locale at import, so the helpers below use the same scope rules as a run.
const tr = await import(pathToFileURL(path.resolve("scripts/l10n/translate.mts")).href);
const imp = async (f: string, name: string) =>
  fs.existsSync(f) ? (await import(pathToFileURL(path.resolve(f)).href))[name] ?? {} : {};

type Seg = { id: string; source: string; en: string; srcHash: string; scene: string; file?: string; twin?: string; path?: (string | number)[] };
const all: Seg[] = tr.readJsonl(EXTRACT);

const catalog: Record<string, string> = { ...(await imp(path.join(OUT, "catalog.ts"), "CATALOG")) };
const data: Record<string, any> = await imp(path.join(OUT, "data.ts"), "DATA");
const jsx: Record<string, string> = await imp(path.join(OUT, "jsx.ts"), "JSX_TEXT");
const META_FILE = path.join(OUT, "meta.json");
const meta: Record<string, string> = fs.existsSync(META_FILE) ? JSON.parse(fs.readFileSync(META_FILE, "utf8")) : {};

// Hooks: the ones already shipped + the ones asked for.
const shipped = Object.keys(data["tarot.headlines"] ?? {});
const asked: string[] = arg("--hooks") ? JSON.parse(fs.readFileSync(arg("--hooks")!, "utf8")) : [];
const hooks = new Set<string>([...shipped, ...asked]);
const fresh = asked.filter((h) => !shipped.includes(h));
const extractHooks = new Set(all.map((s) => tr.hookOf(s)).filter((h: string | null) => h && h !== "__deck"));
const unknown = asked.filter((h) => !extractHooks.has(h));
if (unknown.length) console.warn(`! not in the extract (typo, or the lander was removed): ${unknown.join(", ")}`);
const inScope: Seg[] = tr.scopeSegments(all, SCOPE, hooks);

// Hand-keyed copy in the client bundle folder: flowBCopy.ts's *_CATALOG, and pairs written
// inline in index.ts's catalog. Read statically (no import: index.ts pulls in React pages), as
// every `"English": "translation"` string pair in any object literal of those files.
// typescript is resolved from the repo (cwd), not from this skill folder.
const ts = createRequire(path.resolve("package.json"))("typescript");
const clientDir = path.join("client/src/l10n", LOCALE);
const clientFiles = fs.existsSync(clientDir) ? fs.readdirSync(clientDir) : [];
const extraFiles: string[] = [];
for (const f of clientFiles.filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))) {
  const src = ts.createSourceFile(f, fs.readFileSync(path.join(clientDir, f), "utf8"), ts.ScriptTarget.Latest, true);
  let n = 0;
  const isStr = (x: any) => x && (ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x));
  const walk = (node: any) => {
    if (ts.isPropertyAssignment(node) && isStr(node.name) && isStr(node.initializer)) { catalog[node.name.text] ??= node.initializer.text; n++; }
    ts.forEachChild(node, walk);
  };
  walk(src);
  if (n) extraFiles.push(`${f} (${n} pairs)`);
}

const at = (root: any, p: (string | number)[]) => p.reduce((o, k) => (o == null ? undefined : o[String(k)]), root);
const current = (s: Seg): string | undefined => (s.source === "data" ? at(data[s.twin!], s.path!) : s.source === "jsx" ? jsx[s.id.slice(4)] : catalog[s.en]);

const out = { new: [] as Seg[], changed: [] as Seg[], coveredByHand: [] as string[] };
const legalPages = new Map<string, string>(); // page → English file
for (const s of inScope) {
  if (s.source === "catalog") {
    if (!(s.en in catalog)) out.new.push(s);
    else if (!meta[s.id]) out.coveredByHand.push(s.id);
  } else if (s.source === "data" || s.source === "jsx") {
    if (meta[s.id] === s.srcHash) continue;
    if (meta[s.id]) { out.changed.push(s); continue; }
    if (typeof current(s) === "string") out.coveredByHand.push(s.id); else out.new.push(s);
  } else if (s.source === "legal") {
    legalPages.set(s.id.split(":")[1], s.file!);
  }
}
const extractIds = new Set(all.map((s) => s.id));
const gone = Object.keys(meta).filter((id) => !extractIds.has(id));

// --accept: the translation still fits the new English → refresh its hash, translate nothing.
let accepted: string[] = [];
if (ACCEPT) {
  const ids: string[] = fs.existsSync(ACCEPT) ? JSON.parse(fs.readFileSync(ACCEPT, "utf8")) : ACCEPT.split(",").map((x) => x.trim()).filter(Boolean);
  const byId = new Map(out.changed.map((s) => [s.id, s]));
  const bad = ids.filter((id) => !byId.has(id));
  if (bad.length) throw new Error(`--accept takes CHANGED ids from this scope only; not CHANGED: ${bad.join(", ")}`);
  for (const id of ids) meta[id] = byId.get(id)!.srcHash;
  const sorted = Object.fromEntries(Object.entries(meta).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(META_FILE, JSON.stringify(sorted, null, 1) + "\n");
  out.changed = out.changed.filter((s) => !ids.includes(s.id));
  accepted = ids;
}

const show = (list: Seg[], withNow = false) =>
  list.slice(0, 40).map((s) => {
    const now = withNow ? `\n     now: ${JSON.stringify((current(s) ?? "").slice(0, 110))}` : "";
    return `  ${s.id}  [${s.scene.slice(0, 60)}]\n     en:  ${JSON.stringify(s.en.slice(0, 110))}${now}`;
  }).join("\n");
const more = (list: Seg[]) => (list.length > 40 ? `\n  … ${list.length - 40} more` : "");
const tarotNote = SCOPE.includes("tarot")
  ? ` · hooks: ${shipped.length} shipped${asked.length ? ` + ${fresh.length} new${asked.length > fresh.length ? ` (${asked.length - fresh.length} of --hooks already shipped)` : ""}` : ""}`
  : "";
console.log(`${LOCALE} · scope ${SCOPE.join(",")}${tarotNote} · ${inScope.length} English lines in scope`);
if (extraFiles.length) console.log(`hand-keyed catalogs counted: ${extraFiles.join(", ")}`);
console.log(`\nNEW (no translation): ${out.new.length}\n${show(out.new)}${more(out.new)}`);
console.log(`\nCHANGED (English moved since assembly; "now" is the translation it has today): ${out.changed.length}\n${show(out.changed, true)}${more(out.changed)}`);
if (accepted.length) console.log(`\naccepted (hash refreshed in ${META_FILE}, translation kept): ${accepted.length}`);
console.log(`\ncovered by hand (no meta record, translation present): ${out.coveredByHand.length}`);
console.log(`gone (translated, English no longer in the extract): ${gone.length}`);

if (VS) {
  const other = new Map<string, string>((tr.readJsonl(VS) as Seg[]).map((x) => [x.id, x.en]));
  const mineIds = new Set(inScope.map((x) => x.id));
  const differs = inScope.filter((x) => other.has(x.id) && other.get(x.id) !== x.en);
  const onlyHere = inScope.filter((x) => !other.has(x.id));
  // a catalog id is the hash of its English, so an edited catalog line is one id on each side
  const otherScoped = (tr.scopeSegments(tr.readJsonl(VS), SCOPE, hooks) as Seg[]).filter((x) => !mineIds.has(x.id));
  console.log(`\nENGLISH vs ${VS}: ${differs.length} lines differ, ${onlyHere.length} only in this extract, ${otherScoped.length} only in the other`);
  for (const x of differs.slice(0, 20)) console.log(`  ${x.id}\n     here:  ${JSON.stringify(x.en.slice(0, 100))}\n     other: ${JSON.stringify(other.get(x.id)!.slice(0, 100))}`);
  for (const x of onlyHere.slice(0, 20)) console.log(`  only here  ${x.id}  ${JSON.stringify(x.en.slice(0, 90))}`);
  for (const x of otherScoped.slice(0, 20)) console.log(`  only other ${x.id}  ${JSON.stringify(x.en.slice(0, 90))}`);
}

// Legal pages are whole files: the locale's page vs the English commits made after it.
if (legalPages.size) {
  const git = (...a: string[]) => { try { return execFileSync("git", a, { encoding: "utf8" }).trim(); } catch { return ""; } };
  console.log(`\nLEGAL (whole pages, compared by git history):`);
  for (const [page, enFile] of legalPages) {
    const mine = clientFiles.find((f) => f.startsWith(page) && /\.tsx$/.test(f));
    if (!mine) { console.log(`  ${page}: no ${LOCALE} page in ${clientDir}: the English page is served`); continue; }
    const myFile = path.join(clientDir, mine);
    const myCommit = git("log", "-1", "--format=%H", "--", myFile);
    const since = myCommit ? git("log", "--format=%h %cs %s", `${myCommit}..HEAD`, "--", enFile) : "";
    const dirty = git("status", "--porcelain", "--", enFile);
    const lines = [since && since.split("\n").map((l) => `      ${l}`).join("\n"), dirty && `      (uncommitted edits to ${enFile})`].filter(Boolean);
    console.log(`  ${page}: ${mine} last committed ${myCommit ? git("log", "-1", "--format=%cs", myCommit) : "never"}; ` +
      (lines.length ? `English changed since:\n${lines.join("\n")}` : "English unchanged since"));
  }
}

if (WRITE) {
  const todo = [...out.new, ...out.changed];
  if (!todo.length) { console.log("\nnothing to translate; no run written"); process.exit(0); }
  if (fs.existsSync(path.join(WRITE, "groups.json"))) throw new Error(`${WRITE} already holds a frozen run`);
  fs.mkdirSync(WRITE, { recursive: true });
  fs.writeFileSync(path.join(WRITE, "segments.jsonl"), todo.map((s) => JSON.stringify(s)).join("\n") + "\n");
  const groups = tr.callGroups(todo);
  fs.writeFileSync(path.join(WRITE, "groups.json"), JSON.stringify(groups, null, 1));
  fs.writeFileSync(path.join(WRITE, "run.json"), JSON.stringify({ locale: LOCALE, drift: true, scope: SCOPE.join(","), hooks: [...hooks], newHooks: fresh, new: out.new.length, changed: out.changed.length, accepted, at: new Date().toISOString() }, null, 1));
  console.log(`\nfrozen ${todo.length} lines in ${groups.length} calls → ${WRITE}${legalPages.size ? " (legal pages are never frozen: see LEGAL above)" : ""}\nnext: bash <skill>/scripts/run-pipeline.sh ${LOCALE} ${WRITE}`);
}
