import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { conversations, smsConsents, type Conversation, type InsertConversation, type PaymentGateway, type InsertSmsConsent } from "@shared/schema";
import { eq, desc, sql } from "drizzle-orm";
import logger from "./logger";
import { activeStripeAccountTag } from "./stripeAccount";

// Override pg's default timestamp parsers to ALWAYS treat as UTC.
// OID 1114 = timestamp without time zone
// OID 1184 = timestamp with time zone
// Without this, pg parses "timestamp without time zone" in the server's LOCAL
// timezone, causing a 5.5-hour billing error when the server runs in IST.
pg.types.setTypeParser(1114, (str: string) => new Date(str.replace(' ', 'T') + 'Z'));
pg.types.setTypeParser(1184, (str: string) => new Date(str));

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 30,                    // Up from default 10 — supports 200-500 concurrent users
  min: 2,                     // Keep 2 connections warm at all times
  idleTimeoutMillis: 30000,   // Release idle connections after 30s
  connectionTimeoutMillis: 3000, // Fail fast if pool is exhausted (vs hanging forever)
});

// Prevent idle connection drops from crashing the process
pool.on('error', (err) => {
  logger.error('Unexpected DB pool error', { error: err.message });
});

// Kill runaway queries after 8 seconds so they don't hold connections under load
pool.on('connect', (client) => {
  // Force UTC so pg's timestamp parser always creates correct Date objects,
  // regardless of the server's local timezone (fixes IST billing bug).
  client.query("SET timezone = 'UTC'").catch((err) => {
    logger.error('CRITICAL: Failed to set timezone to UTC on DB connection', { error: err.message });
  });
  client.query('SET statement_timeout = 8000').catch((err) => {
    logger.error('Failed to set statement_timeout on DB connection', { error: err.message });
  });
});

export const db = drizzle(pool, {
  logger: {
    logQuery(query: string, params: unknown[]) {
      // Only log billing-related queries to avoid noise
      if (query.includes('coins_charged') || query.includes('coin_balance') || query.includes('duration_seconds')) {
        logger.info('DRIZZLE_SQL', { query: query.substring(0, 500), params: JSON.stringify(params).substring(0, 300) });
      }
    },
  },
});

export interface ConversationRecord {
  id?: string;
  email: string;
  firstName: string;
  location?: string;
  timeOfDay?: string;
  bucket?: string;
  subBucket?: string;
  personName?: string;
  concern?: string;
  deeperResponse?: string;
  vision?: string;
  emotionalResponse?: string;
  blockSource?: string;
  commitmentResponse?: string;
  purchased?: boolean;
  purchaseType?: string;
  objectionCount?: number;
  conversationState?: string;
  messages?: string;
  // The `ab_vid` visitor cookie this lead arrived on — the join between a
  // LANDER-time experiment exposure and the purchase it produced. FIRST WRITE WINS
  // (see saveConversation): once a conversation carries a visitor id it is never
  // reassigned, so a returning buyer on a fresh cookie stays credited to the lander
  // that originally converted her rather than moving between arms.
  abVisitorId?: string;
  // The belief lane (/fb?lane=<id>) this lead came through, already validated
  // against shared/beliefLanes.ts by the route. FIRST NON-NULL WRITE WINS, for the
  // abVisitorId reason below: a returning buyer is never moved from one lane to
  // another (or back to plain /fb) by a later visit. Needs
  // improve-v1/add-conversations-lane-column-2026-11-18.sql applied first.
  lane?: string;
}

