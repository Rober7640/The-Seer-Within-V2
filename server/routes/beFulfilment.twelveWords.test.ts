// Offer 14 · a customer who orders again (Joel 2026-12-26). The fulfilment GET must tell n8n what the
// same email bought before, and the purchase tag must follow. Also: no other offer's answer changes.
import http from 'http';
import type { AddressInfo } from 'net';
import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import { beOrderIntake, beOrders } from '@shared/schema';

const TOKEN = 'test-token';
const SESSION = 'cs_test_14_second';
const state = { order: null as Record<string, unknown> | null, earlier: [] as unknown[], where: null as unknown, fail: false };

vi.mock('../lib/db', () => ({
  db: {
    select: () => ({
      from: (table: unknown) => {
        const joined = { on: false };
        const rows = () => {
          if (table === beOrders && joined.on) {
            if (state.fail) throw new Error('db down');
            return state.earlier;
          }
          return table === beOrderIntake
            ? [{ stripeSessionId: SESSION, fullBirthName: 'Brenda Lynn Testerly', dateOfBirth: '1950-04-22', speedBump: false, firstName: 'Brenda', email: null, stone: null }]
            : [];
        };
        const b: Record<string, unknown> = {};
        b.leftJoin = () => { joined.on = true; return b; };
        b.where = (w: unknown) => { if (joined.on) state.where = w; return b; };
        b.orderBy = () => b;
        b.limit = () => b;
        b.then = (ok: (v: unknown) => unknown, no: (e: unknown) => unknown) => Promise.resolve().then(rows).then(ok, no);
        return b;
      },
    }),
  },
}));
const logged = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };
vi.mock('../lib/logger', () => ({ default: logged }));
vi.mock('../lib/beOrders', () => ({ getBeOrderBySession: async () => state.order, recordBackendOrder: async () => state.order }));
vi.mock('../lib/stripeAccount', () => ({ getStripe: () => null }));

const { default: router } = await import('./beFulfilment');
const app = express();
app.use('/api/be', router);
// Bound to loopback: supertest's own listener can collide with another app's port on this machine.
const server = http.createServer(app);
let base = '';
beforeAll(async () => {
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((r) => server.close(() => r())));

const order = (o: Record<string, unknown> = {}) => ({
  id: 'o2', stripeSessionId: SESSION, offer: 'twelve-words', offerNumber: '14', status: 'paid', email: ' Brenda@Example.com ',
  firstName: 'Brenda', amountCents: 3500, readingCents: 3500, bumpPurchased: false, createdAt: new Date('2026-12-26T12:00:00Z'), deliveredAt: null, ...o,
});
const get = (offer = 'twelve-words') => request(base).get(`/api/be/${offer}/fulfilment/${SESSION}`).set({ Authorization: `Bearer ${TOKEN}` });

beforeEach(() => {
  process.env.BE_FULFILMENT_TOKEN = TOKEN;
  Object.assign(state, { order: order(), earlier: [], where: null, fail: false });
  Object.values(logged).forEach((f) => f.mockReset());
});

describe('14 · earlierOrders on the fulfilment GET', () => {
  it('is an empty list on a first order, never missing: n8n HOLDs when it is missing', async () => {
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.body.earlierOrders).toEqual([]);
  });

  it('lists what she bought before, with only what n8n needs', async () => {
    state.earlier = [{ createdAt: new Date('2026-12-01T12:00:00Z'), deliveredAt: new Date('2026-12-02T11:30:00Z'), fullBirthName: 'Brenda Lynn Testerly', dateOfBirth: '1950-04-22' }];
    const res = await get();
    expect(res.body.earlierOrders).toEqual([
      { paidAt: '2026-12-01T12:00:00.000Z', deliveredAt: '2026-12-02T11:30:00.000Z', fullBirthName: 'Brenda Lynn Testerly', dateOfBirth: '1950-04-22' },
    ]);
  });

  it('looks for the same email in any case, this offer, before this order, paid or already delivered', async () => {
    await get();
    const q = new PgDialect().sqlToQuery(state.where as never);
    expect(q.sql).toContain('lower(trim("be_orders"."email")) =');
    expect(q.sql).toContain('"be_orders"."created_at" <');
    expect(q.sql).toMatch(/"status" = \$\d+ or "be_orders"\."delivered_at" is not null/);
    expect(q.params).toEqual(expect.arrayContaining(['twelve-words', 'brenda@example.com', 'paid']));
  });

  it('is a 500 when the lookup fails, never an empty list, and logs no birth details', async () => {
    state.fail = true;
    expect((await get()).status).toBe(500);
    expect(JSON.stringify(Object.values(logged).flatMap((f) => f.mock.calls))).not.toMatch(/Brenda|1950/);
  });

  it("leaves every other offer's answer without the field", async () => {
    state.order = order({ offer: 'lucky-numbers', offerNumber: '12' });
    const res = await get('lucky-numbers');
    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty('earlierOrders');
  });
});
