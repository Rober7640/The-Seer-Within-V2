// Stripe 1-click upsells: charge ONCE per order, however many times "Yes" is pressed.
//
// Found 2026-12-03 (Lewis; Mike saw it on the French Upsell 1): /api/upsell/charge and
// /api/upsell2/charge billed the saved card on EVERY request. Four live orders were
// charged twice between 14 Nov and 2 Dec (3 × Upsell 1, 1 × Upsell 2), the repeat
// 7–34 minutes after the first: she came back to the page and pressed Yes again. In
// all four the order was ALREADY stamped bought when the repeat arrived, so a check
// before charging would have stopped every one. The Payments.AI path already had this
// guard (paiLive.ts boughtRef/once); the Stripe path now matches it, in three layers:
//
//   1. upsellChargeQueue: requests for the SAME order + step run one at a time, so a
//      double tap waits for the first charge instead of racing it;
//   2. stripeUpsellAlreadyBought: inside the queue, an order already stamped bought is
//      answered "already purchased" with its payment id, and NOT charged;
//   3. the Stripe idempotency key on each charge (Mayur, 2026-12-03, in routes.ts:
//      `u1-<order>-<cents>` / `u2-<order>-<cents>`): Stripe itself returns the first charge
//      for a repeat within 24h, even from another server instance.
//
// Every first-time charge behaves exactly as before.
import type { NextFunction, Request, Response } from "express";

export type StripeUpsellStep = "upsell1" | "upsell2";

/** The columns this guard reads (a subset of the conversations row). */
export interface UpsellBoughtState {
  upsellPurchased?: boolean | null;
  upsellPaymentId?: string | null;
  upsell2Purchased?: boolean | null;
  upsell2PaymentId?: string | null;
}

/** The payment id of an upsell this order already bought, or null if not bought yet. */
export function stripeUpsellAlreadyBought(
  convo: UpsellBoughtState | null | undefined,
  step: StripeUpsellStep,
): string | null {
  if (!convo) return null;
  if (step === "upsell1") return convo.upsellPurchased && convo.upsellPaymentId ? convo.upsellPaymentId : null;
  return convo.upsell2Purchased && convo.upsell2PaymentId ? convo.upsell2PaymentId : null;
}

// ── one at a time per order ─────────────────────────────────────────────────
const QUEUES = new Map<string, Promise<void>>();
// Never hold a queue longer than this, even if a response somehow never finishes.
const MAX_HOLD_MS = 60_000;

/** Wait for any earlier request for `key`, then hold the queue until `release()`. */
export async function acquireUpsellTurn(key: string): Promise<() => void> {
  const prior = QUEUES.get(key) ?? Promise.resolve();
  let release!: () => void;
  const mine = new Promise<void>((resolve) => {
    release = resolve;
  });
  const tail = prior.then(() => mine);
  QUEUES.set(key, tail);
  await prior;
  let released = false;
  const timer = setTimeout(() => done(), MAX_HOLD_MS);
  timer.unref?.();
  function done() {
    if (released) return;
    released = true;
    clearTimeout(timer);
    release();
    if (QUEUES.get(key) === tail) QUEUES.delete(key);
  }
  return done;
}

/**
 * Express middleware: requests for the same order + step are handled one at a time.
 * The turn is released when the response finishes (or the connection closes). A body
 * with no usable order id passes straight through (the route rejects it anyway).
 */
export function upsellChargeQueue(step: StripeUpsellStep) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const id = req.body?.checkoutSessionId;
    if (typeof id !== "string" || id.length === 0 || id.length > 300) return next();
    const done = await acquireUpsellTurn(`${step}:${id}`);
    res.once("finish", done);
    res.once("close", done);
    next();
  };
}
