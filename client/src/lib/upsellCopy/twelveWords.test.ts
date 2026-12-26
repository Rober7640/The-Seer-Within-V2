// Offer 14 — The Twelve Words: U1 + U2 copy.
//
//   npx vitest run client/src/lib/upsellCopy/twelveWords.test.ts
//
// Spec: improve-v1/v1-one-time-BEs/docs/14/upsells/14-U1a + 14-U2a. The walks follow useUpsellChat
// and useUpsell2Chat stage by stage, and fail if any string a 14 buyer can see carries a banned
// word, a blank token, a stage nothing routes to, or a line V1 owned that changed.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Upsell1Chain, Upsell2Chain } from './types';
import { V1_UPSELL1, V1_UPSELL2 } from './v1';
import { TWELVE_WORDS_UPSELL1 as U1, TWELVE_WORDS_UPSELL2 as U2 } from './twelveWords';
import { BACKEND_UPSELL_PITCH } from '../backendOffers';
import { detectQ1Intent } from '../upsellMessages';
import { upsell2Intent } from './questions';
import { U2_BRACELET_INFO } from '@shared/u2Bracelets';
import { BACKEND_OFFER_CATALOG } from '@shared/backendOffers';
import { BACKEND_UPSELLS } from '../../../../server/lib/backendCustomerList';

const file = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const flat = (s: string) =>
  s.replace(/^>\s?/gm, ' ').replace(/`/g, '').replace(/\*\*/g, '').replace(/\s+/g, ' ');
const DOCS = '../../../../improve-v1/v1-one-time-BEs/docs/14/upsells';
const U1A = flat(file(`${DOCS}/14-U1a-opening-beats.md`));
const U2A = flat(file(`${DOCS}/14-U2a-opening-beats.md`));

// The letter she has just read. Lorraine's sentences and the dance band are held to it.
const LETTER = flat(file('../../../../improve-v1/v1-one-time-BEs/docs/14/sales-emails/14-E1-esl-v1.txt'));

const values = (r: Record<string, string[]>) => Object.values(r).flat();

function walkU1() {
  const strings: string[] = [];
  const visited: string[] = [];
  let stage = 'CONFIRMATION';
  for (let guard = 0; guard < 60; guard++) {
    visited.push(stage);
    switch (stage) {
      case 'CONFIRMATION':
      case 'GAP':
      case 'RISK':
      case 'SOLUTION':
      case 'LAVA_INTRO':
      case 'RITUAL':
      case 'FEEL':
      case 'DELIVERY':
        strings.push(...(U1[stage] as string[]));
        break;
      case 'QUESTION_1':
        strings.push(U1.QUESTION_1, ...U1.QUESTION_1_REPLIES.map((r) => r.text));
        stage = 'AFTER_Q1';
        continue;
      case 'AFTER_Q1':
        strings.push(...values(U1.AFTER_Q1));
        break;
      case 'BUCKET':
        strings.push(...U1.bucketMessages(undefined, null));
        break;
      case 'OFFER':
        strings.push(
          ...U1.OFFER,
          U1.acceptLabel,
          U1.ctaReassurance!,
          U1.priceNoteItem!,
          U1.shippingLabel!,
          ...U1.DOWNSELL!,
          U1.downsellAcceptLabel!,
          U1.downsellDeclineLabel!,
          ...U1.SUCCESS,
          ...U1.SHIPPING_CONFIRMED,
          ...U1.SOFT_DECLINE,
          ...Object.values(U1.pauses),
        );
        return { strings, visited };
      default:
        throw new Error(`U1 reached a stage whose text can't be overridden: ${stage}`);
    }
    stage = U1.chain[stage as keyof Upsell1Chain];
  }
  throw new Error('U1 chain never reached OFFER');
}

