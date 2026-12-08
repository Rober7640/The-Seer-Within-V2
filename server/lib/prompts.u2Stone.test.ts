// /fb Upsell 2 stone test (v1_fb_u2_stone_2026): the two AI beats of arms B (crackle) and C
// (rose).
//
//   npx vitest run server/lib/prompts.u2Stone.test.ts
//
// What it pins:
//   · the magnet prompts (the copy test's arm B) are byte-identical to before this build
//     (today's prompts are pinned by prompts.u2Magnet.test.ts)
//   · the four stone prompts carry their script's bans, and quote no sample line
//   · the runtime net (stoneReplyProblem) drops a reply that breaks a rule it can check
//   · a stone call answers NO messages on any failure, so the page plays the script fallback

import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserData } from '../../shared/types';

const { create } = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock('./anthropicWithFailover', () => ({ anthropicFailover: { messages: { create } } }));
vi.mock('./circuitBreaker', () => ({
  anthropicBreaker: {},
  fireWithBreaker: (_b: unknown, fn: () => unknown) => fn(),
  isCircuitOpenError: () => false,
}));
vi.mock('./logger', () => ({ default: { warn: vi.fn(), error: vi.fn(), info: vi.fn(), debug: vi.fn() } }));

import {
  buildManifestPersonalizeCracklePrompt,
  buildManifestPersonalizeMagnetPrompt,
  buildManifestPersonalizeRosePrompt,
  buildManifestRevealCracklePrompt,
  buildManifestRevealMagnetPrompt,
  buildManifestRevealRosePrompt,
  MAGNET_BANNED_WORDS,
  STONE_BANNED_WORDS,
  stoneReplyProblem,
} from './prompts';
import {
  generateManifestPersonalizeCrackle,
  generateManifestPersonalizeRose,
  generateManifestRevealCrackle,
  generateManifestRevealRose,
} from './claude';

const CONCERN = 'I want him to come back and commit';

const user = (over: Partial<UserData> = {}): UserData =>
  ({
    firstName: 'Maria',
    email: null,
    bucket: 'love',
    subBucket: null,
    personName: null,
    concern: 'c',
    desires: null,
    location: null,
    timeOfDay: null,
    objectionCount: 0,
    ...over,
  }) as unknown as UserData;

// Computed from the base (origin/Production a06451ed) with this same recipe, before the stone
// prompts existed.
const BASE_MAGNET_FINGERPRINT = 'd4c913724506bed0d0bb7490bb90f5ff6ea8dd5ba5f4f77982d57ec440441e55';

describe('the magnet prompts are unchanged', () => {
  it('byte-identical to the base for every topic, with and without a name', () => {
    const fixtures: UserData[] = [];
    for (const bucket of ['love', 'money', 'purpose', 'someone', 'career', null]) {
      for (const personName of ['Tom', null]) {
        fixtures.push(user({ bucket: bucket as never, personName }));
      }
    }
    const fp = createHash('sha256')
      .update(
        JSON.stringify(
          fixtures.map((u) => [buildManifestRevealMagnetPrompt(u, CONCERN), buildManifestPersonalizeMagnetPrompt(u, CONCERN)]),
        ),
      )
      .digest('hex');
    expect(fp).toBe(BASE_MAGNET_FINGERPRINT);
  });
});

const TOPICS = ['love', 'money', 'purpose', 'someone'] as const;
const BUILDERS = {
  crackle: { reveal: buildManifestRevealCracklePrompt, personalize: buildManifestPersonalizeCracklePrompt },
  rose: { reveal: buildManifestRevealRosePrompt, personalize: buildManifestPersonalizeRosePrompt },
} as const;