export async function saveConversation(data: ConversationRecord): Promise<string | null> {
  logger.info('DB: Saving conversation for:', data.email);
  try {
    const existing = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(eq(conversations.email, data.email))
      .orderBy(desc(conversations.createdAt))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(conversations)
        .set({
          firstName: data.firstName,
          location: data.location,
          timeOfDay: data.timeOfDay,
          bucket: data.bucket,
          subBucket: data.subBucket,
          personName: data.personName,
          concern: data.concern,
          deeperResponse: data.deeperResponse,
          vision: data.vision,
          emotionalResponse: data.emotionalResponse,
          blockSource: data.blockSource,
          commitmentResponse: data.commitmentResponse,
          purchased: data.purchased,
          purchaseType: data.purchaseType,
          objectionCount: data.objectionCount,
          conversationState: data.conversationState,
          messages: data.messages,
          // FIRST WRITE WINS. COALESCE keeps whatever is already there, so a
          // conversation is never moved from one visitor to another.
          //
          // WHY THAT DIRECTION. saveConversation upserts on EMAIL, so this update
          // path is exactly the returning-buyer case: same email, possibly a brand
          // new `ab_vid` (new device, cleared cookies). Overwriting would re-point
          // her purchase at the latest lander she happened to touch and away from the
          // exposure that actually converted her — and since arms are assigned per
          // cookie, that would shuffle revenue between arms on every repeat visit.
          // Repeat visitors are ~23% of sessions but ~57% of main buys on these
          // funnels, so that is not a rounding error.
          //
          // Omitted entirely when no cookie was sent, so a lead with no visitor id
          // cannot blank an id already recorded.
          ...(data.abVisitorId
            ? { abVisitorId: sql`COALESCE(${conversations.abVisitorId}, ${data.abVisitorId})` }
            : {}),
          // Same rule for the belief lane: never blanked, never moved.
          ...(data.lane
            ? { lane: sql`COALESCE(${conversations.lane}, ${data.lane})` }
            : {}),
          updatedAt: new Date(),
        })
        .where(eq(conversations.id, existing[0].id));

      logger.info('DB: Updated existing conversation:', existing[0].id);
      return existing[0].id;
    } else {
      const inserted = await db
        .insert(conversations)
        .values({
          email: data.email,
          firstName: data.firstName,
          location: data.location,
          timeOfDay: data.timeOfDay,
          bucket: data.bucket,
          subBucket: data.subBucket,
          personName: data.personName,
          concern: data.concern,
          deeperResponse: data.deeperResponse,
          vision: data.vision,
          emotionalResponse: data.emotionalResponse,
          blockSource: data.blockSource,
          commitmentResponse: data.commitmentResponse,
          purchased: data.purchased,
          purchaseType: data.purchaseType,
          objectionCount: data.objectionCount,
          conversationState: data.conversationState,
          messages: data.messages,
          abVisitorId: data.abVisitorId,
          lane: data.lane,
        })
        .returning({ id: conversations.id });

      logger.info('DB: Created new conversation:', inserted[0]?.id);
      return inserted[0]?.id || null;
    }
  } catch (error) {
    logger.error("DB ERROR - Database save error:", error);
    return null;
  }
}

export async function getConversationByEmail(email: string): Promise<Conversation | null> {
  try {
    const result = await db
      .select()
      .from(conversations)
      .where(eq(conversations.email, email))
      .orderBy(desc(conversations.createdAt))
      .limit(1);

    return result[0] || null;
  } catch (error) {
    logger.error("Database fetch error:", error);
    return null;
  }
}

// Lookup by the conversation's own random UUID. Used by the emailed recovery
// link: the id is unguessable, so unlike a lookup keyed on email it can't be
// used to enumerate other people's readings.
export async function getConversationById(id: string): Promise<Conversation | null> {
  try {
    const result = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, id))
      .limit(1);

    return result[0] || null;
  } catch (error) {
    logger.error("Database fetch error:", error);
    return null;
  }
}

export async function markPurchased(email: string, purchaseType: "main" | "downsell"): Promise<void> {
  try {
    await db
      .update(conversations)
      .set({
        purchased: true,
        purchaseType,
        updatedAt: new Date(),
      })
      .where(eq(conversations.email, email));
  } catch (error) {
    logger.error("Database purchase update error:", error);
  }
}

