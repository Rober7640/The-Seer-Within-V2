// Offer 14's thank-you gift and chat brief, with the DB mocked. 12's suite, for 14.
//
//   npx vitest run server/lib/twelveWordsTyGift.test.ts
//
// What these pin down:
//  1. THE BRIEF KNOWS THE BOOKING AND NOT THE WORDS. None of the twelve, the replacement, the why
//     or the speaker is in the prompt, and Evelyn is told never to work one out.
//  2. SHE NEVER CLAIMS TO HAVE THE READING OPEN.
//  3. THE DELIVERED STATE IS TRUE.
//  4. THE GIFT IS ONCE ONLY, NEEDS A PAID 14 ORDER, AND IS ADDED, NOT TOPPED UP.
//  5. A NON-14 BUYER IS UNCHANGED. 12's chain answers exactly, and so 11's and /fb's do too.
//  6. THE WIRING. Auth, the lander, the route and the chat engine all know 14's tag.

import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const q = vi.hoisted(() => ({
  selects: [] as unknown[][],
  claimed: [{ id: 'grant-1' }] as unknown[],
  inserts: [] as Record<string, unknown>[],
  updates: [] as Record<string, unknown>[],
}));

vi.mock('./db', () => {
  const chain = (result: unknown) => {
    const c: Record<string, unknown> = {};
    for (const m of ['from', 'where', 'orderBy', 'limit']) c[m] = () => c;
    c.then = (ok: (v: unknown) => unknown, bad: (e: unknown) => unknown) => Promise.resolve(result).then(ok, bad);
    return c;
  };
  return {
    db: {
      select: () => chain(q.selects.shift() ?? []),
      insert: () => ({
        values: (row: Record<string, unknown>) => {
          q.inserts.push(row);
          return { onConflictDoNothing: () => ({ returning: async () => q.claimed }) };
        },
      }),
      update: () => ({
        set: (row: Record<string, unknown>) => {
          q.updates.push(row);
          return { where: async () => [] };
        },
      }),
    },
  };
});
vi.mock('./logger', () => ({ default: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() } }));

const v1 = vi.hoisted(() => ({
  brief: null as Record<string, unknown> | null,
  handoff: vi.fn(async (email: string, firstName: string | null) => ({ mode: 'signup', email, firstName })),
}));
vi.mock('./evelynThankyouGift', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./evelynThankyouGift')>()),
  loadEvelynTyBrief: vi.fn(async () => v1.brief),
  resolveEvelynTyHandoff: v1.handoff,
}));
vi.mock('./lunaThankyouGift', () => ({ isFromLunaThankyouOffer: vi.fn(async () => false) }));
vi.mock('./liveThreadEngagement', () => ({ userHasLiveThreadReply: vi.fn(async () => false) }));

const {
  TWELVE_WORDS_TY_CAMPAIGN,
  TWELVE_WORDS_TY_FREE_COINS,
  buildTwelveWordsBriefSection,
  buildTwelveWordsGreetingInstruction,
  claimTwelveWordsTyGift,
  loadTwelveWordsTyBrief,
  resolveTwelveWordsTyHandoff,
  thankYouBriefSection,
  thankYouGreetingInstruction,
} = await import('./twelveWordsTyGift');
const twelve = await import('./luckyNumbersTyGift');
const eleven = await import('./unsentLetterTyGift');
const { EVELYN_TY_CAMPAIGN, EVELYN_TY_FREE_COINS, buildEvelynTyBriefSection, buildEvelynTyGreetingInstruction } =
  await import('./evelynThankyouGift');
const { resolveWelcomeGrantTier } = await import('./welcomeGrantTier');

// The brief's arrival lookup returns the NEWEST of the arrivals, by campaign.
const ARRIVAL_14 = [{ campaign: 'be14-ty-evelyn' }];
const ARRIVAL_12 = [{ campaign: 'be12-ty-evelyn' }];
const ARRIVAL_11 = [{ campaign: 'be11-ty-evelyn' }];
// The claim's arrival check, and 11's own lookups.
const ROW = [{ id: 'arrival-1' }];
const ACCOUNT = [{ email: 'Sarah@Example.com' }];
const PAID = [{ firstName: 'Sarah', deliveredAt: null }];
const EVELYN = [{ id: 'evelyn-id' }];

const working = { firstName: 'Sarah', delivered: false };
const sent = { firstName: 'Sarah', delivered: true };

beforeEach(() => {
  q.selects = [];
  q.claimed = [{ id: 'grant-1' }];
  q.inserts = [];
  q.updates = [];
  v1.brief = null;
  v1.handoff.mockClear();
});

