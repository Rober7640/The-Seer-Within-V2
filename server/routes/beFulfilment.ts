import { Router, type NextFunction, type Request, type Response } from 'express';
import { randomUUID, timingSafeEqual } from 'crypto';
import { eq, sql } from 'drizzle-orm';
import { db } from '../lib/db';
import {
  be07ReadingGrades,
  be08Draws,
  beOrderIntake,
  beOrders,
  beSendAttempts,
  type BeOrder,
  type BeSendMessageType,
} from '@shared/schema';
import { BACKEND_OFFER_CATALOG, isBackendOfferKey, type BackendOffer } from '@shared/backendOffers';
import { getBeOrderBySession, recordBackendOrder } from '../lib/beOrders';
import { buildReading } from '../lib/soulmateReading';
import { getBe08Edition } from '../lib/be08Editions';
import { TWELVE_WORDS_OFFER_KEY, earlierTwelveWordsOrders } from '../lib/twelveWordsReorders';
import { getStripe } from '../lib/stripeAccount';
import { generateMarcus08Audio, isMarcusReport, type MarcusReport } from '../lib/marcus08Audio';
import logger from '../lib/logger';

// n8n's door into backend-deck fulfilment. Four endpoints, one caller: the workflow
// that writes her reading after she pays. Offer-generic — `/api/be/:offer/…` where
// `:offer` is a catalog key (shared/backendOffers.ts), e.g. `marcus-reading` for 08.
//
// Ported from improve-v1/v1-one-time-BEs/docs/07-marcus/07-server-spec.md §4, which
// specced exactly these calls for 07 and was never built. The decisions carry over:
//
// ── Why this is not on /api/backend ──────────────────────────────────────────────
// /api/backend is the BROWSER's door — booking, thank-you, 1-click upsell, no auth.
// This is a MACHINE's door: shared-secret only, no browser ever touches it. Mounting
// them together would mean one router where half the routes need a token and half
// must not have one.
//
// ── It refuses rather than guesses ───────────────────────────────────────────────
// A missing intake field or a missing draw is a 409 with every missing item NAMED,
// which surfaces in the n8n execution log. The alternative — defaulting a name, or
// fulfilling against no draw — sends her a reading she did not buy. Every failure
// here stops the workflow BEFORE any model call: nothing is charged, nothing is sent.
//
// ── PII ──────────────────────────────────────────────────────────────────────────
// ⛔ `full_birth_name` and `date_of_birth` go in the response body (n8n needs them to
// cut the numerology) and NOWHERE else: never in a log line, an error message, or a
// URL. Log only the session id, the offer, and which fields are missing BY NAME.

const router = Router();

// ─── auth ─────────────────────────────────────────────────────────────────────

/**
 * The shared secret n8n sends on every call.
 *
 * 503, never 200, when the variable is unset: an unconfigured server is OUR bug, and
 * the error-level log line is what the person debugging it needs to find. Not a 401 —
 * that would send them looking for a wrong token.
 */
function requireFulfilmentToken(req: Request, res: Response, next: NextFunction) {
  const expected = process.env.BE_FULFILMENT_TOKEN;
  if (!expected) {
    logger.error('be-fulfilment: BE_FULFILMENT_TOKEN is not configured — refusing every call');
    return res.status(503).json({ error: 'Fulfilment token not configured on server' });
  }

  const header = req.headers.authorization;
  const token = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token || !safeEqual(token, expected)) {
    logger.warn('be-fulfilment: unauthorized call', { path: req.path, ip: req.ip });
    return res.status(401).json({ error: 'Unauthorized' });
  }

  next();
}

/** Constant-time. Length is compared first because timingSafeEqual throws on a mismatch. */
function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

router.use(requireFulfilmentToken);

// ─── :offer ───────────────────────────────────────────────────────────────────

/** Resolves `:offer` to its catalog row, or 404s. Runs after auth on every route below. */
router.param('offer', (req: Request, res: Response, next: NextFunction, value: string) => {
  if (!isBackendOfferKey(value)) {
    return res.status(404).json({ error: 'Unknown offer.' });
  }
  res.locals.offer = BACKEND_OFFER_CATALOG[value];
  next();
});

