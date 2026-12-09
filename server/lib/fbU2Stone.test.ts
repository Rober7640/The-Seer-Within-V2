// /fb Upsell 2 stone test (v1_fb_u2_stone_2026): who is in, the one call that assigns, logs
// and answers, and which bracelet a charge is for. No DB: every dependency is injected.
//
//   npx vitest run server/lib/fbU2Stone.test.ts
//
// What it pins:
//   · the same buyers as the copy test are in (fbU2CopyIneligible, reused)
//   · only an assigned + enrolled arm is logged, keyed on hashEmail, with the bracelet the
//     arm shows on the context (tallyUpsell2 compares it with the bracelet charged)
//   · only the rose arm asks about the candle
//   · every failure answers manifestation (arm A)
//   · only an applied payload of exactly {"bracelet":"crackle"|"rose"} is a stone
//   · a charge takes a stone only for an order this test could have shown it to

import { describe, expect, it } from 'vitest';

import {
  chargeBraceletFor,
  fbU2StoneForOrder,
  FB_U2_STONE_MANIFESTATION,
  type FbU2StoneArm,
  type FbU2StoneDeps,
} from './fbU2Stone';
import type { FbU2CopyRow } from './fbU2Copy';
import {
  fbU2StoneArm,
  hashEmail,
  V1_FB_U2_STONE_EXPERIMENT_KEY,
  type Assignment,
} from './experiments';
import { parseU2Bracelet, parseU2Stone, u2BraceletInfo, U2_BRACELET_INFO } from '@shared/u2Bracelets';

const ORDER = 'cs_live_a1B2c3D4e5F6g7H8';

const row = (over: Partial<FbU2CopyRow> = {}): FbU2CopyRow => ({
  id: 'conv-1',
  email: 'Maria@Example.com',
  priceVariant: '35_fb',
  lane: null,
  bucket: 'love',
  abVisitorId: 'vid-row',
  upsellPurchased: true,
  ...over,
});

const ARM_A: FbU2StoneArm = { stone: null, variant: 'A', enrolled: true };
const ARM_B: FbU2StoneArm = { stone: 'crackle', variant: 'B', enrolled: true };
const ARM_C: FbU2StoneArm = { stone: 'rose', variant: 'C', enrolled: true };
const DRAFT: FbU2StoneArm = { stone: null, variant: 'A', enrolled: false };

function deps(
  o: { row?: FbU2CopyRow | null; arm?: FbU2StoneArm; candle?: boolean } = {},
  throwIn?: keyof FbU2StoneDeps,
) {
  const calls = {
    findOrder: [] as string[],
    resolveArm: [] as string[],
    sawCandle: [] as string[][],
    logExposure: [] as Array<{ subjectId: string; variant: string; context: unknown }>,
  };
  const boom = (name: keyof FbU2StoneDeps) => {
    if (throwIn === name) throw new Error(`${name} failed`);
  };
  const d: FbU2StoneDeps = {
    async findOrder(id) {
      calls.findOrder.push(id);
      boom('findOrder');
      return o.row === undefined ? row() : o.row;
    },
    async resolveArm(email) {
      calls.resolveArm.push(email);
      boom('resolveArm');
      return o.arm ?? ARM_C;
    },
    async sawCandle(ids) {
      calls.sawCandle.push(ids);
      boom('sawCandle');
      return o.candle ?? false;
    },
    async logExposure(subjectId, variant, context) {
      boom('logExposure');
      calls.logExposure.push({ subjectId, variant, context });
    },
  };
  return { d, calls };
}

describe('V1_FB_U2_STONE_EXPERIMENT_KEY', () => {
  it('is the key the draft SQL creates', () => {
    expect(V1_FB_U2_STONE_EXPERIMENT_KEY).toBe('v1_fb_u2_stone_2026');
  });
});