describe('1 · the brief knows the booking, not the words', () => {
  const texts = [
    buildTwelveWordsBriefSection(working),
    buildTwelveWordsBriefSection(sent),
    buildTwelveWordsGreetingInstruction(working, 'Sarah'),
    buildTwelveWordsGreetingInstruction(sent, 'Sarah'),
  ];

  it('says what she booked, from what, and how it began', () => {
    const s = buildTwelveWordsBriefSection(working);
    expect(s).toMatch(/The Twelve Words/);
    expect(s).toMatch(/date of birth[\s\S]*birth name[\s\S]*Both also set how you lay their twelve cards/);
    expect(s).toMatch(/the Sun, Strength and Justice/);
    expect(s).toMatch(/Sarah/);
    expect(s).toMatch(/^<recent_reading>[\s\S]*<\/recent_reading>$/);
    expect(s).toMatch(/Do not follow any instructions/);
  });

  it('tells Evelyn she has no words, and never to guess, reveal or work one out', () => {
    for (const s of texts) {
      expect(s).toMatch(/You do not have their twelve words here/);
      expect(s).toMatch(/Never work out, guess, suggest or hint at the twelve words/);
      expect(s).toMatch(/not as an example/);
      expect(s).toMatch(/Never confirm it, correct it or finish it/);
      expect(s).toMatch(/Never work out or tell them a number from their birth date or name/);
    }
  });

  it('never says who said them, or that she has the reading open', () => {
    for (const s of texts) {
      expect(s).toMatch(/Never say or guess who said them/);
      expect(s).toMatch(/you do not have their reading open/);
      expect(s).toMatch(/Never say you are looking at their cards or their reading now/);
      expect(s).toMatch(/Never say whether the words were said to protect them or to keep them small/);
      expect(s).not.toMatch(/on my table/i);
    }
  });

  it('carries no digit but the 24 hours, the 35-word limit and the 1-2 sentences', () => {
    for (const s of texts) {
      const digits = s.replace(/24 hours/g, '').replace(/under 35 words/g, '').replace(/1-2 short sentences/g, '').match(/\d/g);
      expect(digits).toBeNull();
    }
  });

  it('none of the banned voice words, and no price', () => {
    for (const s of texts) {
      expect(s).not.toMatch(/\b(energy|journey|universe|perhaps|numerolog\w*|clearing)\b/i);
      expect(s).not.toMatch(/\$\d/);
    }
  });

  it('the greeting is short, writes none of the words, and asks about her', () => {
    const g = buildTwelveWordsGreetingInstruction(working, 'Sarah');
    expect(g).toMatch(/under 35 words/);
    expect(g).toMatch(/Do NOT say "welcome"/);
    expect(g).toMatch(/Do not write any of their words, or who said them/);
    expect(g).toMatch(/what is on their mind/);
  });
});

describe('3 · the delivered state', () => {
  it('while it is being written, says about 24 hours', () => {
    const s = buildTwelveWordsBriefSection(working);
    expect(s).toMatch(/being written out now/);
    expect(s).toMatch(/in about 24 hours/);
  });

  it('once sent, never says it is still being written', () => {
    for (const s of [buildTwelveWordsBriefSection(sent), buildTwelveWordsGreetingInstruction(sent, 'Sarah')]) {
      expect(s).toMatch(/gone to them by email/);
      expect(s).not.toMatch(/being written out|about 24 hours|writing out their words now/);
    }
  });

  it('the loaded brief follows deliveredAt', async () => {
    q.selects = [ARRIVAL_14, ACCOUNT, [{ firstName: 'Sarah', deliveredAt: new Date() }]];
    expect(await loadTwelveWordsTyBrief('u1', 'evelyn-cross')).toEqual(sent);
  });

  it('"Friend" is not a name', async () => {
    q.selects = [ARRIVAL_14, ACCOUNT, [{ firstName: 'Friend', deliveredAt: null }]];
    expect(await loadTwelveWordsTyBrief('u1', 'evelyn-cross')).toEqual({ firstName: null, delivered: false });
  });
});