function offerOf(res: Response): BackendOffer {
  return res.locals.offer as BackendOffer;
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function isSessionId(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith('cs_');
}

function iso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

/** drizzle's `date()` column reads back as 'YYYY-MM-DD'; tolerate a Date in case the mode changes. */
function dateOnly(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function errMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/**
 * The order for a POST body's `sessionId`, or the response already sent.
 *
 * No Stripe backstop here — by the time anything grades or delivers, the fulfilment GET
 * has already recorded the row. ⛔ An offer mismatch is a 404, not a 403: an 08 token
 * must not learn that a 07 order exists.
 */
async function resolveOrder(
  sessionId: string,
  offer: BackendOffer,
  res: Response,
): Promise<BeOrder | null> {
  const order = await getBeOrderBySession(sessionId);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return null;
  }
  if (order.offer !== offer.key) {
    logger.warn('be-fulfilment: order belongs to another offer', {
      session: sessionId, asked: offer.key, actual: order.offer,
    });
    res.status(404).json({ error: 'Order not found.' });
    return null;
  }
  return order;
}

// ─── GET /:offer/fulfilment/:sessionId ─────────────────────────────────────────

/**
 * The order joined to her intake and her draw, in the shape the workflow expects.
 *
 * ⚡ It records the order if the row is not there yet. n8n is started by the SAME Stripe
 * event as our own webhook, so its GET regularly wins the race — exactly the case
 * /api/backend/order/:sessionId already handles for the thank-you page, and the same
 * backstop: read the session from Stripe, record it, carry on. `recordBackendOrder`
 * upserts on the unique stripe_session_id, so whoever lands first there is one row.
 *
 * The edition snapshot lives INSIDE `draw.drawJson` — the draw agent stores
 * `{ contractVersion, edition: {…}, lens, positions, drawnAt }`. It is passed through
 * untouched; there is no editions table to join.
 */
router.get('/:offer/fulfilment/:sessionId', async (req: Request, res: Response) => {
  const offer = offerOf(res);
  const sessionId = String(req.params.sessionId || '');
  if (!isSessionId(sessionId)) {
    return res.status(400).json({ error: 'Invalid session.' });
  }

  try {
    let order = await getBeOrderBySession(sessionId);

    if (!order) {
      const stripe = getStripe();
      if (!stripe) return res.status(503).json({ error: 'Unavailable.' });

      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.payment_status !== 'paid') {
        // 402, not 404 — this is "not yet", and n8n's retries may still catch it.
        return res.status(402).json({ error: 'This order has not been paid.' });
      }
      if (session.metadata?.product !== offer.stripeProduct) {
        return res.status(404).json({ error: 'Order not found.' });
      }
      order = await recordBackendOrder(session);
    }

    if (!order) return res.status(404).json({ error: 'Order not found.' });

    // ⛔ Never fulfil another offer's order off this endpoint, and never fulfil a
    // refunded one — a refund that still posts a reading is money out and product out.
    if (order.offer !== offer.key) {
      logger.warn('be-fulfilment: fulfilment asked for another offer\'s order', {
        session: sessionId, asked: offer.key, actual: order.offer,
      });
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (order.status !== 'paid') {
      return res.status(409).json({ error: 'Order is not paid', status: order.status });
    }

    const [intake] = await db
      .select()
      .from(beOrderIntake)
      .where(eq(beOrderIntake.stripeSessionId, sessionId))
      .limit(1);

    const is08 = offer.number === '08';
    const draw = is08
      ? (await db.select().from(be08Draws).where(eq(be08Draws.orderId, order.id)).limit(1))[0] ?? null
      : null;

    if (is08) {
      // Refuse rather than guess. Name every missing item in ONE response so the
      // n8n log shows the whole gap, not the first hole.
      const missing: string[] = [];
      if (!intake) missing.push('intake');
      if (!intake?.fullBirthName) missing.push('full_birth_name');
      if (!intake?.dateOfBirth) missing.push('date_of_birth');
      if (!draw) missing.push('draw');
      if (missing.length) {
        // Field NAMES only — never the values.
        logger.error('be-fulfilment: order is not ready to fulfil', {
          session: sessionId, offer: offer.key, order: order.id, missing,
        });
        return res.status(409).json({ error: 'Order is not ready to fulfil', missing });
      }
    }

    // The edition she booked, loaded FRESH from the editions table (the draw's edition
    // snapshot predates any later edit and lacks the free-card emailMeaning). This is what
    // the PDF pipeline reads for the "first seen in your email" recap + the labels. Hero art
    // is not stored on the record — it follows the fixed per-slug convention below. 08 only.
    const edition = is08 && order.editionId
      ? await getBe08Edition(order.editionId, order.editionVersion)
      : null;

    // 14 only: what the same email bought before, so a second order gets a different reading.
    // ⛔ A lookup failure is a 500 (n8n retries, then HOLDs), never an empty list: that would
    // send her the reading she already has.
    const earlierOrders = offer.key === TWELVE_WORDS_OFFER_KEY ? await earlierTwelveWordsOrders(order) : null;

    return res.json({
      offer: offer.key,
      offerNumber: offer.number,
      ...(earlierOrders ? { earlierOrders } : {}),
      order: {
        id: order.id,
        stripeSessionId: order.stripeSessionId,
        email: order.email,
        firstName: order.firstName,
        // What Marcus calls her. The intake's own field wins; the ?fn= name is the fallback.
        displayFirstName: intake?.displayFirstName ?? order.firstName ?? null,
        amountCents: order.amountCents,
        readingCents: order.readingCents,
        bumpPurchased: order.bumpPurchased,
        bumpProductKey: order.bumpProductKey,
        editionId: order.editionId,
        editionVersion: order.editionVersion,
        dueAt: iso(order.dueAt),
        // The row is written by the paid webhook, so created_at is the payment moment
        // to within seconds. ISO-8601 — n8n's Wait node parses it.
        paidAt: iso(order.createdAt),
        lensCard: order.lensCard,
        lensMethodVersion: order.lensMethodVersion,
        deliveredAt: iso(order.deliveredAt),
        readingUrl: order.readingUrl,
      },
      intake: intake
        ? {
            fullBirthName: intake.fullBirthName,
            dateOfBirth: dateOnly(intake.dateOfBirth),
            speedBump: intake.speedBump,
            // Evelyn VSL (soulmate-initials, 10): stone lives ONLY on this intake row,
            // never on be_orders — Job B reads it from here, alongside the PII written
            // at checkout (Tasks 3 & 5). NULL on every other offer's intake row.
            stone: intake.stone,
            firstName: intake.firstName,
            email: intake.email,
          }
        : null,
      draw: draw
        ? {
            drawJson: draw.drawJson,
            drawMethodVersion: draw.drawMethodVersion,
            contextHash: draw.contextHash,
            createdAt: iso(draw.createdAt),
          }
        : null,
      edition: edition
        ? {
            id: edition.id,
            version: edition.version,
            slug: edition.slug,
            question: edition.question,
            theme: edition.theme,
            spread: edition.spread,
            // Hero art by the fixed per-edition convention (not stored on the record).
            heroImageUrl: `https://luna-assets-tsw.s3.ap-southeast-2.amazonaws.com/marcus/08/08-hero-${edition.slug}.jpg`,
            positions: edition.positions.map((p) => ({
              number: p.number,
              label: p.label,
              visibility: p.visibility,
              emailMeaning: p.emailMeaning ?? null,
            })),
          }
        : null,
    });
  } catch (err) {
    logger.error('be-fulfilment: fulfilment lookup failed', {
      session: sessionId, offer: offer.key, err: errMessage(err),
    });
    return res.status(500).json({ error: 'Could not load the order.' });
  }
});

// ─── GET /:offer/reading-html/:sessionId ───────────────────────────────────────

/**
 * The finished Soulmate Initials reading as self-contained HTML, for the n8n
 * delivery flow to render (PDFShift) → store → email.
 *
 * Only `soulmate-initials` (10) has an app-side reading engine; every other offer
 * writes its reading inside n8n, so they 404 here. Like the fulfilment GET, this
 * records the order from Stripe if n8n's call wins the race against our own webhook.
 *
 * ⚡ Runs the engine (deterministic facts + Claude prose) on each call — several
 * seconds. n8n must allow a generous timeout. The card art is embedded as data-URIs,
 * so the returned HTML needs no external fetch at render time.
 *
 * ⛔ PII (firstName, dateOfBirth, the reading prose) rides the response body only —
 * never a log line.
 */
router.get('/:offer/reading-html/:sessionId', async (req: Request, res: Response) => {
  const offer = offerOf(res);
  const sessionId = String(req.params.sessionId || '');
  if (!isSessionId(sessionId)) {
    return res.status(400).json({ error: 'Invalid session.' });
  }
  if (offer.key !== 'soulmate-initials') {
    return res.status(404).json({ error: 'No app-side reading for this offer.' });
  }

  try {
    // Same race backstop as the fulfilment GET: n8n and our own webhook fire on the
    // same Stripe event, so record the order here if it is not present yet.
    let order = await getBeOrderBySession(sessionId);
    if (!order) {
      const stripe = getStripe();
      if (!stripe) return res.status(503).json({ error: 'Unavailable.' });
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.payment_status !== 'paid') {
        return res.status(402).json({ error: 'This order has not been paid.' });
      }
      if (session.metadata?.product !== offer.stripeProduct) {
        return res.status(404).json({ error: 'Order not found.' });
      }
      order = await recordBackendOrder(session);
    }
    if (!order || order.offer !== offer.key) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (order.status !== 'paid') {
      return res.status(409).json({ error: 'Order is not paid', status: order.status });
    }

    const [intake] = await db
      .select()
      .from(beOrderIntake)
      .where(eq(beOrderIntake.stripeSessionId, sessionId))
      .limit(1);

    // Refuse rather than guess — name every missing field so the n8n log shows the gap.
    const firstName = intake?.firstName ?? order.firstName ?? null;
    const dateOfBirth = dateOnly(intake?.dateOfBirth);
    const stone = intake?.stone ?? null;
    if (!firstName || !dateOfBirth || !stone) {
      const missing: string[] = [];
      if (!firstName) missing.push('first_name');
      if (!dateOfBirth) missing.push('date_of_birth');
      if (!stone) missing.push('stone');
      logger.error('be-fulfilment: reading-html order is not ready', {
        session: sessionId, offer: offer.key, order: order.id, missing,
      });
      return res.status(409).json({ error: 'Order is not ready to fulfil', missing });
    }

    const { html, meta } = await buildReading({
      sessionId: order.stripeSessionId,
      firstName,
      dateOfBirth,
      stone,
      bump: order.bumpPurchased,
    });

    logger.info('be-fulfilment: reading-html built', {
      session: sessionId, offer: offer.key, order: order.id,
      initials: `${meta.initials.first}·${meta.initials.last}`,
    });

    // email + name travel in the body so the n8n flow has what AWeber + the filename need
    // without a second round trip to the fulfilment GET.
    return res.json({
      sessionId: order.stripeSessionId,
      email: order.email ?? intake?.email ?? null,
      firstName,
      stone,
      bump: order.bumpPurchased,
      initials: { first: meta.initials.first, last: meta.initials.last },
      html,
    });
  } catch (err) {
    logger.error('be-fulfilment: reading-html failed', {
      session: sessionId, offer: offer.key, err: errMessage(err),
    });
    // The reason rides the response too: this is a Bearer-gated machine endpoint
    // (only n8n calls it), so surfacing the cause in the n8n execution log beats
    // digging through Railway logs for the line above.
    return res.status(500).json({ error: 'Could not build the reading.', detail: errMessage(err) });
  }
});

