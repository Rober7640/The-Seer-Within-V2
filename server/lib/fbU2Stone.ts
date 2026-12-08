// /fb Upsell 2 stone test (v1_fb_u2_stone_2026): who is in, and the one call that assigns,
// logs and answers. The route (GET /api/fb/u2-stone in server/routes.ts) is a thin wrapper.
//
// A copy of ./fbU2Copy.ts in shape, and it REUSES its eligibility (fbU2CopyIneligible) and
// path (fbU2Path): the same buyers as the magnet test are in (English /fb, no belief lane,
// a known topic, both paths). Everything is read off HER ORDER ROW, found by the checkout
// session id the Upsell 2 page already carries. Nothing the client says decides eligibility.
//
// Arms: A today's eight-stone Manifestation Bracelet (payload {}), B crackle
// ({"bracelet":"crackle"}), C rose ({"bracelet":"rose"}).
//
// ⛔ Every failure path answers `manifestation`, and only an assigned, enrolled arm is logged.
//
// The charge side lives here too (chargeBraceletFor): the page sends the bracelet it SHOWED,
// and the server accepts a stone only for an order this test could have shown one to.

import type { U2Bracelet, U2Stone } from '@shared/u2Bracelets';
import { parseU2Stone } from '@shared/u2Bracelets';
import { hashEmail } from './experiments';
import { fbU2CopyIneligible, fbU2Path, type FbU2CopyRow } from './fbU2Copy';

export interface FbU2StoneAnswer {
  bracelet: U2Bracelet;
  // Rose only: she saw the candle bend at her name (plain /fb chat B). Picks RITUAL_INSTRUCTION
  // bubble 1. Always false for manifestation and crackle (crackle has no candle line).
  candle: boolean;
}

export const FB_U2_STONE_MANIFESTATION: FbU2StoneAnswer = { bracelet: 'manifestation', candle: false };

// Same order-id shapes as fbU2Copy: a Stripe checkout session or a Payments.AI order.
const ORDER_ID_RE = /^(cs_(test|live)_[A-Za-z0-9]{10,200}|txn_[A-Za-z0-9_-]{4,200})$/;

export interface FbU2StoneExposureContext {
  conversationId: string;
  funnel: 'v1-fb';
  path: 'A' | 'B';
  topic: string;
  // true only when the rose arm's RITUAL_INSTRUCTION bubble 1 names the candle.
  candle: boolean;
  // The bracelet this arm shows. tallyUpsell2 compares it with conversations.upsell2_bracelet
  // (the bracelet actually charged) to count mismatches.
  bracelet: U2Bracelet;
}

export interface FbU2StoneArm {
  stone: U2Stone | null;
  variant: string | null;
  enrolled: boolean;
}

export interface FbU2StoneDeps {
  findOrder(orderId: string): Promise<FbU2CopyRow | null>;
  resolveArm(email: string): Promise<FbU2StoneArm>;
  sawCandle(visitorIds: string[]): Promise<boolean>;
  logExposure(subjectId: string, variant: string, context: FbU2StoneExposureContext): Promise<void>;
}

/**
 * Assign, log and answer, for the order this Upsell 2 page was opened with.
 *
 * `cookieVisitorId` is this browser's ab_vid (read, never set): it and the row's own
 * ab_visitor_id are the two ids her /fb chat could have been logged under. Only the rose arm
 * asks about the candle.
 *
 * The exposure is written LAST, after everything else is known.
 */
export async function fbU2StoneForOrder(
  orderId: unknown,
  cookieVisitorId: string | null | undefined,
  deps: FbU2StoneDeps,
): Promise<FbU2StoneAnswer> {
  try {
    if (typeof orderId !== 'string' || !ORDER_ID_RE.test(orderId)) return FB_U2_STONE_MANIFESTATION;
    const row = await deps.findOrder(orderId);
    if (!row || fbU2CopyIneligible(row)) return FB_U2_STONE_MANIFESTATION;

    const arm = await deps.resolveArm(row.email);
    const stone = parseU2Stone(arm.stone);
    const bracelet: U2Bracelet = stone ?? 'manifestation';

    let candle = false;
    if (stone === 'rose') {
      const ids = Array.from(
        new Set([row.abVisitorId, cookieVisitorId].filter((v): v is string => !!v)),
      );
      candle = ids.length > 0 ? await deps.sawCandle(ids) : false;
    }

    if (arm.enrolled && arm.variant) {
      await deps.logExposure(hashEmail(row.email), arm.variant, {
        conversationId: row.id,
        funnel: 'v1-fb',
        path: fbU2Path(row),
        topic: row.bucket as string,
        candle,
        bracelet,
      });
    }

    return { bracelet, candle };
  } catch {
    return FB_U2_STONE_MANIFESTATION;
  }
}

/**
 * Which bracelet a charge is FOR. The page sends the bracelet it actually showed (it falls
 * back to today's script if the assignment answer is slow, so the server's arm and the script
 * she saw can differ; the charge follows the script).
 *
 *  - absent, "manifestation" or anything malformed ⇒ manifestation, no warning: arm A and
 *    every other funnel send no `bracelet` at all.
 *  - a stone on an order this test could have shown one to (fbU2CopyIneligible passes) ⇒
 *    that stone.
 *  - a stone on any other order ⇒ manifestation, plus a warning for the log.
 *
 * The price NEVER depends on this: every arm is $47 / $30.
 */
export function chargeBraceletFor(
  requested: unknown,
  row: FbU2CopyRow | null | undefined,
): { bracelet: U2Bracelet; warning: string | null } {
  const stone = parseU2Stone(requested);
  if (!stone) return { bracelet: 'manifestation', warning: null };
  const why = fbU2CopyIneligible(row);
  if (why) return { bracelet: 'manifestation', warning: `stone "${stone}" refused for an ineligible order (${why})` };
  return { bracelet: stone, warning: null };
}