export async function updateStripeData(
  email: string,
  stripeData: {
    /**
     * REQUIRED. Which processor took the money — the ONLY thing that separates a
     * Stripe row from a Payments.AI one, because both write the three `stripe*`
     * id columns below and Payments.AI customers are also `cus_`-prefixed. The
     * 50/50 gateway test reads this column, so a default here would be a guess
     * about revenue attribution. Three call sites; tsc keeps the fourth honest.
     */
    paymentGateway: PaymentGateway;
    stripeSessionId: string;
    stripeCustomerId: string;
    stripePaymentMethodId?: string;
    mainPurchaseAmount?: number;
    // V1 order bump. Every field is optional and drizzle omits `undefined` keys
    // from both the UPDATE and the INSERT, so the callers that don't pass them
    // (the Stripe-fallback path in particular) leave any existing bump data
    // untouched rather than blanking it.
    //
    // 🔴 mainPurchaseAmount stays the MAIN offer alone even on a bump order —
    // the price test and /admin/price-test both read it as main-offer revenue.
    // The bump total lives here instead.
    bumpOffered?: boolean;
    bumpPurchased?: boolean;
    bumpBucket?: string;
    bumpAmountCents?: number;
  },
  userData?: {
    firstName?: string;
    bucket?: string;
  }
): Promise<void> {
  try {
    let existing = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(eq(conversations.email, email))
      .orderBy(desc(conversations.createdAt))
      .limit(1);

    // Same buyer, different capitals: the Payments.AI order carries her email
    // lower-cased while her chat row keeps what she typed ("Cai@…"), so the exact
    // match above misses and the INSERT below would file the sale on a new orphan
    // row with no price_variant — invisible to the gateway split and price test.
    // Only runs when the exact match finds nothing, so every row that matched
    // before still takes exactly the same path.
    if (existing.length === 0) {
      existing = await db
        .select({ id: conversations.id })
        .from(conversations)
        .where(sql`lower(${conversations.email}) = lower(${email})`)
        .orderBy(desc(conversations.createdAt))
        .limit(1);
    }

    if (existing.length > 0) {
      await db
        .update(conversations)
        .set({
          paymentGateway: stripeData.paymentGateway,
          stripeSessionId: stripeData.stripeSessionId,
          stripeCustomerId: stripeData.stripeCustomerId,
          stripePaymentMethodId: stripeData.stripePaymentMethodId,
          // ⚠️ MEANINGLESS ON A PAYMENTS.AI ROW, deliberately left that way. Those
          // ids resolve against no Stripe account, so 'A' here is a lie — but
          // markUpsellPurchased/markUpsell2Purchased re-stamp this field
          // unconditionally from eight call sites on the LIVE Stripe path, so
          // conditioning it here only made the value INCONSISTENT (null without
          // upsells, 'A' with them — observed on the 18 Sep dev smoke test).
          // Read payment_gateway to tell the processors apart; never this.
          stripeAccount: activeStripeAccountTag(),
          mainPurchaseAmount: stripeData.mainPurchaseAmount,
          bumpOffered: stripeData.bumpOffered,
          bumpPurchased: stripeData.bumpPurchased,
          bumpBucket: stripeData.bumpBucket,
          bumpAmountCents: stripeData.bumpAmountCents,
          updatedAt: new Date(),
        })
        .where(eq(conversations.id, existing[0].id));
    } else {
      await db
        .insert(conversations)
        .values({
          email: email,
          firstName: userData?.firstName || 'Friend',
          bucket: userData?.bucket,
          paymentGateway: stripeData.paymentGateway,
          stripeSessionId: stripeData.stripeSessionId,
          stripeCustomerId: stripeData.stripeCustomerId,
          stripePaymentMethodId: stripeData.stripePaymentMethodId,
          // See the UPDATE branch above — meaningless on a Payments.AI row, and
          // left that way on purpose. payment_gateway is the discriminator.
          stripeAccount: activeStripeAccountTag(),
          mainPurchaseAmount: stripeData.mainPurchaseAmount,
          bumpOffered: stripeData.bumpOffered,
          bumpPurchased: stripeData.bumpPurchased,
          bumpBucket: stripeData.bumpBucket,
          bumpAmountCents: stripeData.bumpAmountCents,
        });
      logger.info(`Created new conversation for ${email} with Stripe session`);
    }
  } catch (error) {
    logger.error("Database Stripe update error:", error);
  }
}

export async function getConversationByStripeSession(sessionId: string): Promise<Conversation | null> {
  try {
    const result = await db
      .select()
      .from(conversations)
      .where(eq(conversations.stripeSessionId, sessionId))
      .limit(1);

    return result[0] || null;
  } catch (error) {
    logger.error("Database fetch by session error:", error);
    return null;
  }
}

export async function markUpsellOffered(sessionId: string): Promise<void> {
  try {
    await db
      .update(conversations)
      .set({
        upsellOffered: true,
        updatedAt: new Date(),
      })
      .where(eq(conversations.stripeSessionId, sessionId));
  } catch (error) {
    logger.error("Database upsell offered update error:", error);
  }
}