// ─── POST /:offer/grade-log ────────────────────────────────────────────────────

/**
 * 🔴 THE MITIGATION. The workflow's rule is: on a failed grade, regenerate ONCE, then
 * send anyway. So a row here with pass=false is a reading that FAILED ITS RUBRIC AND WAS
 * DELIVERED TO A PAYING CUSTOMER. Nothing alerts. This row and the error log line below
 * are the only trace, and they only work if somebody reads them.
 *
 * Stored in be_07_reading_grades for EVERY offer. Despite its name the table is
 * offer-agnostic — (order_id → be_orders.id, attempt, pass, failed, why, reading) — and
 * a second identical table would split "find the bad sends" into two queries.
 *
 * Idempotent on (order_id, attempt): a retried POST updates its own row rather than
 * double-logging, and attempt 2 can never overwrite attempt 1.
 */
router.post('/:offer/grade-log', async (req: Request, res: Response) => {
  const offer = offerOf(res);
  const body = (req.body ?? {}) as Record<string, unknown>;

  const sessionId = body.sessionId;
  if (!isSessionId(sessionId)) return res.status(400).json({ error: 'Missing or invalid sessionId' });
  const attempt = Number.isInteger(body.attempt) && (body.attempt as number) >= 1
    ? (body.attempt as number)
    : null;
  if (attempt === null) return res.status(400).json({ error: 'Missing attempt' });
  if (typeof body.pass !== 'boolean') return res.status(400).json({ error: 'Missing pass' });

  const pass = body.pass;
  // Tolerant on purpose. The grader's JSON is model output; a malformed `failed` must
  // not cost us the whole log entry, which is the one thing that makes a bad send findable.
  const failed = Array.isArray(body.failed)
    ? (body.failed as unknown[]).filter((n): n is number => Number.isInteger(n))
    : [];
  const why = typeof body.why === 'string' ? body.why.slice(0, 4000) : null;
  const reading = typeof body.reading === 'string' ? body.reading : null;

  try {
    const order = await resolveOrder(sessionId, offer, res);
    if (!order) return;

    await db
      .insert(be07ReadingGrades)
      .values({ orderId: order.id, attempt, pass, failed, why, reading })
      .onConflictDoUpdate({
        target: [be07ReadingGrades.orderId, be07ReadingGrades.attempt],
        set: { pass, failed, why, reading },
      });

    if (!pass) {
      // ⛔ The one line an operator must be able to grep for. Deliberately error-level:
      // a customer is about to receive a reading that failed its own quality gate.
      logger.error('be-fulfilment: FAILED GRADE, SENDING ANYWAY — read this', {
        session: sessionId, offer: offer.key, order: order.id, attempt, failed, why,
      });
    } else {
      logger.info('be-fulfilment: grade logged', {
        session: sessionId, offer: offer.key, order: order.id, attempt, pass,
      });
    }

    return res.json({ ok: true, attempt });
  } catch (err) {
    logger.error('be-fulfilment: grade-log failed — a reading may be sent with NO audit record', {
      session: sessionId, offer: offer.key, attempt, err: errMessage(err),
    });
    return res.status(500).json({ error: 'Could not write the grade log' });
  }
});

