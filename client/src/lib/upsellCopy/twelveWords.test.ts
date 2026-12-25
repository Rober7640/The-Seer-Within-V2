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
import { UPSELL_BUCKET_MESSAGES } from '../upsellMessages';

const file = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const flat = (s: string) =>
  s.replace(/^>\s?/gm, ' ').replace(/`/g, '').replace(/\*\*/g, '').replace(/\s+/g, ' ');
const DOCS = '../../../../improve-v1/v1-one-time-BEs/docs/14/upsells';
const U1A = flat(file(`${DOCS}/14-U1a-opening-beats.md`));
const U2A = flat(file(`${DOCS}/14-U2a-opening-beats.md`));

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
      case 'RITUAL_INSTRUCTION':
        strings.push(...U2.RITUAL_INSTRUCTION, U2.RITUAL_PATH_A_EXTRA);
        break;
      case 'URGENCY':
        strings.push(
          ...U2.URGENCY,
          ...U2.SUCCESS,
          ...U2.SUCCESS_HAS_SHIPPING,
          ...U2.SUCCESS_NEEDS_SHIPPING,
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
V1_LINES.add(UPSELL_BUCKET_MESSAGES.love[1]);

describe('registered', () => {
  it('both conversations hang off the offer', () => {
    expect(BACKEND_UPSELL_PITCH['twelve-words']).toEqual({ upsell1: U1, upsell2: U2 });
  });
});

describe('the route skips everything a copy object cannot reach', () => {
  it('U1 goes through Q1 only', () => {
    expect(u1.visited).toEqual([
      'CONFIRMATION', 'GAP', 'RISK', 'QUESTION_1', 'AFTER_Q1', 'SOLUTION', 'LAVA_INTRO', 'RITUAL',
      'FEEL', 'BUCKET', 'DELIVERY', 'OFFER',
    ]);
  });

  it('U2 asks nothing, and skips the AI stages and the social proof, on either path', () => {
    const route = ['GAP', 'INTRODUCE', 'STONES', 'RITUAL_INSTRUCTION', 'WHAT_RECEIVE', 'PRICE', 'URGENCY'];
    expect(a.visited).toEqual(['PATH_A_OPEN', ...route]);
    expect(b.visited).toEqual(['PATH_B_OPEN', ...route]);
  });

  it('the pauses are where the specs put them', () => {
    expect(U1.pauses).toEqual({ RITUAL: "I'm listening", BUCKET: 'Tell me' });
    expect(U2.pauses).toEqual({ GAP: 'Go on', STONES: "I'm listening", WHAT_RECEIVE: 'Tell me' });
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
    expect(U1.RITUAL[7]).toBe(V1_UPSELL1.RITUAL[7]);
    expect(U1.DELIVERY.slice(0, 4)).toEqual(V1_UPSELL1.DELIVERY.slice(0, 4));
    expect(U2.PRICE[0]).toBe(V1_UPSELL2.PRICE[0]);
    expect(U2.DOWNSELL[5]).toBe(V1_UPSELL2.DOWNSELL[5]);
    expect(U1.bucketMessages(undefined, null)[1]).toBe(UPSELL_BUCKET_MESSAGES.love[1]);
  });

  it('one reply set, and the labels the specs name', () => {
    expect(U1.QUESTION_1_REPLIES.map((r) => r.value)).toEqual(['yes', 'maybe', 'unsure']);
    expect(U1.acceptLabel).toBe("Yes, keep the old words out");
    expect(U2.downsellDeclineLabel).toBe('No thanks, just my reading');
    expect(U1.placeholderNames).toEqual(['Friend']);
    expect(U2.placeholderNames).toEqual(['Friend']);
  });

  it('the bucket block ignores the bucket', () => {
    expect(U1.bucketMessages('money', 'Tom')).toEqual(U1.bucketMessages(undefined, null));
  });
});

describe('every string a 14 buyer can be shown', () => {
  it('the walk really covers the flow', () => {
    expect(every.length).toBeGreaterThan(90);
  });

  it('no banned word', () => {
    const banned = /\bnumerolog|\bjourney|\benergy|\benergies|\bclearing|\bcleared\b|our conversation|the universe|\bveil\b|\bblock\b/i;
    expect(every.filter((s) => banned.test(s))).toEqual([]);
  });

  // Joel, 2026-12-26: the words and the why, never the person.
  it('nothing about who said it, and nothing that says which way the fork went', () => {
    expect(every.filter((s) => /who said|whoever said|whose words|who it was/i.test(s))).toEqual([]);
    expect(every.filter((s) => /to protect you\b|keep you small|kept you small/i.test(s))).toEqual([]);
  });

  it('no detail she gave us: no birth name, no date of birth', () => {
    expect(every.filter((s) => /birth|born on/i.test(s))).toEqual([]);
  });

  it('no token nothing fills in', () => {
    expect(every.filter((s) => /\{(?!firstName\}|upsellPrice\})[^}]*\}/.test(s))).toEqual([]);
  });

  it('"tonight" is never about the reading, the words or the twelve', () => {
    const sentences = every.flatMap((s) => s.split(/(?<=[.!?…])\s+/));
    expect(sentences.filter((s) => /\btonight\b/i.test(s) && /reading|words|twelve/i.test(s))).toEqual([]);
  });

  it('the reading is always "about 24 hours", never within, tomorrow or by morning', () => {
    expect(every.filter((s) => /\btomorrow\b|by morning|within 24 hours/i.test(s))).toEqual([]);
    for (const s of every.filter((s) => /24 hours/.test(s))) expect(s).toContain('about 24 hours');
    expect(every.some((s) => s.includes('about 24 hours'))).toBe(true);
  });

  it('no line says the reading is incomplete or needs the object; both say it stands alone', () => {
    const wrong = /reading needs|won't work|not enough|incomplete|half the work|only half|complete work/i;
    expect(every.filter((s) => wrong.test(s))).toEqual([]);
    expect(U1.GAP[0]).toContain('It needs nothing added to it.');
    expect(U2.GAP[0]).toContain("doesn't need this or anything else");
  });

  it('both sell the same one thing', () => {
    expect(U1.SOLUTION[1]).toContain('It keeps the old words out while the new ones settle.');
    expect(U2.RITUAL_INSTRUCTION[4]).toContain("so the old ones don't get back in that way");
  });

  it('prices: U2’s downsell types $30, and that is what V1 charges', () => {
    expect(U2.DOWNSELL[4]).toContain('$30');
    expect(V1_UPSELL2.DOWNSELL[4]).toContain('$30');
  });
});

describe('the shared CTAs keep V1’s words for everyone else', () => {
  it('the downsell line shows once: in the bubble, not repeated above the button', () => {
    expect(U2.downsellReassurance).toBe('');
    expect(U2.DOWNSELL.join(' ')).toContain('Same eight stones. Just prepared differently.');
  });

  it('neither override leaks: V1 sets no reassurance line', () => {
    expect(V1_UPSELL1.ctaReassurance).toBeUndefined();
    expect(V1_UPSELL2.downsellReassurance).toBeUndefined();
  });
});