function walkU2(opener: 'PATH_A_OPEN' | 'PATH_B_OPEN') {
  const strings: string[] = [];
  const visited: string[] = [];
  let stage: string = opener;
  for (let guard = 0; guard < 60; guard++) {
    visited.push(stage);
    switch (stage) {
      case 'PATH_A_OPEN':
      case 'PATH_B_OPEN':
      case 'GAP':
      case 'INTRODUCE':
      case 'STONES':
      case 'WHAT_RECEIVE':
      case 'PRICE':
        strings.push(...(U2[stage] as string[]));
        break;
      case 'QUESTION_1':
        strings.push(U2.QUESTION_1!, ...U2.QUESTION_1_REPLIES!.map((r) => r.text));
        stage = 'AFTER_Q1';
        continue;
      case 'AFTER_Q1':
        strings.push(...values(U2.AFTER_Q1!));
        break;
      case 'RITUAL_INSTRUCTION':
        strings.push(...U2.RITUAL_INSTRUCTION);
        if (opener === 'PATH_A_OPEN') strings.push(U2.RITUAL_PATH_A_EXTRA);
        break;
      case 'URGENCY':
        strings.push(
          ...U2.URGENCY,
          ...U2.SUCCESS,
          ...(opener === 'PATH_A_OPEN' ? U2.SUCCESS_HAS_SHIPPING : []),
          ...U2.SUCCESS_NEEDS_SHIPPING,
          U2.acceptLabel!,
          U2.ctaHeadline!,
          U2.ctaPriceNote!,
          U2.downsellPriceNote!,
          U2.shippingLabel!,
          ...U2.SHIPPING_CONFIRMED,
          ...U2.DOWNSELL,
          U2.downsellDeclineLabel,
          U2.downsellReassurance!,
          ...U2.SOFT_DECLINE,
          ...Object.values(U2.pauses),
        );
        return { strings, visited };
      default:
        throw new Error(`U2 reached a stage it must not: ${stage}`);
    }
    stage = U2.chain[stage as keyof Upsell2Chain];
  }
  throw new Error('U2 chain never reached URGENCY');
}

const u1 = walkU1();
const a = walkU2('PATH_A_OPEN');
const b = walkU2('PATH_B_OPEN');
const every = [...new Set([...u1.strings, ...a.strings, ...b.strings])];

const V1_LINES = new Set<string>(
  [V1_UPSELL1, V1_UPSELL2].flatMap((copy) =>
    Object.values(copy).flatMap((v) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : typeof v === 'string' ? [v] : [])),
  ),
);
// The one V1 line that isn't word for word: "Same 30-day guarantee" has nothing before it on 14.
V1_LINES.add(V1_UPSELL2.PRICE[1].replace(/^Same /, "There's a "));

describe('registered', () => {
  it('both conversations hang off the offer', () => {
    expect(BACKEND_UPSELL_PITCH['twelve-words']).toEqual({ upsell1: U1, upsell2: U2 });
  });
});

describe('the route', () => {
  it('U1 asks one question', () => {
    expect(u1.visited).toEqual([
      'CONFIRMATION', 'GAP', 'RISK', 'QUESTION_1', 'AFTER_Q1', 'SOLUTION', 'LAVA_INTRO', 'RITUAL',
      'FEEL', 'BUCKET', 'DELIVERY', 'OFFER',
    ]);
  });

  it('U2 asks one question, and skips the AI stages and the social proof, on either path', () => {
    const route = ['GAP', 'QUESTION_1', 'AFTER_Q1', 'INTRODUCE', 'STONES', 'RITUAL_INSTRUCTION', 'WHAT_RECEIVE', 'PRICE', 'URGENCY'];
    expect(a.visited).toEqual(['PATH_A_OPEN', ...route]);
    expect(b.visited).toEqual(['PATH_B_OPEN', ...route]);
  });

  it('the pauses are where the specs put them', () => {
    expect(U1.pauses).toEqual({ RITUAL: "I'm listening", BUCKET: 'Tell me' });
    expect(U2.pauses).toEqual({ STONES: "I'm listening" });
  });

  it('every button lands on its own branch: the hook reads the words, not the value', () => {
    for (const r of U1.QUESTION_1_REPLIES) expect(detectQ1Intent(r.text), r.text).toBe(r.value);
    for (const r of U2.QUESTION_1_REPLIES!) expect(upsell2Intent(U2, 1)(r.text), r.text).toBe(r.value);
    for (const after of [U1.AFTER_Q1, U2.AFTER_Q1!]) {
      expect(Object.keys(after).sort()).toEqual(['default', 'maybe', 'unsure', 'yes']);
    }
  });
});

