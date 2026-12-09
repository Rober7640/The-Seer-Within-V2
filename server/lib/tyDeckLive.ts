// The live wiring for the thank-you page deck (v1_ty_deck_2026): the DB, Stripe, the
// experiment framework, PostHog and AWeber behind the pure logic in ./tyDeck.ts.
// Kept in its own module so server/routes.ts only registers two thin routes.

import { eq } from 'drizzle-orm';
import { conversations } from '@shared/schema';
import { db, getConversationByStripeSession } from './db';
import { getStripe, getStripeForRow } from './stripeAccount';
import { hashEmail, logBeBookingConversion, logExposure } from './experiments';
import { addSubscriberToList } from './aweber';
import { localizedAweberList } from './aweberLocale';
import { posthog } from './posthog';
import logger from './logger';
import {
  TY_DECK_CONVERSION_EVENT,
  TY_DECK_PRODUCT,
  V1_TY_DECK_EXPERIMENT_KEY,
  resolveTyDeck,
  tyDeckListSubscriber,
  tyDeckSessionFacts,
  TY_DECK_LIST_ENV,
  type TyDeckChargeDeps,
  type TyDeckDeps,
  type TyDeckPurchase,
  type TyDeckRow,
} from './tyDeck';

function stripeFor(row: TyDeckRow) {
  // Stripe ids only resolve against the account that created them.
  return getStripeForRow(row.stripeAccount) ?? getStripe();
}

export const tyDeckLiveDeps: TyDeckDeps = {
  findOrder: (orderId) => getConversationByStripeSession(orderId),
  sessionFacts: async (row) => {
    const client = stripeFor(row);
    if (!client || !row.stripeSessionId) return null;
    const session = await client.checkout.sessions.retrieve(row.stripeSessionId);
    return tyDeckSessionFacts(session);
  },
  resolveArm: (email) => resolveTyDeck(email),
  logExposure: (subjectId, variant, context) =>
    logExposure(V1_TY_DECK_EXPERIMENT_KEY, subjectId, variant, 'thankyou_page_load', context),
};

/** Stamp the deck on her order row. The deck's own address only for a front-end-only buyer. */
async function markTyDeckPurchased(orderId: string, p: TyDeckPurchase): Promise<void> {
  try {
    await db
      .update(conversations)
      .set({
        tyDeckPurchased: true,
        tyDeckPaymentId: p.paymentIntentId,
        tyDeckAmount: p.amountCents,
        tyDeckShipsWith: p.ship,
        tyDeckPurchasedAt: new Date(),
        ...(p.address && {
          tyDeckShipName: p.address.name,
          tyDeckShipLine1: p.address.line1,
          tyDeckShipLine2: p.address.line2 || null,
          tyDeckShipCity: p.address.city,
          tyDeckShipState: p.address.state,
          tyDeckShipPostal: p.address.postal,
          tyDeckShipCountry: p.address.country,
        }),
        updatedAt: new Date(),
      })
      .where(eq(conversations.stripeSessionId, orderId));
  } catch (error) {
    // The Stripe idempotency key still stops a second charge if she taps again.
    logger.error('ty-deck: purchase stamp FAILED (charged, not stamped)', {
      orderId,
      paymentIntentId: p.paymentIntentId,
      error: (error as Error).message,
    });
  }
}

/**
 * The `ty-deck` AWeber tag on her subscriber, on the list the shipper already packs her
 * order from: Upsell 1's (the stone's box), Upsell 2's (the bracelet's box), or — for a
 * front-end-only buyer, who has no shipping order yet — the paid list, with the deck's
 * address in the shipping fields. No stripe_order_id is sent: on the upsell lists that
 * field is the upsell's order and must not be overwritten.
 */