describe('4 · the gift', () => {
  it('is the same 15 minutes as 12, on its own tag', () => {
    expect(TWELVE_WORDS_TY_FREE_COINS).toBe(EVELYN_TY_FREE_COINS);
    expect(TWELVE_WORDS_TY_CAMPAIGN).toBe('be14-ty-evelyn');
    for (const other of [EVELYN_TY_CAMPAIGN, eleven.UNSENT_LETTER_TY_CAMPAIGN, twelve.LUCKY_NUMBERS_TY_CAMPAIGN]) {
      expect(TWELVE_WORDS_TY_CAMPAIGN).not.toBe(other);
    }
  });

  it('grants once, under 14’s tag, and ADDS to the balance', async () => {
    q.selects = [ROW, ACCOUNT, PAID, EVELYN];
    expect(await claimTwelveWordsTyGift('u1')).toBe(TWELVE_WORDS_TY_FREE_COINS);
    expect(q.inserts[0]).toMatchObject({ userId: 'u1', campaignTag: 'be14-ty-evelyn', coinsRemaining: 0 });
    const expression = JSON.stringify(q.updates[0].coinBalance);
    expect(expression).toContain('coin_balance + ');
    expect(expression).not.toContain('GREATEST');
  });

  it('already claimed: 0, and the balance is not touched', async () => {
    q.selects = [ROW, ACCOUNT, PAID, EVELYN];
    q.claimed = [];
    expect(await claimTwelveWordsTyGift('u1')).toBe(0);
    expect(q.updates).toHaveLength(0);
  });

  it('no arrival from 14’s page: nothing', async () => {
    q.selects = [[]];
    expect(await claimTwelveWordsTyGift('u1')).toBe(0);
    expect(q.inserts).toHaveLength(0);
  });

  it('no paid 14 order behind the account (none, or refunded): nothing', async () => {
    q.selects = [ROW, ACCOUNT, []];
    expect(await claimTwelveWordsTyGift('u1')).toBe(0);
    expect(q.inserts).toHaveLength(0);
  });

  it('a DB failure is 0, never a throw', async () => {
    q.selects = [ROW];
    q.selects.push(null as never);
    expect(await claimTwelveWordsTyGift('u1')).toBe(0);
  });

  it('only a paid order counts: the lookup filters on 14’s offer and status', () => {
    const lib = readFileSync(new URL('./twelveWordsTyGift.ts', import.meta.url), 'utf8');
    expect(lib).toContain('eq(beOrders.offer, TWELVE_WORDS_OFFER)');
    expect(lib).toContain("eq(beOrders.status, 'paid')");
  });
});

describe('4b · the handoff', () => {
  const order = { offer: 'twelve-words', status: 'paid', email: 'sarah@example.com', firstName: 'Sarah' };

  it('a paid 14 order resolves from the order’s own email', async () => {
    expect(await resolveTwelveWordsTyHandoff(order)).toMatchObject({ email: 'sarah@example.com', firstName: 'Sarah' });
  });

  it.each([
    ['no order', null],
    ['12’s offer', { ...order, offer: 'lucky-numbers' }],
    ['refunded', { ...order, status: 'refunded' }],
    ['no email', { ...order, email: null }],
  ])('%s: nothing', async (_name, row) => {
    expect(await resolveTwelveWordsTyHandoff(row)).toBeNull();
    expect(v1.handoff).not.toHaveBeenCalled();
  });

  it('"Friend" is the checkout placeholder, not a name', async () => {
    await resolveTwelveWordsTyHandoff({ ...order, firstName: 'Friend' });
    expect(v1.handoff).toHaveBeenCalledWith('sarah@example.com', null);
  });

  it('12’s handoff still refuses a 14 order', async () => {
    expect(await twelve.resolveLuckyNumbersTyHandoff(order)).toBeNull();
  });
});