describe('word for word', () => {
  it('every line that is not V1’s is in the spec', () => {
    const inSpec = `${U1A} ${U2A}`;
    const missing = every.filter((s) => !V1_LINES.has(s) && !inSpec.includes(flat(s)));
    expect(missing).toEqual([]);
  });

  it('V1 lines kept by reference are V1’s, unedited', () => {
    expect(U1.RITUAL[0]).toBe(V1_UPSELL1.RITUAL[0]);
    expect(U1.RITUAL[2]).toBe(V1_UPSELL1.RITUAL[2]);
    expect(U1.RITUAL[5]).toBe(V1_UPSELL1.RITUAL[7]);
    expect(U1.DELIVERY[0]).toBe(V1_UPSELL1.DELIVERY[0]);
    expect(U2.PRICE[1]).toBe(V1_UPSELL2.PRICE[1].replace('Same', "There's a"));
    expect(U2.PRICE[1]).toContain('30-day guarantee');
  });

  it('the bucket block ignores the bucket', () => {
    expect(U1.bucketMessages('money', 'Tom')).toEqual(U1.bucketMessages(undefined, null));
  });

  it('"Friend" is a placeholder on both', () => {
    expect(U1.placeholderNames).toEqual(['Friend']);
    expect(U2.placeholderNames).toEqual(['Friend']);
  });
});

describe('the bracelet she sees is the one she is charged for', () => {
  const offer = BACKEND_OFFER_CATALOG['twelve-words'];

  it('U1: the quartz photo, words and product', () => {
    expect(U1.stoneImage).toBe('/products/crackle-quartz-1.jpg');
    expect(U1.stoneImage).toBe(U2_BRACELET_INFO.crackle.image);
    expect(U1.priceNoteItem).toBe('your clear quartz bracelet');
    expect(BACKEND_UPSELLS[offer.upsell1Product!].name).toMatch(/quartz/i);
  });

  it('U2: the citrine photo, words and product', () => {
    expect(U2.braceletImage).toMatch(/citrine-wish-bracelet/);
    expect(U2.shippingLabel).toBe('Citrine Bracelet');
    expect(BACKEND_UPSELLS[offer.upsell2Product!].name).toMatch(/citrine/i);
    // `bracelet` is the /fb stone test's own switch, for V1's endpoint only.
    expect(U2.bracelet).toBeUndefined();
  });

  it('U2’s typed prices are the server’s, and U1 types none', () => {
    const { priceCents, downsellCents } = BACKEND_UPSELLS[offer.upsell2Product!];
    const full = `$${priceCents / 100}`;
    const down = `$${downsellCents! / 100}`;
    expect(U2.PRICE[0]).toContain(full);
    expect(U2.ctaPriceNote).toContain(full);
    expect(U2.DOWNSELL.join(' ')).toContain(down);
    expect(U2.downsellPriceNote).toContain(down);
    expect(u1.strings.filter((s) => /\$\d/.test(s))).toEqual([]);
  });

  it('nothing from the lava stone or the eight stones is left', () => {
    expect(every.filter((s) => /\blava\b|volcan|manifest|eight|aventurine|amethyst|tiger|hematite|pyrite|malachite|\bwish/i.test(s))).toEqual([]);
  });

  it('Path B never mentions the quartz, or her no', () => {
    expect(b.strings.filter((s) => /quartz|declin|protect|clearing|\bboth\b|second bracelet|on the left/i.test(s))).toEqual([]);
    expect(a.strings.some((s) => /quartz/i.test(s))).toBe(true);
  });

  it('left for the quartz, right for the citrine', () => {
    expect(u1.strings.some((s) => /left wrist/.test(s))).toBe(true);
    expect(u1.strings.filter((s) => /right wrist/.test(s))).toEqual([]);
    expect(b.strings.some((s) => /right wrist/.test(s))).toBe(true);
    expect(b.strings.filter((s) => /left wrist/.test(s))).toEqual([]);
  });
});