// ─── POST /:offer/delivered ────────────────────────────────────────────────────

/**
 * Stamp the order once the reading is hosted.
 *
 * ⛔ delivered_at is COALESCEd in SQL, never overwritten. The FIRST delivery is the
 * truth; a retried POST must not move the timestamp and make a re-send look like the
 * original. `reading_url` IS replaced every time — a re-signed link is still her reading.
 *
 * The email is NOT sent here. T10 owns the send helper.
 */
router.post('/:offer/delivered', async (req: Request, res: Response) => {
  const offer = offerOf(res);
  const body = (req.body ?? {}) as Record<string, unknown>;

  const sessionId = body.sessionId;
  if (!isSessionId(sessionId)) return res.status(400).json({ error: 'Missing or invalid sessionId' });
  const readingUrl = typeof body.readingUrl === 'string' ? body.readingUrl.trim() : '';
  if (!/^https:\/\/\S+$/i.test(readingUrl)) {
    return res.status(400).json({ error: 'readingUrl must be an https URL' });
  }
  const readingBody = typeof body.readingBody === 'string' && body.readingBody.length > 0
    ? body.readingBody
    : null;

  try {
    const order = await resolveOrder(sessionId, offer, res);
    if (!order) return;

    const alreadyDelivered = order.deliveredAt != null;

    const [row] = await db
      .update(beOrders)
      .set({
        readingUrl,
        // Only when sent — never blank prose we already hold.
        ...(readingBody ? { readingBody } : {}),
        deliveredAt: sql`COALESCE(${beOrders.deliveredAt}, now())`,
        updatedAt: new Date(),
      })
      .where(eq(beOrders.id, order.id))
      .returning();

    if (!row) return res.status(404).json({ error: 'Order not found.' });

    // T10: fire written_delivery send here

    logger.info('be-fulfilment: delivered', {
      session: sessionId, offer: offer.key, order: order.id,
      deliveredAt: iso(row.deliveredAt), alreadyDelivered,
    });
    return res.json({ ok: true, deliveredAt: iso(row.deliveredAt), alreadyDelivered });
  } catch (err) {
    logger.error('be-fulfilment: delivered failed — she HAS the reading, the row is not stamped', {
      session: sessionId, offer: offer.key, err: errMessage(err),
    });
    return res.status(500).json({ error: 'Could not stamp the order' });
  }
});

