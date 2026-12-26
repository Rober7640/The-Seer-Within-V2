import { and, asc, eq, isNotNull, lt, or, sql } from 'drizzle-orm';
import { db } from './db';
import { beOrderIntake, beOrders, type BeOrder } from '@shared/schema';

// Offer 14 · what the same email bought before this order (Joel 2026-12-26: a customer who orders
// again must not get the same PDF). The readings are fixed, so n8n replays these, oldest first, to
// know which ones she has already had. Two callers: the fulfilment GET, and the purchase tag.
//
// ⛔ PII: birth names and dates. Response body only, never a log line.

export const TWELVE_WORDS_OFFER_KEY = 'twelve-words';

export interface EarlierTwelveWordsOrder {
  paidAt: string | null;
  deliveredAt: string | null;
  fullBirthName: string | null;
  dateOfBirth: string | null;
}

const isoOf = (v: Date | string | null | undefined): string | null =>
  !v ? null : v instanceof Date ? v.toISOString() : new Date(v).toISOString();
const dayOf = (v: Date | string | null | undefined): string | null =>
  !v ? null : v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10);

/**
 * Her earlier twelve-words orders, oldest first. An order counts when it is still paid, or when its
 * reading went out: a refund after delivery doesn't un-read it. A refund before delivery doesn't count.
 */
export async function earlierTwelveWordsOrders(order: BeOrder): Promise<EarlierTwelveWordsOrder[]> {
  const email = (order.email || '').trim().toLowerCase();
  if (!email || !order.createdAt) return [];
  const rows = await db
    .select({
      createdAt: beOrders.createdAt,
      deliveredAt: beOrders.deliveredAt,
      fullBirthName: beOrderIntake.fullBirthName,
      dateOfBirth: beOrderIntake.dateOfBirth,
    })
    .from(beOrders)
    .leftJoin(beOrderIntake, eq(beOrderIntake.stripeSessionId, beOrders.stripeSessionId))
    .where(
      and(
        eq(beOrders.offer, TWELVE_WORDS_OFFER_KEY),
        eq(sql`lower(trim(${beOrders.email}))`, email),
        lt(beOrders.createdAt, order.createdAt),
        or(eq(beOrders.status, 'paid'), isNotNull(beOrders.deliveredAt)),
      ),
    )
    .orderBy(asc(beOrders.createdAt));
  return rows.map((r) => ({
    paidAt: isoOf(r.createdAt),
    deliveredAt: isoOf(r.deliveredAt),
    fullBirthName: r.fullBirthName ?? null,
    dateOfBirth: dayOf(r.dateOfBirth),
  }));
}