// Stamp the browser-independent "front-end payment actually completed" signal
// from the Stripe checkout.session.completed webhook. Matched by the checkout
// session id that /api/checkout saved on the row (updateStripeData) BEFORE
// payment, so it lands even when the buyer never loads /welcome1 (the case the
// legacy upsell_offered signal misses).
//
// 🔴 NO `main_paid_at IS NULL` GUARD (removed 2026-08-06). It existed to make
// Stripe's webhook retries no-ops — but `conversations` is keyed by EMAIL and the
// row is REUSED across purchases, so once a buyer had any stamp their SECOND
// purchase could never stamp again and the column froze at their first sale.
// Returning visitors are ~57% of main buys, so that silently mis-dated most
// repeat revenue. Matching on stripeSessionId alone is the correct scope:
// /api/checkout overwrites that id on every new checkout, so a retry for the SAME
// session just rewrites the same value (still idempotent in effect) while a NEW
// session stamps fresh.
//
// 🔑 tallyV1Main now DEPENDS on this being a per-purchase timestamp — it is the
// only signal that distinguishes "bought during the test" from "bought in April
// and merely visited during the test". See V1_IN_TEST_PURCHASE in experiments.ts.
//
// Reporting-only — nothing in the funnel / checkout / pricing / variant-assignment
// reads this column.
export async function markMainPaid(sessionId: string): Promise<void> {
  try {
    await db
      .update(conversations)
      .set({
        mainPaidAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(conversations.stripeSessionId, sessionId));
  } catch (error) {
    logger.error("Database markMainPaid update error:", error);
  }
}

// Save the phone Stripe Checkout collected (every V1 reading funnel —
// see checkoutPhone.ts). Matched on the checkout session id like markMainPaid, so
// a Stripe webhook retry just rewrites the same value. Non-throwing: a failure
// here must never break the purchase webhook or the upsell page load.
export async function savePhoneForSession(sessionId: string, phone: string): Promise<void> {
  try {
    await db
      .update(conversations)
      .set({
        phone: phone.slice(0, 40),
        updatedAt: new Date(),
      })
      .where(eq(conversations.stripeSessionId, sessionId));
  } catch (error) {
    logger.error("Database savePhoneForSession update error:", error);
  }
}

// Write the buyer's SMS consent answer (see server/lib/smsConsent.ts). One row per
// checkout session — a Stripe webhook retry hits the unique index and does nothing,
// so the FIRST answer recorded is never overwritten. The conversation id is looked
// up the same way savePhoneForSession matches its row. Non-throwing: a failure here
// must never break the purchase webhook (the answer is still on the Stripe session).
export async function recordSmsConsent(
  record: Omit<InsertSmsConsent, "conversationId">,
): Promise<void> {
  try {
    const [convo] = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(eq(conversations.stripeSessionId, record.stripeSessionId))
      .limit(1);
    await db
      .insert(smsConsents)
      .values({ ...record, phone: record.phone.slice(0, 40), conversationId: convo?.id ?? null })
      .onConflictDoNothing({ target: smsConsents.stripeSessionId });
  } catch (error) {
    logger.error("Database recordSmsConsent insert error:", error);
  }
}

// Standalone post-purchase SMS opt-in (server/lib/smsConsent.ts, Twilio 30446 fix).
// Written ONLY when she ticks the box and presses "Text me". Pressing it again (e.g.
// to fix a typo in her number) updates the same row. 🔴 Never overwrites a row the
// OLD checkout question wrote for the same session (source "stripe_checkout") — that
// audit record stays as it was; the result is then "conflict". Throws on DB error
// (the caller turns it into a 500 so she sees it didn't save).
export async function upsertSmsOptIn(
  record: Omit<InsertSmsConsent, "conversationId" | "consented" | "optedOutAt">,
): Promise<"saved" | "conflict"> {
  const [convo] = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(eq(conversations.stripeSessionId, record.stripeSessionId))
    .limit(1);
  const values = {
    ...record,
    phone: record.phone.slice(0, 40),
    consented: true,
    optedOutAt: null,
    conversationId: convo?.id ?? null,
  };
  const rows = await db
    .insert(smsConsents)
    .values(values)
    .onConflictDoUpdate({
      target: smsConsents.stripeSessionId,
      set: {
        phone: values.phone,
        consented: true,
        consentText: values.consentText,
        consentVersion: values.consentVersion,
        ip: values.ip ?? null,
        email: values.email ?? null,
        funnel: values.funnel ?? null,
        consentedAt: values.consentedAt,
        optedOutAt: null,
        conversationId: values.conversationId,
      },
      setWhere: sql`${smsConsents.source} = ${record.source}`,
    })
    .returning({ id: smsConsents.id });
  return rows.length > 0 ? "saved" : "conflict";
}

/** The opt-in row for this checkout session, if any (for the thank-you page). */
export async function getSmsConsentForSession(
  stripeSessionId: string,
): Promise<{ consented: boolean; source: string; optedOutAt: Date | null } | null> {
  const [row] = await db
    .select({ consented: smsConsents.consented, source: smsConsents.source, optedOutAt: smsConsents.optedOutAt })
    .from(smsConsents)
    .where(eq(smsConsents.stripeSessionId, stripeSessionId))
    .limit(1);
  return row ?? null;
}

export async function markUpsellPurchased(
  sessionId: string,
  upsellPaymentId: string,
  upsellAmount: number
): Promise<void> {
  try {
    await db
      .update(conversations)
      .set({
        upsellPurchased: true,
        upsellPaymentId,
        upsellAmount,
        // Upsell PI is created on the active account; in normal flow this matches
        // the row's existing tag (same account as the main purchase).
        stripeAccount: activeStripeAccountTag(),
        updatedAt: new Date(),
      })
      .where(eq(conversations.stripeSessionId, sessionId));
  } catch (error) {
    logger.error("Database upsell purchase update error:", error);
  }
}

export async function saveShippingAddress(
  sessionId: string,
  address: {
    name: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postal: string;
    country: string;
  }
): Promise<boolean> {
  try {
    const result = await db
      .update(conversations)
      .set({
        shippingName: address.name,
        shippingLine1: address.line1,
        shippingLine2: address.line2 || null,
        shippingCity: address.city,
        shippingState: address.state,
        shippingPostal: address.postal,
        shippingCountry: address.country,
        updatedAt: new Date(),
      })
      .where(eq(conversations.stripeSessionId, sessionId))
      .returning({ id: conversations.id });

    if (result.length === 0) {
      logger.error("saveShippingAddress: 0 rows updated — no conversation found for session", { sessionId });
      return false;
    }
    logger.info("saveShippingAddress: shipping saved successfully", { sessionId, rowsUpdated: result.length });
    return true;
  } catch (error) {
    logger.error("Database shipping save error:", error);
    return false;
  }
}

export async function markUpsell2Offered(sessionId: string): Promise<void> {
  try {
    await db
      .update(conversations)
      .set({
        upsell2Offered: true,
        updatedAt: new Date(),
      })
      .where(eq(conversations.stripeSessionId, sessionId));
  } catch (error) {
    logger.error("Database upsell2 offered update error:", error);
  }
}

export async function markUpsell2Purchased(
  sessionId: string,
  upsell2PaymentId: string,
  upsell2Amount: number,
  upsell2Type: string,
  // /fb Upsell 2 stone test (v1_fb_u2_stone_2026): the bracelet charged ("manifestation" |
  // "crackle" | "rose"), written to conversations.upsell2_bracelet. Omitted ⇒ the column is
  // left as it is (NULL means manifestation), exactly as every caller wrote before.
  upsell2Bracelet?: string
): Promise<void> {
  try {
    await db
      .update(conversations)
      .set({
        upsell2Purchased: true,
        upsell2PaymentId,
        upsell2Amount,
        upsell2Type,
        ...(upsell2Bracelet ? { upsell2Bracelet } : {}),
        stripeAccount: activeStripeAccountTag(),
        updatedAt: new Date(),
      })
      .where(eq(conversations.stripeSessionId, sessionId));
  } catch (error) {
    logger.error("Database upsell2 purchase update error:", error);
  }
}

export async function saveShipping2Address(
  sessionId: string,
  address: {
    name: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postal: string;
    country: string;
  }
): Promise<boolean> {
  try {
    const result = await db
      .update(conversations)
      .set({
        shipping2Name: address.name,
        shipping2Line1: address.line1,
        shipping2Line2: address.line2 || null,
        shipping2City: address.city,
        shipping2State: address.state,
        shipping2Postal: address.postal,
        shipping2Country: address.country,
        updatedAt: new Date(),
      })
      .where(eq(conversations.stripeSessionId, sessionId))
      .returning({ id: conversations.id });

    if (result.length === 0) {
      logger.error("saveShipping2Address: 0 rows updated — no conversation found for session", { sessionId });
      return false;
    }
    logger.info("saveShipping2Address: shipping2 saved successfully", { sessionId, rowsUpdated: result.length });
    return true;
  } catch (error) {
    logger.error("Database shipping2 save error:", error);
    return false;
  }
}