// ─── POST /:offer/send-attempt ─────────────────────────────────────────────────

const SEND_MESSAGE_TYPES: readonly BeSendMessageType[] = [
  'order_confirmation',
  'audio_confirmation',
  'written_delivery',
  'audio_delivery',
];
const SEND_STATUSES = ['sent', 'failed', 'skipped'] as const;
type SendStatus = (typeof SEND_STATUSES)[number];

function isSendMessageType(value: unknown): value is BeSendMessageType {
  return typeof value === 'string' && (SEND_MESSAGE_TYPES as readonly string[]).includes(value);
}
function isSendStatus(value: unknown): value is SendStatus {
  return typeof value === 'string' && (SEND_STATUSES as readonly string[]).includes(value);
}

/**
 * Every transactional send, once. UNIQUE (stripe_session_id, message_type) — a retry
 * UPDATES that row (status / error / provider id / attempted_at); it never inserts a
 * second. That is what stops a replay sending her the same confirmation twice.
 */
router.post('/:offer/send-attempt', async (req: Request, res: Response) => {
  const offer = offerOf(res);
  const body = (req.body ?? {}) as Record<string, unknown>;

  const sessionId = body.sessionId;
  if (!isSessionId(sessionId)) return res.status(400).json({ error: 'Missing or invalid sessionId' });
  if (!isSendMessageType(body.messageType)) {
    return res.status(400).json({ error: 'Invalid messageType', allowed: SEND_MESSAGE_TYPES });
  }
  if (!isSendStatus(body.status)) {
    return res.status(400).json({ error: 'Invalid status', allowed: SEND_STATUSES });
  }
  const provider = typeof body.provider === 'string' ? body.provider.trim() : '';
  if (!provider) return res.status(400).json({ error: 'Missing provider' });

  const messageType = body.messageType;
  const status = body.status;
  const providerMessageId = typeof body.providerMessageId === 'string' ? body.providerMessageId : null;
  const error = typeof body.error === 'string' ? body.error.slice(0, 4000) : null;

  try {
    const order = await resolveOrder(sessionId, offer, res);
    if (!order) return;

    const attemptedAt = new Date();
    await db
      .insert(beSendAttempts)
      .values({
        offer: offer.key,
        stripeSessionId: sessionId,
        messageType,
        provider,
        providerMessageId,
        status,
        error,
        attemptedAt,
      })
      .onConflictDoUpdate({
        target: [beSendAttempts.stripeSessionId, beSendAttempts.messageType],
        set: { provider, providerMessageId, status, error, attemptedAt },
      });

    if (status === 'failed') {
      logger.error('be-fulfilment: send FAILED — she paid and may not have been emailed', {
        session: sessionId, offer: offer.key, messageType, provider, error,
      });
    } else {
      logger.info('be-fulfilment: send attempt logged', {
        session: sessionId, offer: offer.key, messageType, provider, status,
      });
    }

    return res.json({ ok: true });
  } catch (err) {
    logger.error('be-fulfilment: send-attempt log failed', {
      session: sessionId, offer: offer.key, messageType, err: errMessage(err),
    });
    return res.status(500).json({ error: 'Could not record the send attempt' });
  }
});