describe('fbU2StoneForOrder: assign, log, answer', () => {
  it('C with the candle: rose + candle, logs C with bracelet rose', async () => {
    const { d, calls } = deps({ arm: ARM_C, candle: true });
    expect(await fbU2StoneForOrder(ORDER, 'vid-cookie', d)).toEqual({ bracelet: 'rose', candle: true });
    expect(calls.resolveArm).toEqual(['Maria@Example.com']);
    expect(calls.sawCandle).toEqual([['vid-row', 'vid-cookie']]);
    expect(calls.logExposure).toEqual([
      {
        subjectId: hashEmail('Maria@Example.com'),
        variant: 'C',
        context: { conversationId: 'conv-1', funnel: 'v1-fb', path: 'A', topic: 'love', candle: true, bracelet: 'rose' },
      },
    ]);
  });
  it('B: crackle, never asks about the candle, logs B with bracelet crackle on path B', async () => {
    const { d, calls } = deps({ row: row({ upsellPurchased: false, bucket: 'money' }), arm: ARM_B, candle: true });
    expect(await fbU2StoneForOrder(ORDER, 'vid', d)).toEqual({ bracelet: 'crackle', candle: false });
    expect(calls.sawCandle).toEqual([]);
    expect(calls.logExposure[0].variant).toBe('B');
    expect(calls.logExposure[0].context).toEqual({
      conversationId: 'conv-1',
      funnel: 'v1-fb',
      path: 'B',
      topic: 'money',
      candle: false,
      bracelet: 'crackle',
    });
  });
  it('A: manifestation, never asks about the candle, logs A with bracelet manifestation', async () => {
    const { d, calls } = deps({ arm: ARM_A, candle: true });
    expect(await fbU2StoneForOrder(ORDER, 'vid', d)).toEqual(FB_U2_STONE_MANIFESTATION);
    expect(calls.sawCandle).toEqual([]);
    expect(calls.logExposure).toHaveLength(1);
    expect(calls.logExposure[0].context).toMatchObject({ bracelet: 'manifestation', candle: false });
  });
  it('C with no visitor id anywhere: no candle lookup, candle false', async () => {
    const { d, calls } = deps({ row: row({ abVisitorId: null }), arm: ARM_C, candle: true });
    expect(await fbU2StoneForOrder(ORDER, null, d)).toEqual({ bracelet: 'rose', candle: false });
    expect(calls.sawCandle).toEqual([]);
  });
  it('an off / draft test: manifestation, nothing logged', async () => {
    const { d, calls } = deps({ arm: DRAFT });
    expect(await fbU2StoneForOrder(ORDER, 'vid', d)).toEqual(FB_U2_STONE_MANIFESTATION);
    expect(calls.logExposure).toEqual([]);
  });
  it('a concluded test rolled out to C: rose, nothing logged', async () => {
    const { d, calls } = deps({ arm: { stone: 'rose', variant: 'C', enrolled: false } });
    expect((await fbU2StoneForOrder(ORDER, 'vid', d)).bracelet).toBe('rose');
    expect(calls.logExposure).toEqual([]);
  });
  it('each ineligible order gets manifestation, and is never assigned or logged', async () => {
    for (const r of [
      null,
      row({ email: '' }),
      row({ priceVariant: '35_fb2' }),
      row({ priceVariant: '35_tarot' }),
      row({ priceVariant: null }),
      row({ lane: 'grief' }),
      row({ bucket: 'career' }),
      row({ bucket: null }),
    ]) {
      const { d, calls } = deps({ row: r, arm: ARM_C });
      expect(await fbU2StoneForOrder(ORDER, 'vid', d)).toEqual(FB_U2_STONE_MANIFESTATION);
      expect(calls.resolveArm).toEqual([]);
      expect(calls.logExposure).toEqual([]);
    }
  });
  it('anything that is not an order id never reaches the database', async () => {
    for (const id of [undefined, null, '', 'abc', 'cs_live_short', 42, "cs_live_a1B2c3D4e5'; drop"]) {
      const { d, calls } = deps();
      expect(await fbU2StoneForOrder(id, 'vid', d)).toEqual(FB_U2_STONE_MANIFESTATION);
      expect(calls.findOrder).toEqual([]);
    }
  });
  it('a Payments.AI order id is accepted', async () => {
    const { d, calls } = deps({ arm: ARM_B });
    expect((await fbU2StoneForOrder('txn_9f8e7d6c', null, d)).bracelet).toBe('crackle');
    expect(calls.findOrder).toEqual(['txn_9f8e7d6c']);
  });
  it('every failure answers manifestation, and a failure before the write logs nothing', async () => {
    for (const where of ['findOrder', 'resolveArm', 'sawCandle', 'logExposure'] as const) {
      const { d, calls } = deps({ arm: ARM_C }, where);
      expect(await fbU2StoneForOrder(ORDER, 'vid', d)).toEqual(FB_U2_STONE_MANIFESTATION);
      expect(calls.logExposure).toEqual([]);
    }
  });
});