describe('every string a 14 buyer can be shown', () => {
  it('the walk really covers the flow', () => {
    expect(every.length).toBeGreaterThan(80);
  });

  // "Clearing" is let through once, in the line Joel approved on 2026-12-26.
  it('no banned word', () => {
    const approved = 'Clearing is about the past. Protection is about the present. But what about what comes next?';
    expect(U2.PATH_A_OPEN).toContain(approved);
    const banned = /\bnumerolog|\bjourney|\benergy|\benergies|\bclearing|\bcleared\b|our conversation|the universe|\bveil\b|\bblock\b/i;
    expect(every.filter((s) => s !== approved && banned.test(s))).toEqual([]);
  });

  it('no em dash, no capitals for shouting', () => {
    expect(every.filter((s) => /[—–]/.test(s))).toEqual([]);
    expect(every.filter((s) => /\b[A-Z]{2,}\b/.test(s))).toEqual([]);
  });

  // Joel, 2026-12-26: the packers can't, and the capsule isn't mentioned.
  it('nothing personal in or on the bracelet, and nothing we can’t say ships with it', () => {
    expect(every.filter((s) => /\bslip\b|\bpaper\b|engrav|inscri|capsule|scroll|\btube\b/i.test(s))).toEqual([]);
    expect(every.filter((s) => /pouch|\bcard explaining|\bguide\b|\d+ beads|(?:eight|ten|twelve|twenty)\w* beads/i.test(s))).toEqual([]);
  });

  it('numbers stay hidden, and nothing promises money or health', () => {
    expect(every.filter((s) => /\bnumbers?\b|\badds? up\b|life path|vowel/i.test(s))).toEqual([]);
    expect(every.filter((s) => /\bmoney\b|\brich|wealth|abundance|\bluck|\bheal|\bcure/i.test(s))).toEqual([]);
  });

  // Joel, 2026-12-26: the words and the why, never the person.
  it('nothing about who said it, and nothing that says which way the fork went', () => {
    expect(every.filter((s) => /who said|whoever said|whose words|who it was/i.test(s))).toEqual([]);
    expect(every.filter((s) => /to protect you\b|keep you small|kept you small/i.test(s))).toEqual([]);
  });

  it('her birth name is mentioned on U2 only, and never her date', () => {
    expect(u1.strings.filter((s) => /birth|born on/i.test(s))).toEqual([]);
    expect(every.filter((s) => /birthday|date of birth|born on/i.test(s))).toEqual([]);
  });

  it('no token nothing fills in, and U2 (which has no price token) uses none', () => {
    expect(every.filter((s) => /\{(?!firstName\}|upsellPrice\}|downsellPrice\})[^}]*\}/.test(s))).toEqual([]);
    expect([...a.strings, ...b.strings].filter((s) => /\{(?:upsell|downsell)Price\}/.test(s))).toEqual([]);
  });

  it('nothing says the reading arrives tonight', () => {
    const sentences = every.flatMap((s) => s.split(/(?<=[.!?…])\s+/));
    expect(sentences.filter((s) => /\btonight\b/i.test(s) && /reading|arriv|inbox/i.test(s))).toEqual([]);
  });

  it('the reading is always "about 24 hours", never within, tomorrow or by morning', () => {
    expect(every.filter((s) => /\btomorrow\b|by morning|within 24 hours/i.test(s))).toEqual([]);
    for (const s of every.filter((s) => /24 hours/.test(s))) expect(s).toContain('about 24 hours');
    expect(every.some((s) => s.includes('about 24 hours'))).toBe(true);
  });

  it('no line says the reading is incomplete or needs the object; both say it stands alone', () => {
    const wrong = /reading needs|won't work|not enough|incomplete|half the work|only half|complete work|necessary/i;
    expect(every.filter((s) => wrong.test(s))).toEqual([]);
    const plain = 'Your reading does its job either way';
    for (const lines of [U1.OFFER, U1.SOFT_DECLINE, U2.URGENCY, U2.SOFT_DECLINE]) {
      expect(lines.some((s) => s.startsWith(plain))).toBe(true);
    }
    expect(U2.PATH_B_OPEN[0]).toContain('whole on its own');
    expect(U2.SOFT_DECLINE[1]).toContain('whole without this');
  });

  // Joel, 2026-12-26: "first we cleared, then we protect, and upsell 2 is manifest."
  it('the chain is said out loud: out, kept out, called in', () => {
    expect(U1.CONFIRMATION[1]).toContain('It takes the old words out');
    expect(U1.SOLUTION[0]).toContain('Something has to keep them out while the new ones take hold.');
    expect(U1.SOLUTION[1]).toContain('protection ritual');
    expect(U2.PATH_A_OPEN[0]).toContain('Your reading clears the old words out. Your quartz keeps them out.');
    expect(U2.PATH_B_OPEN[0]).toContain('takes the old words out');
    expect(U2.INTRODUCE[0]).toContain('Somebody has to call it in.');
    expect(U2.INTRODUCE[1]).toContain('the stone for asking');
    expect(U2.RITUAL_PATH_A_EXTRA).toContain('to bring in what they were keeping from you');
  });

  it('Lorraine’s two sentences and the dance band are the letter’s', () => {
    const quoted = U1.GAP.slice(0, 2).map((s) => s.match(/"([^"]+)"/)![1]);
    expect(quoted).toHaveLength(2);
    for (const q of quoted) {
      expect(LETTER).toContain(`"${q}"`);
      expect(q.split(' ')).toHaveLength(12);
    }
    expect(LETTER).toContain('a man with a dance band heard her singing');
    expect(LETTER).toContain("She said she'd think about it.");
    expect(LETTER).toContain('inside five to seven days');
    expect(LETTER).toContain('That same week');
    expect(U2.GAP[0]).toBe("For Lorraine it was singing. A man with a dance band had asked her, and she'd said she'd think about it.");
    expect(every.filter((s) => /\baunt\b|\bsister\b|cousin/i.test(s))).toEqual([]);
  });

  it('Upsell 1 is no longer than the script it replaced: 37 bubbles to the price', () => {
    const { CONFIRMATION, GAP, RISK, AFTER_Q1, SOLUTION, LAVA_INTRO, RITUAL, FEEL, DELIVERY, OFFER } = U1;
    const block = U1.bucketMessages(undefined, null);
    const bubbles = [CONFIRMATION, GAP, RISK, AFTER_Q1.yes, SOLUTION, LAVA_INTRO, RITUAL, FEEL, block, DELIVERY, OFFER].flat();
    expect(bubbles.length + 1).toBeLessThanOrEqual(37);
  });
});

describe('none of 14’s card text leaks', () => {
  it('no other offer, and not V1, sets the fields the shared pages now pass on', () => {
    const others = Object.entries(BACKEND_UPSELL_PITCH).filter(([key]) => key !== 'twelve-words');
    expect(others.length).toBeGreaterThan(6);
    for (const [key, pitch] of [...others, ['v1', { upsell1: V1_UPSELL1, upsell2: V1_UPSELL2 }] as const]) {
      const { upsell1, upsell2 } = pitch!;
      expect(upsell1.shippingLabel, key).toBeUndefined();
      for (const f of ['acceptLabel', 'ctaHeadline', 'ctaPriceNote', 'downsellPriceNote', 'shippingLabel', 'braceletImage'] as const) {
        expect(upsell2[f], `${key}.${f}`).toBeUndefined();
      }
    }
  });
});
