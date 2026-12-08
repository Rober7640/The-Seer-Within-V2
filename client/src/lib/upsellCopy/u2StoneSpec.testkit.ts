// Test-only: reads a /fb Upsell 2 stone script (docs/superpowers/specs/2026-12-07-v1-fb-u2-
// stone-2026-*.md) and builds, from the script ALONE, what each topic's copy must say. Used by
// fbU2Crackle.test.ts and fbU2Rose.test.ts so neither copy file can drift from its script.
// Never imported by app code.

import { readFileSync } from "node:fs";
import type { Bucket } from "@shared/types";

export interface Reply {
  text: string;
  value: string;
}
interface Section {
  bubbles: string[];
  question?: string;
  replies: Reply[];
  fallback?: string;
}

export interface ParsedScript {
  main: Record<string, Section>;
  topics: Record<string, Record<string, string[]>>;
  notes: string;
}

export function readScript(file: string): ParsedScript {
  const md = readFileSync(new URL(`../../../../docs/superpowers/specs/${file}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const main: Record<string, Section> = {};
  const topics: Record<string, Record<string, string[]>> = {};
  let mode: "head" | "main" | "topics" | "notes" = "head";
  let cur: Section | null = null;
  let topic: Record<string, string[]> | null = null;
  let label: string | null = null;
  for (const line of md.split("\n")) {
    if (line.startsWith("## ")) {
      const name = line.slice(3).trim();
      if (name === "OTHER TOPICS") mode = "topics";
      else if (name === "NOTES FOR BUILD") mode = "notes";
      else {
        mode = "main";
        cur = main[name] = { bubbles: [], replies: [] };
      }
      continue;
    }
    if (mode === "main" && cur) {
      if (line.startsWith("- [AI:")) continue;
      else if (line.startsWith("  - fallback: ")) cur.fallback = line.slice("  - fallback: ".length);
      else if (line.startsWith("- ")) cur.bubbles.push(line.slice(2));
      else if (line.startsWith("? ")) cur.question = line.slice(2);
      else if (line.startsWith("* ")) {
        const [value, text] = line.slice(2).split(" | ");
        cur.replies.push({ text, value });
      }
    } else if (mode === "topics") {
      if (line.startsWith("### ")) {
        topic = topics[line.slice(4).trim()] = {};
        label = null;
      } else if (topic && /^\S.*:$/.test(line)) {
        label = line.slice(0, -1);
        topic[label] = [];
      } else if (topic && label && line.startsWith("- ")) topic[label].push(line.slice(2));
    }
  }
  return { main, topics, notes: md.slice(md.indexOf("## NOTES FOR BUILD")) };
}

const ARRAY_FIELDS = [
  "PATH_A_OPEN",
  "PATH_B_OPEN",
  "GAP",
  "INTRODUCE",
  "STONES",
  "RITUAL_INSTRUCTION",
  "WHAT_RECEIVE",
  "SOCIAL_PROOF",
  "PRICE",
  "URGENCY",
  "DOWNSELL",
  "SUCCESS",
  "SUCCESS_HAS_SHIPPING",
  "SUCCESS_NEEDS_SHIPPING",
  "SHIPPING_CONFIRMED",
  "SOFT_DECLINE",
] as const;

export type Expected = Record<string, unknown> & {
  AFTER_Q1: Record<string, string[]>;
  AFTER_Q2: Record<string, string[]>;
  AFTER_Q3: Record<string, string[]>;
};

/** "2", "4 and 6", "1 to 4" → zero-based indexes. */
function indexes(spec: string): number[] {
  const range = /^(\d+) to (\d+)$/.exec(spec);
  if (range) {
    const out: number[] = [];
    for (let i = Number(range[1]); i <= Number(range[2]); i++) out.push(i - 1);
    return out;
  }
  return spec.match(/\d+/g)!.map((n) => Number(n) - 1);
}

/** What the copy must say for one topic: love is the main script; OTHER TOPICS swaps lines. */
export function expectedFor(s: ParsedScript, topic: Bucket): Expected {
  const sec = (name: string) => {
    const x = s.main[name];
    if (!x) throw new Error(`script has no section ${name}`);
    return x;
  };
  const e: Expected = { AFTER_Q1: {}, AFTER_Q2: {}, AFTER_Q3: {} };
  for (const f of ARRAY_FIELDS) e[f] = [...sec(f).bubbles];
  e.RITUAL_PATH_A_EXTRA = sec("RITUAL_PATH_A_EXTRA").bubbles[0];
  for (const n of [1, 2, 3]) {
    e[`QUESTION_${n}`] = sec(`Q${n}`).question;
    e[`QUESTION_${n}_REPLIES`] = sec(`Q${n}`).replies;
    const after = e[`AFTER_Q${n}` as "AFTER_Q1"];
    for (const [name, x] of Object.entries(s.main)) {
      const m = new RegExp(`^AFTER_Q${n} (\\w+)$`).exec(name);
      if (m) after[m[1]] = [...x.bubbles];
    }
  }
  e.revealFallback = sec("MANIFEST_REVEAL").fallback;
  e.personalizeFallback = sec("MANIFEST_PERSONALIZE").fallback;
  if (topic === "love") return e;

  for (const [label, lines] of Object.entries(s.topics[topic] ?? {})) {
    let m: RegExpExecArray | null;
    if ((m = /^(\w+) bubbles? (.+)$/.exec(label))) {
      const arr = e[m[1]] as string[];
      if (!Array.isArray(arr)) throw new Error(`unknown swap ${label}`);
      const idx = indexes(m[2]);
      if (idx.length !== lines.length) throw new Error(`swap ${label}: ${idx.length} slots, ${lines.length} lines`);
      idx.forEach((i, k) => (arr[i] = lines[k]));
    } else if ((m = /^Q(\d) \(buttons stay\)$/.exec(label))) {
      e[`QUESTION_${m[1]}`] = lines[0];
    } else if (label === "REVEAL fallback") e.revealFallback = lines[0];
    else if (label === "PERSONALIZE fallback") e.personalizeFallback = lines[0];
    else if (label === "RITUAL_PATH_A_EXTRA") e.RITUAL_PATH_A_EXTRA = lines[0];
    else if ((m = /^AFTER_Q(\d) (\w+), bubble (\d+)$/.exec(label))) {
      const after = e[`AFTER_Q${m[1]}` as "AFTER_Q1"];
      after[m[2]] = [...after[m[2]]];
      after[m[2]][Number(m[3]) - 1] = lines[0];
    } else throw new Error(`unknown topic label ${label}`);
  }
  return e;
}

/** Every string a copy object says (bubbles, questions, buttons, fallbacks, card text). */
export function allStrings(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => allStrings(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => allStrings(x, out));
  return out;
}