describe('fbU2StoneArm: only an applied, exact {bracelet} payload is a stone', () => {
  const a = (over: Partial<Assignment>): Assignment => ({
    variant: 'C',
    payload: { bracelet: 'rose' },
    enrolled: true,
    applied: true,
    ...over,
  });
  it('no experiment ⇒ manifestation, not enrolled', () => {
    expect(fbU2StoneArm(null)).toEqual({ stone: null, variant: null, enrolled: false });
  });
  it('running B and C', () => {
    expect(fbU2StoneArm(a({}))).toEqual({ stone: 'rose', variant: 'C', enrolled: true });
    expect(fbU2StoneArm(a({ variant: 'B', payload: { bracelet: 'crackle' } }))).toEqual({
      stone: 'crackle',
      variant: 'B',
      enrolled: true,
    });
  });
  it('not applied (draft / paused / out of scope) ⇒ manifestation', () => {
    expect(fbU2StoneArm(a({ applied: false, enrolled: false })).stone).toBeNull();
  });
  it("A's empty payload, an unknown stone, extra keys or a malformed payload ⇒ manifestation", () => {
    for (const payload of [
      {},
      { bracelet: 'ruby' },
      { bracelet: 'ROSE' },
      { bracelet: 'rose ' },
      { bracelet: 'manifestation' },
      { bracelet: 'rose', copy: 'magnet' },
      { copy: 'magnet' },
      null,
      ['rose'],
    ]) {
      expect(fbU2StoneArm(a({ payload: payload as Assignment['payload'] })).stone).toBeNull();
    }
  });
});

describe('chargeBraceletFor: the charge follows the script she saw, on an eligible order only', () => {
  it('no bracelet, manifestation or junk ⇒ manifestation with no warning (arm A, every other funnel)', () => {
    for (const req of [undefined, null, '', 'manifestation', 'ruby', 'ROSE', 42, { bracelet: 'rose' }]) {
      expect(chargeBraceletFor(req, row())).toEqual({ bracelet: 'manifestation', warning: null });
      expect(chargeBraceletFor(req, null)).toEqual({ bracelet: 'manifestation', warning: null });
    }
  });
  it('a stone on an eligible order ⇒ that stone', () => {
    expect(chargeBraceletFor('crackle', row())).toEqual({ bracelet: 'crackle', warning: null });
    expect(chargeBraceletFor('rose', row({ upsellPurchased: false, bucket: 'someone' }))).toEqual({
      bracelet: 'rose',
      warning: null,
    });
  });
  it('a stone on an ineligible order ⇒ manifestation plus a warning', () => {
    for (const r of [null, row({ priceVariant: '35_tarot' }), row({ lane: 'grief' }), row({ bucket: null })]) {
      const out = chargeBraceletFor('rose', r);
      expect(out.bracelet).toBe('manifestation');
      expect(out.warning).toMatch(/refused/);
    }
  });
});

describe('shared/u2Bracelets: arm A keeps today\'s exact strings', () => {
  it('manifestation is today', () => {
    expect(U2_BRACELET_INFO.manifestation).toEqual({
      stripeName: { full: 'Manifestation Bracelet', downsell: 'Manifestation Bracelet (Standard)' },
      hostedName: { full: 'Manifestation Bracelet (Attuned)', downsell: 'Manifestation Bracelet (Standard)' },
      hostedLine: 'Eight-stone manifestation bracelet attuned to your energy',
      paiName: { full: 'Manifestation Bracelet', downsell: 'Manifestation Bracelet (Standard)' },
      shippingLabel: 'manifestation bracelet',
      successTitle: 'Manifestation Bracelet',
      successLine: 'Your 8-stone bracelet ships within 48 hours',
      image: '/manifestation_bracelet.png',
      aweberTag: null,
    });
  });
  it('the stones carry the decided names, lines, photos and tags', () => {
    expect(U2_BRACELET_INFO.crackle.stripeName).toEqual({ full: 'Clear Sight Bracelet (Crackle Quartz)', downsell: 'Clear Sight Bracelet (Crackle Quartz, Standard)' });
    expect(U2_BRACELET_INFO.crackle.hostedLine).toBe('Clear crackle quartz bracelet');
    expect(U2_BRACELET_INFO.crackle.image).toBe('/products/crackle-quartz-1.jpg');
    expect(U2_BRACELET_INFO.crackle.aweberTag).toBe('u2-bracelet-crackle');
    expect(U2_BRACELET_INFO.rose.stripeName).toEqual({ full: 'Rose Quartz Bracelet', downsell: 'Rose Quartz Bracelet (Standard)' });
    expect(U2_BRACELET_INFO.rose.hostedLine).toBe('Rose quartz bracelet');
    expect(U2_BRACELET_INFO.rose.image).toBe('/products/rose-quartz-1.jpg');
    expect(U2_BRACELET_INFO.rose.aweberTag).toBe('u2-bracelet-rose');
  });
  it('parsers: exact values only, manifestation by default', () => {
    expect(parseU2Stone('rose')).toBe('rose');
    expect(parseU2Stone('manifestation')).toBeNull();
    expect(parseU2Stone('Rose')).toBeNull();
    expect(parseU2Bracelet(undefined)).toBe('manifestation');
    expect(parseU2Bracelet('crackle')).toBe('crackle');
    expect(u2BraceletInfo('junk')).toBe(U2_BRACELET_INFO.manifestation);
  });
});