// ─── Report handoff (08 Marcus): PDF flow writes, audio flow reads ─────────────
//
// The two Marcus-08 fulfilment workflows never hand data to each other. The PDF flow
// (initial purchase) POSTs the STRUCTURED report here after it renders the reading; the
// audio flow (the LATER audio-upsell purchase) GETs it back to build narration. Decoupled
// through be_orders.reading_report (jsonb) — ⛔ NOT reading_body, which holds the delivered
// PROSE written by /delivered; this holds the machine-readable report the narrator consumes.

/**
 * Save the structured report onto the order. Body: { sessionId, report }.
 *
 * Idempotent — a re-run overwrites (a re-render is still her reading). Validates the same
 * shape generate-audio needs (opening + conclusion), so a report that saves here is a
 * report the audio flow can narrate.
 */
router.post('/:offer/save-report', async (req: Request, res: Response) => {
  const offer = offerOf(res);
  const body = (req.body ?? {}) as Record<string, unknown>;

  const sessionId = body.sessionId;
  if (!isSessionId(sessionId)) return res.status(400).json({ error: 'Missing or invalid sessionId' });
  if (!isMarcusReport(body.report)) {
    return res.status(400).json({ error: 'Missing or invalid report (need at least opening + conclusion)' });
  }
  const report = body.report;

  try {
    const order = await resolveOrder(sessionId, offer, res);
    if (!order) return;

    const [row] = await db
      .update(beOrders)
      .set({ readingReport: report, updatedAt: new Date() })
      .where(eq(beOrders.id, order.id))
      .returning();

    if (!row) return res.status(404).json({ error: 'Order not found.' });

    // ⛔ Never log the report — it is the whole reading. Session + order only.
    logger.info('be-fulfilment: report saved', {
      session: sessionId, offer: offer.key, order: order.id,
    });
    return res.json({ ok: true });
  } catch (err) {
    logger.error('be-fulfilment: save-report failed — the audio flow will find no report', {
      session: sessionId, offer: offer.key, err: errMessage(err),
    });
    return res.status(500).json({ error: 'Could not save the report' });
  }
});