describe('the stone prompts', () => {
  it('ban lists follow the scripts', () => {
    expect(STONE_BANNED_WORDS.crackle.reveal).toEqual([...MAGNET_BANNED_WORDS, 'manifest']);
    expect(STONE_BANNED_WORDS.crackle.personalize).toEqual([...MAGNET_BANNED_WORDS, 'manifest', 'amplify']);
    expect(STONE_BANNED_WORDS.rose.reveal).toEqual([...MAGNET_BANNED_WORDS, 'space', 'stone', 'crystal', 'bracelet']);
    expect(STONE_BANNED_WORDS.rose.personalize).toEqual([...MAGNET_BANNED_WORDS, 'draw', 'pull', 'attract']);
    expect(MAGNET_BANNED_WORDS).toEqual(['energy', 'field', 'frequency', 'signal', 'broadcast', 'vibration', 'universe', 'door', 'magnet']);
  });

  for (const arm of ['crackle', 'rose'] as const) {
    for (const kind of ['reveal', 'personalize'] as const) {
      for (const topic of TOPICS) {
        const p = BUILDERS[arm][kind](user({ bucket: topic as never }), CONCERN);
        it(`${arm} ${kind} ${topic}: bans, format, her answer, no sample lines`, () => {
          expect(p).toContain(`Never use these words, in any form: ${STONE_BANNED_WORDS[arm][kind].join(', ')}.`);
          expect(p).toContain('Never say "you\'ve felt", "you\'ve noticed" or "you know".');
          expect(p).toContain('No em dashes or en dashes.');
          expect(p).toContain('2 messages, 3 at most, each under 25 words.');
          expect(p).toContain('{"messages": ["...", "..."]}');
          expect(p).toContain(`- Topic: ${topic}`);
          expect(p).toContain(`What she asked for, in her own words: ${CONCERN}`);
          expect(p).not.toMatch(/[–—]/);
          expect(p).not.toMatch(/[“”]/);
          expect(p).not.toMatch(/say something like/i);
          expect(p).not.toMatch(/example/i);
          const quoted = (p.replace('{"messages": ["...", "..."]}', '').match(/"[^"\n]*"/g) ?? []).sort();
          expect(quoted).toEqual(['"you know"', '"you\'ve felt"', '"you\'ve noticed"']);
          expect(p).toMatch(/could fail/);
        });
      }
    }
  }

  it('crackle personalize: never the cracks, see / be sure / trust instead of "you know"', () => {
    const p = buildManifestPersonalizeCracklePrompt(user(), CONCERN);
    expect(p).toContain('Never mention cracks or the word crackle, fire, cold water or breaking');
    expect(p).toContain('use the words see, be sure or trust');
    expect(p).toContain('name no other stone');
  });

  it('rose: the clearing takes out the old hurt (love, someone) or what has been in her way (money, purpose)', () => {
    for (const topic of ['love', 'someone'] as const) {
      expect(buildManifestRevealRosePrompt(user({ bucket: topic as never }), CONCERN)).toContain('takes out the old hurt');
      expect(buildManifestPersonalizeRosePrompt(user({ bucket: topic as never }), CONCERN)).toContain('love for herself first');
    }
    for (const topic of ['money', 'purpose'] as const) {
      expect(buildManifestRevealRosePrompt(user({ bucket: topic as never }), CONCERN)).toContain('takes out what has been in her way');
      expect(buildManifestPersonalizeRosePrompt(user({ bucket: topic as never }), CONCERN)).toContain('self-worth');
    }
  });

  it('rose: never draws, pulls or attracts; never comes back', () => {
    const p = buildManifestPersonalizeRosePrompt(user(), CONCERN);
    expect(p).toContain('Never say the stone draws, pulls, attracts or brings anyone or anything to her.');
    expect(p).toContain('come back, return or move back in');
    expect(buildManifestRevealRosePrompt(user(), CONCERN)).toContain('come back, return or move back in');
  });
});

describe('stoneReplyProblem: the runtime net', () => {
  it('a clean reply passes', () => {
    expect(stoneReplyProblem(['I saw your days easy and full, dear.', 'It is close now.'], 'crackle', 'reveal')).toBeNull();
    expect(stoneReplyProblem(['You will see the right choice plainly.', 'And you will trust it.'], 'crackle', 'personalize')).toBeNull();
    expect(stoneReplyProblem(['I saw you loved and at ease.', 'It is close.'], 'rose', 'reveal')).toBeNull();
    expect(stoneReplyProblem(['It fills that space with love for you.', 'You let yourself rest.'], 'rose', 'personalize')).toBeNull();
  });
  it('empty and dashes', () => {
    for (const m of [null, [], [''], 'text', [42]]) expect(stoneReplyProblem(m, 'rose', 'reveal')).toBe('empty');
    expect(stoneReplyProblem(['Close — dear.'], 'crackle', 'reveal')).toBe('dash');
    expect(stoneReplyProblem(['Close – dear.'], 'rose', 'personalize')).toBe('dash');
  });
  it('banned words, stems included, per arm and beat', () => {
    expect(stoneReplyProblem(['Your energies are clear.'], 'crackle', 'reveal')).toBe('banned_word');
    expect(stoneReplyProblem(['What you manifested is close.'], 'crackle', 'reveal')).toBe('banned_word');
    expect(stoneReplyProblem(['It amplifies your sense.'], 'crackle', 'personalize')).toBe('banned_word');
    expect(stoneReplyProblem(['It amplifies your sense.'], 'crackle', 'reveal')).toBeNull();
    expect(stoneReplyProblem(['That space is yours.'], 'rose', 'reveal')).toBe('banned_word');
    expect(stoneReplyProblem(['The stones agree.'], 'rose', 'reveal')).toBe('banned_word');
    expect(stoneReplyProblem(['Your bracelet is ready.'], 'rose', 'reveal')).toBe('banned_word');
    expect(stoneReplyProblem(['That space fills with love.'], 'rose', 'personalize')).toBeNull();
    for (const s of ['It draws love in.', 'Love is drawn to you.', 'It pulls him near.', 'Pure attraction.']) {
      expect(stoneReplyProblem([s], 'rose', 'personalize')).toBe('banned_word');
    }
  });
  it('crackle personalize: crack in any form', () => {
    expect(stoneReplyProblem(['Every crack lets light in.'], 'crackle', 'personalize')).toBe('crack');
    expect(stoneReplyProblem(['The crackle quartz shows you.'], 'crackle', 'personalize')).toBe('crack');
  });
  it('"you know", "you\'ve felt", "you\'ve noticed", straight or curly', () => {
    expect(stoneReplyProblem(['So you know what is right.'], 'crackle', 'personalize')).toBe('never_say');
    expect(stoneReplyProblem(['You’ve noticed it.'], 'rose', 'reveal')).toBe('never_say');
    expect(stoneReplyProblem(["You've felt it."], 'rose', 'personalize')).toBe('never_say');
  });
  it('rose: come back, return, move back', () => {
    for (const s of ['The hurt will not come back.', 'It never returns.', 'Nothing moves back in.', 'Love came back to you.']) {
      expect(stoneReplyProblem([s], 'rose', 'reveal')).toBe('comes_back');
      expect(stoneReplyProblem([s], 'rose', 'personalize')).toBe('comes_back');
    }
    // Crackle has no such rule.
    expect(stoneReplyProblem(['It never returns.'], 'crackle', 'reveal')).toBeNull();
  });
});

const reply = (text: string) => ({ content: [{ type: 'text', text }] });

describe('the stone calls: a broken reply plays the script fallback', () => {
  beforeEach(() => create.mockReset());

  const CALLS = [
    [generateManifestRevealCrackle, buildManifestRevealCracklePrompt],
    [generateManifestPersonalizeCrackle, buildManifestPersonalizeCracklePrompt],
    [generateManifestRevealRose, buildManifestRevealRosePrompt],
    [generateManifestPersonalizeRose, buildManifestPersonalizeRosePrompt],
  ] as const;

  it('a clean reply reaches her, three bubbles at most, from its own prompt', async () => {
    for (const [call, build] of CALLS) {
      create.mockReset();
      create.mockResolvedValue(reply('{"messages": ["One.", "Two.", "Three.", "Four."]}'));
      expect((await call(user(), CONCERN)).messages).toEqual(['One.', 'Two.', 'Three.']);
      expect(create.mock.calls[0][0].messages[0].content).toBe(build(user(), CONCERN));
    }
  });
  it('a reply that breaks a rule, an API error or an unreadable reply: no messages', async () => {
    for (const [call] of CALLS) {
      create.mockResolvedValue(reply('{"messages": ["Your energy is close."]}'));
      expect((await call(user(), CONCERN)).messages).toEqual([]);
      create.mockRejectedValue(new Error('overloaded'));
      expect((await call(user(), CONCERN)).messages).toEqual([]);
      create.mockResolvedValue(reply('I cannot do that.'));
      expect((await call(user(), CONCERN)).messages).toEqual([]);
    }
  });
});
