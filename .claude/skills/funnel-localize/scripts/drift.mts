// funnel-localize job C: which English lines a locale no longer covers.
//
//   npx tsx <skill>/scripts/drift.mts --locale fr-FR [--scope fb[,tarot,legal]] [--hooks hooks.json]
//                                     [--extract localize/runs/extract/segments.jsonl] [--write <run dir>]
//
// Run from the repo root (the l10n clone) AFTER a fresh `npx tsx scripts/l10n/extract.mts`.
// Compares the extract, cut to the scope the same way translate.mts --run cuts it, with what
// the locale ships:
//   catalog lines  covered when the English text is a key of shared/l10n/<locale>/catalog.ts, or
//                  a string pair in client/src/l10n/<locale>/*.ts (hand-keyed copy: flowBCopy.ts,
//                  the inline catalog in index.ts). The English IS the key, so an edited line
//                  shows up as NEW.
//   data / jsx     covered when meta.json holds the same srcHash; a different hash = CHANGED; no
//                  meta record but a value at that path in data.ts / jsx.ts = covered by hand.
//   legal          reported only when --scope includes legal (legal pages are built separately).
// "gone" = meta.json ids the extract no longer has (old English): harmless, counted only.
//
// --write <run dir> freezes a run of the NEW + CHANGED lines (segments.jsonl, groups.json,
// run.json), so `translate.mts --run <run dir>` (or run-pipeline.sh) translates only those.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const argv = process.argv.slice(2);
const arg = (k: string, d?: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const LOCALE = arg("--locale");
if (!LOCALE) throw new Error("--locale <code> is required (fr-FR, es-US, …)");
const SCOPE = arg("--scope", "fb")!.split(",");
const EXTRACT = arg("--extract", "localize/runs/extract/segments.jsonl")!;
const WRITE = arg("--write");
if (!fs.existsSync("scripts/l10n/translate.mts")) throw new Error("run from the repo root (the l10n clone)");
if (!fs.existsSync(EXTRACT)) throw new Error(`no extract at ${EXTRACT}: run npx tsx scripts/l10n/extract.mts first`);
const OUT = path.join("shared/l10n", LOCALE);
if (!fs.existsSync(OUT)) throw new Error(`${OUT} does not exist: a new language is job A, not drift`);

// translate.mts reads --locale at import, so the helpers below use the same scope rules as a run.
const tr = await import(pathToFileURL(path.resolve("scripts/l10n/translate.mts")).href);
const imp = async (f: string, name: string) =>
  fs.existsSync(f) ? (await import(pathToFileURL(path.resolve(f)).href))[name] ?? {} : {};

type Seg = { id: string; source: string; en: string; srcHash: string; scene: string; twin?: string; path?: (string | number)[] };
const all: Seg[] = tr.readJsonl(EXTRACT);
const hooks = new Set<string>(arg("--hooks") ? JSON.parse(fs.readFileSync(arg("--hooks")!, "utf8")) : []);
if (SCOPE.includes("tarot") && !hooks.size) console.warn("! --scope tarot without --hooks: only deck labels are in scope");
const inScope: Seg[] = tr.scopeSegments(all, SCOPE, hooks);

const catalog: Record<string, string> = { ...(await imp(path.join(OUT, "catalog.ts"), "CATALOG")) };
// Hand-keyed copy in the client bundle folder: flowBCopy.ts's *_CATALOG, and pairs written
// inline in index.ts's catalog. Read statically (no import: index.ts pulls in React pages), as
// every `"English": "translation"` string pair in any object literal of those files.
// resolved from the repo (cwd), not from this skill folder
const ts = createRequire(path.resolve("package.json"))("typescript");
const clientDir = path.join("client/src/l10n", LOCALE);
const extraFiles: string[] = [];
if (fs.existsSync(clientDir)) {
  for (const f of fs.readdirSync(clientDir).filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))) {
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
}
const data: Record<string, any> = await imp(path.join(OUT, "data.ts"), "DATA");
const jsx: Record<string, string> = await imp(path.join(OUT, "jsx.ts"), "JSX_TEXT");
const meta: Record<string, string> = fs.existsSync(path.join(OUT, "meta.json")) ? JSON.parse(fs.readFileSync(path.join(OUT, "meta.json"), "utf8")) : {};

const at = (root: any, p: (string | number)[]) => p.reduce((o, k) => (o == null ? undefined : o[String(k)]), root);

const out = { new: [] as Seg[], changed: [] as Seg[], coveredByHand: [] as string[] };
for (const s of inScope) {
  if (s.source === "catalog") {
    if (!(s.en in catalog)) out.new.push(s);
    else if (!meta[s.id]) out.coveredByHand.push(s.id);
  } else if (s.source === "data" || s.source === "jsx") {
    if (meta[s.id] === s.srcHash) continue;
    if (meta[s.id]) { out.changed.push(s); continue; }
    const v = s.source === "data" ? at(data[s.twin!], s.path!) : jsx[s.id.slice(4)];
    if (typeof v === "string") out.coveredByHand.push(s.id); else out.new.push(s);
  } else if (s.source === "legal") {
    if (meta[s.id] !== s.srcHash) (meta[s.id] ? out.changed : out.new).push(s);
  }
}
const extractIds = new Set(all.map((s) => s.id));
const gone = Object.keys(meta).filter((id) => !extractIds.has(id));

const show = (list: Seg[]) => list.slice(0, 40).map((s) => `  ${s.id}  [${s.scene.slice(0, 60)}]\n     ${JSON.stringify(s.en.slice(0, 110))}`).join("\n");
console.log(`${LOCALE} · scope ${SCOPE.join(",")}${hooks.size ? ` · ${hooks.size} hooks` : ""} · ${inScope.length} English lines in scope`);
if (extraFiles.length) console.log(`hand-keyed catalogs counted: ${extraFiles.join(", ")}`);
console.log(`\nNEW (no translation): ${out.new.length}\n${show(out.new)}${out.new.length > 40 ? `\n  … ${out.new.length - 40} more` : ""}`);
console.log(`\nCHANGED (English moved since assembly): ${out.changed.length}\n${show(out.changed)}${out.changed.length > 40 ? `\n  … ${out.changed.length - 40} more` : ""}`);
console.log(`\ncovered by hand (no meta record, translation present): ${out.coveredByHand.length}`);
console.log(`gone (translated, English no longer in the extract): ${gone.length}`);

if (WRITE) {
  const todo = [...out.new, ...out.changed];
  if (!todo.length) { console.log("\nnothing to translate; no run written"); process.exit(0); }
  if (fs.existsSync(path.join(WRITE, "groups.json"))) throw new Error(`${WRITE} already holds a frozen run`);
  fs.mkdirSync(WRITE, { recursive: true });
  fs.writeFileSync(path.join(WRITE, "segments.jsonl"), todo.map((s) => JSON.stringify(s)).join("\n") + "\n");
  const groups = tr.callGroups(todo);
  fs.writeFileSync(path.join(WRITE, "groups.json"), JSON.stringify(groups, null, 1));
  fs.writeFileSync(path.join(WRITE, "run.json"), JSON.stringify({ locale: LOCALE, drift: true, scope: SCOPE.join(","), hooks: [...hooks], new: out.new.length, changed: out.changed.length, at: new Date().toISOString() }, null, 1));
  console.log(`\nfrozen ${todo.length} lines in ${groups.length} calls → ${WRITE}\nnext: bash <skill>/scripts/run-pipeline.sh ${LOCALE} ${WRITE}`);
}