function tagTyDeckSubscriber(p: TyDeckPurchase): void {
  const email = p.row.email;
  if (!email) return;
  const listId =
    p.ship === 'u1'
      ? localizedAweberList('6937139', 'AWEBER_UPSELL1_LIST_ID', 'en')
      : p.ship === 'u2'
        ? localizedAweberList('6939683', 'AWEBER_UPSELL2_LIST_ID', 'en')
        : localizedAweberList(process.env.AWEBER_PAID_LIST_ID || '6936955', 'AWEBER_PAID_LIST_ID', 'en');
  const customFields: Record<string, string> = {};
  if (p.ship === 'fe' && p.address) {
    customFields.shipping_name = p.address.name;
    customFields.shipping_line1 = p.address.line1;
    if (p.address.line2) customFields.shipping_line2 = p.address.line2;
    customFields.shipping_city = p.address.city;
    customFields.shipping_state = p.address.state;
    customFields.shipping_postal = p.address.postal;
    customFields.shipping_country = p.address.country;
  }
  addSubscriberToList({
    email,
    name: p.row.firstName ?? undefined,
    tags: ['ty-deck'],
    listId,
    customFields,
    locale: 'en',
  })
    .then((r) => {
      if (!r.success) logger.warn('ty-deck: AWeber tag not written', { list: listId, error: r.error });
    })
    .catch((err) => logger.error('ty-deck: AWeber error', { error: String(err) }));
}

/** The dedicated TSW TY Deck list (its welcome email = "your deck is on its way"). */
function addToTyDeckList(p: TyDeckPurchase): void {
  const sub = tyDeckListSubscriber(p, process.env[TY_DECK_LIST_ENV]);
  if (!sub) {
    if (!process.env[TY_DECK_LIST_ENV]) logger.info('ty-deck: AWEBER_TY_DECK_LIST_ID not set, TY Deck list skipped');
    return;
  }
  addSubscriberToList({ ...sub, locale: 'en' })
    .then((r) => {
      if (!r.success) logger.warn('ty-deck: TY Deck list add failed', { list: sub.listId, error: r.error });
    })
    .catch((err) => logger.error('ty-deck: TY Deck list error', { error: String(err) }));
}

function afterTyDeckPurchase(p: TyDeckPurchase): void {
  const email = p.row.email;
  // PostHog revenue, like the 1-click upsells.
  try {
    posthog.capture({
      distinctId: email || 'anonymous',
      event: 'purchase_completed',
      properties: {
        funnel: 'fb',
        step: 'ty_deck',
        product: TY_DECK_PRODUCT,
        payment_method: 'stripe_1click',
        locale: 'en',
        payment_gateway: 'stripe',
        amount_cents: p.amountCents,
        payment_intent_id: p.paymentIntentId,
        ships_with: p.ship,
        email,
      },
    });
  } catch (err) {
    logger.warn('ty-deck: PostHog capture failed', { error: String(err) });
  }
  // The experiment's own sale (tallyEvent: deck buyers + dollars per arm).
  if (email) {
    void logBeBookingConversion(hashEmail(email), p.amountCents, V1_TY_DECK_EXPERIMENT_KEY, TY_DECK_CONVERSION_EVENT);
  }
  tagTyDeckSubscriber(p);
  addToTyDeckList(p);
  logger.info('ty-deck purchased', { orderId: p.row.stripeSessionId, pi: p.paymentIntentId, ship: p.ship });
}

export const tyDeckChargeLiveDeps: TyDeckChargeDeps = {
  findOrder: (orderId) => getConversationByStripeSession(orderId),
  resolveArm: (email) => resolveTyDeck(email),
  retrieveSession: async (row) => {
    const client = stripeFor(row);
    if (!client || !row.stripeSessionId) throw new Error('Stripe not configured');
    return client.checkout.sessions.retrieve(row.stripeSessionId, {
      expand: ['payment_intent', 'payment_intent.payment_method'],
    });
  },
  createPaymentIntent: async (row, params, idempotencyKey) => {
    // The off-session charge runs on the same account as the order's session (its
    // customer and saved card only exist there).
    const client = stripeFor(row);
    if (!client) throw new Error('Stripe not configured');
    return client.paymentIntents.create(params, { idempotencyKey });
  },
  markBought: markTyDeckPurchased,
  afterPurchase: afterTyDeckPurchase,
  log: (msg, meta) => logger.info(msg, meta ?? {}),
};
