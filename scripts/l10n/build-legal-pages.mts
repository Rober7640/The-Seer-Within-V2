// Build the Mexican Spanish (es-US) legal pages from the English ones + the run's final.json.
//
//   npx tsx scripts/l10n/build-legal-pages.mts <run dir> client/src/l10n/es-US [--dry]   (from the repo root)
//
// Walks each English page EXACTLY as scripts/l10n/extract.mts legalRuns() does (same
// order, same run boundaries), so run i of PrivacyPage is segment legal:PrivacyPage:i.
// Each run's children are replaced by the Spanish text, with:
//   {eN}         → the ORIGINAL expression / self-closing element (from segment.exprs)
//   <br/>        → <br />
//   <tag>…</tag> → the ORIGINAL inline element's opening/closing tags (attributes kept),
//                  matched per tag name in order; a count mismatch is a hard error.
// String literals (document.title) are replaced in place.
// Everything else in the file (layout, classes, links, imports) is the English file.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const ROOT = process.cwd();
const require = createRequire(path.join(ROOT, "package.json"));
const ts = require("typescript") as typeof import("typescript");

const [runDir, outDir] = process.argv.slice(2);
const dry = process.argv.includes("--dry");
const segs = new Map<string, any>(
  fs.readFileSync(path.join(runDir, "segments.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)).map((s) => [s.id, s]),
);
const final: Record<string, string> = JSON.parse(fs.readFileSync(path.join(runDir, "final.json"), "utf8"));

const INLINE = new Set(["strong", "b", "em", "i", "u", "a", "Link", "span", "code", "br", "small", "sup"]);
const tagName = (el: any) => (ts.isJsxElement(el) ? el.openingElement.tagName : el.tagName).getText();

function decode(s: string) {
  return s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'");
}
function foldLiteral(e: any): string | null {
  if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) return e.text;
  return null;
}
function isClassNameLike(s: string) {
  return /^[a-z0-9:\-\/\[\]#.% ]+$/.test(s) && /-/.test(s);
}

/** The original inline elements of a run, in document order, per serialized tag name. */
function inlineTags(el: any, sf: any): Map<string, { open: string; close: string }[]> {
  const m = new Map<string, { open: string; close: string }[]>();
  const walk = (children: any) => {
    for (const c of children) {
      if (ts.isJsxElement(c)) {
        const name = tagName(c) === "Link" ? "a" : tagName(c).toLowerCase();
        const list = m.get(name) ?? m.set(name, []).get(name)!;
        list.push({ open: c.openingElement.getText(sf), close: c.closingElement.getText(sf) });
        walk(c.children);
      }
    }
  };
  walk(el.children);
  return m;
}

/** Spanish serialized run → JSX source. */
function toJsx(es: string, seg: any, tags: Map<string, { open: string; close: string }[]>, id: string): string {
  const exprs: string[] = seg.exprs ?? [];
  const used = new Map<string, number>();
  const stack: string[] = [];
  let out = "";
  const re = /\{e(\d+)\}|<br\s*\/>|<(\/?)([a-z]+)>/g;
  let last = 0;
  const text = (t: string) => t.replace(/[{}]/g, (c) => (c === "{" ? "{'{'}" : "{'}'}")).replace(/</g, "&lt;").replace(/>/g, "&gt;");
  for (let m; (m = re.exec(es)); ) {
    out += text(es.slice(last, m.index));
    last = re.lastIndex;
    if (m[1]) {
      const x = exprs[Number(m[1]) - 1];
      if (x === undefined) throw new Error(`${id}: {e${m[1]}} has no expression`);
      out += x.startsWith("<") ? x : `{${x}}`;
    } else if (m[0].startsWith("<br")) {
      out += "<br />";
    } else if (!m[2]) {
      const name = m[3];
      const i = used.get(name) ?? 0;
      const t = tags.get(name)?.[i];
      if (!t) throw new Error(`${id}: Spanish has more <${name}> than English`);
      used.set(name, i + 1);
      stack.push(t.close);
      out += t.open;
    } else {
      const close = stack.pop();
      if (!close) throw new Error(`${id}: unbalanced </${m[3]}>`);
      out += close;
    }
  }
  out += text(es.slice(last));
  for (const [name, list] of tags) if ((used.get(name) ?? 0) !== list.length) throw new Error(`${id}: <${name}> count ${used.get(name) ?? 0} ≠ English ${list.length}`);
  for (let i = 1; i <= exprs.length; i++) if (!es.includes(`{e${i}}`)) throw new Error(`${id}: {e${i}} dropped`);
  return out;
}

// The output folder names the locale (client/src/l10n/<code>); its components are suffixed
// with the language ("Es", "It"). es-US output is unchanged.
const LOCALE = path.basename(path.resolve(outDir));
const SUF = LOCALE.slice(0, 1).toUpperCase() + LOCALE.slice(1, 2).toLowerCase();
const PAGES = [
  ["client/src/pages/PrivacyPage.tsx", "PrivacyPage", `PrivacyPage${SUF}`, "legal.privacy"],
  ["client/src/pages/TermsPage.tsx", "TermsPage", `TermsPage${SUF}`, "legal.terms"],
  ["client/src/pages/RefundPage.tsx", "RefundPage", `RefundPage${SUF}`, "legal.refund"],
] as const;

let problems = 0;
for (const [rel, base, comp, key] of PAGES) {
  const abs = path.join(ROOT, rel);
  const src = fs.readFileSync(abs, "utf8");
  const sf = ts.createSourceFile(abs, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const edits: { start: number; end: number; text: string }[] = [];
  let i = 0;
  const hasOwnText = (el: any) => el.children.some((c: any) => (ts.isJsxText(c) && /[A-Za-z]{2,}/.test(c.text)) || (ts.isJsxExpression(c) && !!c.expression && /[A-Za-z]{2,}/.test(foldLiteral(c.expression) ?? "")));
  const insideTextBlock = (el: any) => {
    for (let n = el.parent; n; n = n.parent) if (ts.isJsxElement(n) && hasOwnText(n)) return true;
    return false;
  };
  // Same run test as extract.mts (serialize, then require letters).
  const serializedHasLetters = (el: any) => /[A-Za-z]{2,}/.test(decode(el.children.map((c: any) => c.getText(sf)).join("")));
  sf.forEachChild(function visit(node: any) {
    if (ts.isJsxElement(node) && hasOwnText(node) && !(INLINE.has(tagName(node)) && insideTextBlock(node))) {
      if (serializedHasLetters(node)) {
        const id = `legal:${base}:${i++}`;
        const seg = segs.get(id);
        const es = final[id];
        if (!seg) { console.error(`MISSING SEGMENT ${id}`); problems++; return; }
        if (typeof es !== "string") { console.error(`NO SPANISH ${id}: ${seg.en.slice(0, 60)}`); problems++; return; }
        try {
          const kids = node.children;
          const start = kids.length ? kids[0].getFullStart() : node.openingElement.getEnd();
          const end = kids.length ? kids[kids.length - 1].getEnd() : start;
          edits.push({ start, end, text: toJsx(es, seg, inlineTags(node, sf), id) });
        } catch (e) {
          console.error(String(e)); problems++;
        }
      }
      return;
    }
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && !ts.isJsxAttribute(node.parent) && !ts.isImportDeclaration(node.parent) && /\s/.test(node.text) && /[A-Za-z]{2,}/.test(node.text) && !isClassNameLike(node.text)) {
      const id = `legal:${base}:${i++}`;
      const es = final[id];
      if (typeof es !== "string") { console.error(`NO SPANISH ${id}`); problems++; }
      else edits.push({ start: node.getStart(sf), end: node.getEnd(), text: `'${es.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'` });
    }
    node.forEachChild(visit);
  });
  // Every segment of this page must have been placed exactly once.
  const total = [...segs.keys()].filter((k) => k.startsWith(`legal:${base}:`)).length;
  if (i !== total) { console.error(`${base}: walked ${i} runs, run has ${total} segments`); problems++; }
  let out = src;
  for (const e of edits.sort((a, b) => b.start - a.start)) out = out.slice(0, e.start) + e.text + out.slice(e.end);
  out = out.replace(`export default function ${base}(`, `export default function ${comp}(`);
  const header = LOCALE !== "es-US"
    ? `// ${LOCALE} ${base}: a WHOLE-PAGE twin, registered under "${key}" in the ${LOCALE} bundle and\n` +
      `// served via localizedPage (App.tsx). A FAITHFUL translation of ${rel}, built from the English\n` +
      `// page + funnel-localize run ${path.basename(runDir)}. NOT adapted to this market's law\n` +
      `// (localize/locales/${LOCALE}/legal.md). Not reviewed by a lawyer.\n`
    :
    `// Mexican Spanish (es-US) ${base} — a WHOLE-PAGE twin, registered under "${key}" in the\n` +
    `// es-US bundle and served to /fb?lang=es visitors via localizedPage (App.tsx).\n` +
    `// A FAITHFUL translation of ${rel}: same US market, same law, same terms\n` +
    `// (localize/locales/es-US/legal.md: translate, never change the law). Built from the\n` +
    `// English page + funnel-localize run ${path.basename(runDir)}; when the English page\n` +
    `// changes, re-run and rebuild. Not reviewed by a lawyer.\n`;
  const target = path.join(outDir, `${comp}.tsx`);
  console.log(`${comp}: ${edits.length} runs replaced (${total} segments)`);
  if (!dry) fs.writeFileSync(target, header + out);
}
if (problems) { console.error(`${problems} problem(s)`); process.exit(1); }