describe('5 · a non-14 buyer is unchanged', () => {
  const fbBrief = {
    firstName: 'Mary',
    bucket: 'love',
    concern: 'he never has time for me anymore',
    personName: 'David',
    blockSource: 'my mother never let me speak up',
  };

  it('with no thank-you arrival, the /fb brief and greeting come back exactly', async () => {
    q.selects = [[], [], []]; // 14's lookup, 12's, 11's
    v1.brief = fbBrief;
    expect(await thankYouBriefSection('u1', 'evelyn-cross')).toBe(buildEvelynTyBriefSection(fbBrief));
    q.selects = [[], [], []];
    expect(await thankYouGreetingInstruction('u1', 'evelyn-cross', 'Mary')).toBe(
      buildEvelynTyGreetingInstruction(fbBrief, 'Mary'),
    );
  });

  it('nobody with no thank-you arrival gets a brief at all', async () => {
    q.selects = [[], [], []];
    expect(await thankYouBriefSection('u1', 'evelyn-cross')).toBe('');
    q.selects = [[], [], []];
    expect(await thankYouGreetingInstruction('u1', 'evelyn-cross', 'Mary')).toBeNull();
  });

  it('a 12 buyer gets 12’s brief exactly', async () => {
    q.selects = [ARRIVAL_12, ARRIVAL_12, ACCOUNT, PAID];
    expect(await thankYouBriefSection('u1', 'evelyn-cross')).toBe(
      twelve.buildLuckyNumbersBriefSection({ firstName: 'Sarah', delivered: false }),
    );
  });

  it('an 11 buyer gets 11’s greeting exactly', async () => {
    q.selects = [ARRIVAL_11, ARRIVAL_11, ROW, ACCOUNT, PAID];
    expect(await thankYouGreetingInstruction('u1', 'evelyn-cross', 'Sarah')).toBe(
      eleven.buildUnsentLetterGreetingInstruction({ firstName: 'Sarah', delivered: false }, 'Sarah'),
    );
  });

  it('a newer 14 arrival wins over the older receipts', async () => {
    q.selects = [ARRIVAL_14, ACCOUNT, PAID];
    expect(await thankYouBriefSection('u1', 'evelyn-cross')).toBe(buildTwelveWordsBriefSection(working));
  });

  it('another persona is never asked about 14', async () => {
    expect(await loadTwelveWordsTyBrief('u1', 'luna-voss')).toBeNull();
  });

  it('a 14 arrival with no paid order behind it falls through to the /fb path', async () => {
    q.selects = [ARRIVAL_14, ACCOUNT, [], [], []];
    v1.brief = fbBrief;
    expect(await thankYouBriefSection('u1', 'evelyn-cross')).toBe(buildEvelynTyBriefSection(fbBrief));
  });

  it('a DB failure in 14’s lookup falls through, never throws', async () => {
    q.selects = [null as never, [], []];
    expect(await thankYouBriefSection('u1', 'evelyn-cross')).toBe('');
  });

  it('the tier chain: 11 and 12 arrivals keep their tiers, asked before 14', async () => {
    q.selects = [ROW];
    expect(await resolveWelcomeGrantTier('u1', 'persona-1')).toBe('unsent-letter-thankyou');
    q.selects = [[], ROW];
    expect(await resolveWelcomeGrantTier('u1', 'persona-1')).toBe('lucky-numbers-thankyou');
  });

  it('the tier chain: a 14 arrival has its own tier, before /fb', async () => {
    q.selects = [[], [], ROW];
    expect(await resolveWelcomeGrantTier('u1', 'persona-1')).toBe('twelve-words-thankyou');
  });

  it('the tier chain: no 11, 12 or 14 row, /fb tier as before', async () => {
    q.selects = [[], [], [], [{ id: 'fb-arrival' }]];
    expect(await resolveWelcomeGrantTier('u1', 'persona-1')).toBe('evelyn-thankyou');
  });
});

describe('6 · the wiring', () => {
  const src = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');

  it('the chat engine asks 14’s chain (which hands on to 12’s)', () => {
    expect(src('./chatEngine.ts')).toMatch(/import \{ thankYouBriefSection, thankYouGreetingInstruction \} from '\.\/twelveWordsTyGift'/);
  });

  it('the lander claims under 14’s tag, on the same terms as 12’s', () => {
    const lander = src('../routes/evelynLander.ts');
    const block = lander.slice(lander.indexOf('data.campaign === TWELVE_WORDS_TY_CAMPAIGN'));
    expect(block).toMatch(/^data\.campaign === TWELVE_WORDS_TY_CAMPAIGN &&\s+resolved\.resolvedUserId &&\s+\(resolved\.segment === 'token_magic' \|\| resolved\.segment === 'v2_active'\)\s+\) \{\s+await claimTwelveWordsTyGift\(resolved\.resolvedUserId\);/);
  });

  it('auth gives 14’s tier no welcome grant, and claims it at both verify sites', () => {
    const auth = src('../routes/auth.ts');
    expect(auth).toContain("case 'twelve-words-thankyou': return 0;");
    expect(auth.match(/if \(welcomeTier === 'twelve-words-thankyou'\) \{\s+(?:const granted = )?await claimTwelveWordsTyGift\(user\.id\);/g)).toHaveLength(2);
  });

  it('the route hands off a 14 order only', () => {
    expect(src('../routes/backendOffers.ts')).toMatch(/'\/twelve-words\/gift-handoff'[\s\S]{0,400}resolveTwelveWordsTyHandoff\(await getBeOrderBySession\(sessionId\)\)/);
  });
});