/**
 * Read the saved report back for the audio flow. Returns { ready: true, report } once
 * saved, else { ready: false } — a 200, meaning "not yet", so the audio flow can poll or
 * proceed. A missing/other-offer order is still a 404 (resolveOrder). As audio is an
 * upsell that fires after the PDF flow, the report should already be there.
 */
router.get('/:offer/report/:sessionId', async (req: Request, res: Response) => {
  const offer = offerOf(res);
  const sessionId = String(req.params.sessionId || '');
  if (!isSessionId(sessionId)) return res.status(400).json({ error: 'Invalid session.' });

  try {
    const order = await resolveOrder(sessionId, offer, res);
    if (!order) return;

    const ready = order.readingReport != null;
    // ⛔ No report content in the log line — it echoes the entire reading.
    logger.info('be-fulfilment: report fetched', {
      session: sessionId, offer: offer.key, order: order.id, ready,
    });
    if (!ready) return res.json({ ready: false });
    return res.json({ ready: true, report: order.readingReport });
  } catch (err) {
    logger.error('be-fulfilment: get-report failed', {
      session: sessionId, offer: offer.key, err: errMessage(err),
    });
    return res.status(500).json({ error: 'Could not load the report' });
  }
});

// ─── Audio (08 Marcus): server generates + assembles + uploads to Supabase ─────

// The audio run is long (~5 min for a full reading), so this is ASYNC: POST starts
// the job and returns a jobId; n8n polls GET /:offer/audio-status/:jobId until it
// reports done, then reads audioUrl. A synchronous ~5-min HTTP response would trip
// the edge-proxy timeout. The generation itself (fal.ai queue + ffmpeg assembly +
// Supabase upload) lives in server/lib/marcus08Audio.ts.
//
// The job store is in-memory: a redeploy mid-job forgets it, and n8n simply
// re-POSTs (fal/Supabase are idempotent by fileName via x-upsert). Fine for this
// low-volume lane; a DB-backed store is the follow-up if volume grows.

interface AudioJob {
  status: 'processing' | 'done' | 'error';
  startedAt: number;
  finishedAt?: number;
  audioUrl?: string;
  segmentCount?: number;
  bytes?: number;
  elapsedMs?: number;
  error?: string;
}

const audioJobs = new Map<string, AudioJob>();
const AUDIO_JOB_TTL_MS = 60 * 60 * 1000; // forget finished jobs an hour after they finish

function reapAudioJobs() {
  const now = Date.now();
  audioJobs.forEach((job, id) => {
    if (job.finishedAt && now - job.finishedAt > AUDIO_JOB_TTL_MS) audioJobs.delete(id);
  });
}

/**
 * Start an audio job. Body: { fileName, report, voiceUrl? }.
 * `report` is the STRUCTURED reading (n8n passes it from the write-report stage);
 * `fileName` is n8n's per-order name (we sanitise + force .mp3). Returns 202 + jobId.
 */
router.post('/:offer/generate-audio', (req: Request, res: Response) => {
  const offer = offerOf(res);
  const body = (req.body ?? {}) as Record<string, unknown>;

  const fileName = typeof body.fileName === 'string' ? body.fileName.trim() : '';
  if (!fileName) return res.status(400).json({ error: 'Missing fileName' });
  if (!isMarcusReport(body.report)) {
    return res.status(400).json({ error: 'Missing or invalid report (need at least opening + conclusion)' });
  }
  const voiceUrl = typeof body.voiceUrl === 'string' && /^https:\/\/\S+$/i.test(body.voiceUrl)
    ? body.voiceUrl
    : undefined;

  reapAudioJobs();
  const jobId = randomUUID();
  audioJobs.set(jobId, { status: 'processing', startedAt: Date.now() });

  // fire-and-forget; the outcome is read back via audio-status
  void (async () => {
    try {
      const r = await generateMarcus08Audio({ report: body.report as MarcusReport, fileName, voiceUrl });
      audioJobs.set(jobId, { status: 'done', startedAt: audioJobs.get(jobId)!.startedAt, finishedAt: Date.now(), ...r });
      logger.info('be-fulfilment: audio job done', { offer: offer.key, jobId, segments: r.segmentCount, elapsedMs: r.elapsedMs });
    } catch (err) {
      audioJobs.set(jobId, { status: 'error', startedAt: audioJobs.get(jobId)!.startedAt, finishedAt: Date.now(), error: errMessage(err) });
      logger.error('be-fulfilment: audio job FAILED — she paid and has no audio', { offer: offer.key, jobId, err: errMessage(err) });
    }
  })();

  logger.info('be-fulfilment: audio job started', { offer: offer.key, jobId, fileName });
  return res.status(202).json({ ok: true, jobId, statusPath: `/api/be/${offer.key}/audio-status/${jobId}` });
});

/** Poll an audio job. Returns processing | done (with audioUrl) | error. */
router.get('/:offer/audio-status/:jobId', (req: Request, res: Response) => {
  const job = audioJobs.get(String(req.params.jobId));
  if (!job) return res.status(404).json({ error: 'Unknown or expired jobId' });
  if (job.status === 'done') {
    return res.json({ status: 'done', audioUrl: job.audioUrl, segmentCount: job.segmentCount, bytes: job.bytes, elapsedMs: job.elapsedMs });
  }
  if (job.status === 'error') return res.json({ status: 'error', error: job.error });
  return res.json({ status: 'processing', elapsedMs: Date.now() - job.startedAt });
});

export default router;
