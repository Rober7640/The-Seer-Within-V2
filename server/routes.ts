// Force server restart
import type { Express, NextFunction, Request, Response } from "express";
import { createServer, type Server } from "http";
import path from "path";
import express from "express";
import { z } from "zod";
import { randomUUID } from "crypto";
import logger from "./lib/logger";

function getBaseUrl(req: Request): string {
  const origin = req.headers.origin;
  if (origin) return origin;
  const proto = req.headers["x-forwarded-proto"] || req.protocol || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (host) return `${proto}://${host}`;
  return process.env.BASE_URL || "http://localhost:5000";
}
import { checkUniversalSafety, checkAndLogSafety } from "./lib/universalSafety";
import { isRefundRequest, refundReply } from "./lib/refundDeflection";
import { getCountryFromIP } from "./lib/crisisHotlines";
import { storage } from "./storage";
import crudRouter from "./api/crud";
import authRouter from "./routes/auth";
import chatServiceRouter from "./routes/chatService";
import creditsRouter from "./routes/credits";
import adminRouter, { abTestingPublicRouter } from "./routes/admin/index";
import personasRouter from "./routes/personas";
import webhooksRouter, { reportTrackdeskConversion } from "./routes/webhooks";
import unsubscribeRouter from "./routes/unsubscribe";
import { emailLinkRedirectRouter } from "./routes/emailLinkRedirect";
import userStatsRouter from "./routes/userStats";
import migrateRouter from "./routes/migrate";
import astrologyRouter from "./routes/astrology";
import quizRouter from "./routes/quiz";
// DEV-ONLY Payments.AI dummy funnel. Self-gating: the router 404s everything
// unless NODE_ENV!=production AND PAI_DEV_FUNNEL=1 AND the base is staging.
// Never reached by the live Stripe funnel below.
import paiFunnelRouter from "./routes/paiFunnel";
// LIVE Stripe-vs-Payments.AI split (shared/paymentGateway.ts). Reached only by a buyer
// /api/checkout put on Payments.AI, or by an order whose id is a Payments.AI `txn_…`
// (isPaiOrderId). A Stripe order never enters it.
import { createPaiLiveRouter } from "./routes/paiLive";
import { createPaiProdTestRouter } from "./routes/paiProdTest";
import { registerAppleDomainFile } from "./routes/appleDomainFile";
import {
  resolveGateway,
  testBuyerCents,
  signOrder,
  chargeUpsell1Pai,
  chargeUpsell2Pai,
  recordPaymentAttempt,
  funnelForPaiPayment,
  paiPaidOrderForSmsPage,
  attachShippingToPaiPayment,
  PAI_TAG,
  type PaiLiveDeps,
  type PaiOrder,
} from "./lib/paiLive";
import { GATEWAY_EXPERIMENT_KEY, isPaiOrderId } from "@shared/paymentGateway";
import evelynLanderRouter from "./routes/evelynLander";
import productsRouter from "./routes/products";
import backendOffersRouter from "./routes/backendOffers";
import beFulfilmentRouter from "./routes/beFulfilment";
import personaLanderRouter from "./routes/personaLander";
import {
  runHealthCheck,
  runReadinessCheck,
  getMetrics,
  recordApiRequest,
  recordApiError,
} from "./lib/healthCheck";
import { isTier1State, migrateAndEmailFunnelUser } from "./lib/funnelMigrationEmail";
import {
  generateReading1,
  generateReading2,
  generateFutureValidation,
  generateCrisisReveal,
  generateCrisisCost,
  generateCrisisUrgency,
  generateShadowSummary,
  generateValueExplain,
  generateCrisis,
  handleObjection,
  generateManifestReveal,
  generateManifestPersonalize,
  generateManifestRevealMagnet,
  generateManifestPersonalizeMagnet,
  generateManifestRevealCrackle,
  generateManifestPersonalizeCrackle,
  generateManifestRevealRose,
  generateManifestPersonalizeRose,
  generatePalmOpener,
  generatePalmReflect,
  generateTarotReflect,
  generateReadReflect,
  generateFbB1,
  generateFbB2,
  generateFbB3,
  generateFbBDiagnosis,
} from "./lib/claude";
import {
  saveConversation,
  getConversationByEmail,
  getConversationById,
  markPurchased,
  updateStripeData,
  getConversationByStripeSession,
  markUpsellOffered,
  savePhoneForSession,
  markUpsellPurchased,
  saveShippingAddress,
  markUpsell2Offered,
  markUpsell2Purchased,
  saveShipping2Address,
} from "./lib/db";
import { assignVariantIfMissing, getVariantForEmail } from "./lib/priceVariant";
import {
  resolveV1Bump,
  resolvePalmGate,
  resolveV1DownsellBumpPrice,
  resolveTarotVersion,
  resolveTarotMethod,
  resolveFbChatFlow,
  fbChatFlowKeyForLocale,
  resolveFbOpener,
  fbOpenerEligible,
  V1_FB_OPENER_EXPERIMENT_KEY,
  resolveHomeChatFlow,
  V1_HOME_CHAT_FLOW_EXPERIMENT_KEY,
  V1_HOME_FUNNEL_SCOPE,
  resolveFbU1Copy,
  fbChatFlowShowedCandle,
  V1_FB_U1_COPY_EXPERIMENT_KEY,
  resolveFbU2Copy,
  V1_FB_U2_COPY_EXPERIMENT_KEY,
  resolveFbU2Stone,
  V1_FB_U2_STONE_EXPERIMENT_KEY,
  logExposure,
  exposureSign,
  hashEmail,
  PALM_GATE_EXPERIMENT_KEY,
  V1_BUMP_EXPERIMENT_KEY,
  v1BumpKeyFor,
  V1_DOWNSELL_BUMP_PRICE_KEY,
  V1_TAROT_VERSION_EXPERIMENT_KEY,
  V1_TAROT_SHADOW_EXPERIMENT_KEY,
  type TarotVersion,
} from "./lib/experiments";
import { TAROT_C_PATH, shouldRedirectTarotC, tarotBTarget } from "./lib/tarotRedirect";
import { ensureVisitorId, readVisitorId } from "./lib/visitorCookie";
import { fbU1CopyForOrder, FB_U1_COPY_TODAY, type FbU1CopyDeps } from "./lib/fbU1Copy";
import { fbU2CopyForOrder, FB_U2_COPY_TODAY, type FbU2CopyDeps } from "./lib/fbU2Copy";
import {
  chargeBraceletFor,
  fbU2StoneForOrder,
  FB_U2_STONE_MANIFESTATION,
  type FbU2StoneDeps,
} from "./lib/fbU2Stone";
import { parseU2Bracelet, u2BraceletInfo, type U2Bracelet } from "@shared/u2Bracelets";
import { cleanEarlier } from "./lib/fbChatFlowPrompts";
import {
  V1_BUMP_CENTS,
  resolveBumpCents,
  type BumpTier,
  V1_BUMP_PRODUCT_KEY,
  bumpLineDescription,
  bumpProductName,
  bumpCopy,
  paymentIntentDescription,
  isBumpBucket,
  normaliseSrc,
  srcMetadata,
  type CheckoutSrc,
  pairedBumpBucket,
  type BumpBucket,
} from "@shared/orderBump";
import {
  checkoutLineDescription,
  resolveCheckoutVariant,
  retargetLanderPath,
  retargetOfferMetadata,
} from "@shared/retargetCheckout";
import { fireGoogleAdsConversion } from "./lib/googleAds";
import { funnelDefForParam, FUNNELS, type FunnelParam } from "@shared/funnelConfig";
// /fb-read validates against the SAME registry the lander renders from, so the
// route can never reject a device that is live on the page (the "v1-palm 400
// bug" that both other bridges guard against by hand).
import { isReadDevice, isReadHook, isReadOption, deviceProductSuffix } from "@shared/readDevices";
// Belief lanes (/fb?lane=<id>). Every untrusted lane id is resolved through getLane(),
// a closed check against the same registry the lander renders from.
import { getLane, laneAweberTag } from "@shared/beliefLanes";
import { isReadWritten } from "@shared/readCopy";
import { moneyLanderListId } from "@shared/moneyLander";
import { soulmateLanderListId } from "@shared/soulmateLander";
import { bumpProductKeyFor } from "@shared/landerBumpRouting";
import Stripe from "stripe";
import { getStripe, getStripeForRow } from "./lib/stripeAccount";
import { createSmsOptInRouter } from "./routes/smsOptIn";
import { registerSmsShortLinks } from "./routes/smsShortLink";
import { processSmsQueue } from "./lib/smsSender";
import { upsertSmsOptIn, getSmsConsentForSession } from "./lib/db";
import type { ChatRequest, CheckoutRequest } from "../shared/types";
import {
  addSubscriberToList,
  addPaidSubscriber,
  addUpsellSubscriber,
  addUpsell2Subscriber,
  addSoulmateLeadSubscriber,
  addSoulmateUpsell1Subscriber,
  addSoulmateUpsell2Subscriber,
  tagSoulmateDeclinedUpsell,
} from "./lib/aweber";
import { stripeUpsellAlreadyBought, upsellChargeQueue } from "./lib/upsellRepeatGuard";
import { collectsPhoneAtCheckout } from "./lib/checkoutPhone";
import { smsConsentSessionParams, smsConsentSessionMetadata, showsPostPurchaseSmsOptIn } from "./lib/smsConsent";
import { geoLookupUrl, geoCountryName } from "./lib/geoNames";
import { localeMetadata, requestLocale, requestCurrency, requestStripeLocale, shippingCountries, localeProductSuffix } from "./lib/locale";
import { localizedAweberList } from "./lib/aweberLocale";
import { customerProductName, customerLineDescription } from "./lib/checkoutProductCopy";
import { localeDef, resolveLocale, type LocaleCode } from "@shared/locales";
import { localePriceTable } from "@shared/localePrices";
import { addLeadToKit } from "./lib/kit";
import { resolveLunaTyHandoff } from "./lib/lunaThankyouGift";
import { evelynTyPersonaFor, isEvelynTyConversation, resolveEvelynTyHandoff } from "./lib/evelynThankyouGift";
import { TY_DECK_TODAY, chargeTyDeck, tyDeckForOrder } from "./lib/tyDeck";
import { tyDeckChargeLiveDeps, tyDeckLiveDeps } from "./lib/tyDeckLive";
import {
  couldBeRetargetOrder,
  lookupRetargetOrder,
  rememberRetargetSession,
} from "./lib/retargetOrder";
import { addContactToResendAudience } from "./lib/resendAudience";
import { createSoulmateLanderV2Account } from "./lib/soulmateLanderSignup";
import { extractClientIp, extractUserAgent } from "./lib/fraudDetection";
import { sendFacebookEvent, fireLeadEvent } from "./lib/facebook";
import {
  getSoulmateOrderByEmail,
  upsertSoulmateOrderShipping,
  recordSoulmatePurchase,
  type ShippingPayload,
  type BillingPayload,
} from "./lib/soulmateOrders";
import { posthog } from "./lib/posthog";

// Zod schemas for request validation
// `funnel` is an optional marker the ad-traffic flows (/fb, /fb2, /gdn) send so
// we can branch product names, AWeber tags, and success/cancel URLs without
// touching the V1 (email-traffic) code path.
// Derive the accepted funnel params from FUNNELS so this validation can never
// drift out of sync with funnelConfig again (the v1-palm 400 bug: a new funnel
// was added to FUNNELS but this enum was a hardcoded list that missed it).
const funnelSchema = z
  .enum(FUNNELS.map((f) => f.param) as [FunnelParam, ...FunnelParam[]])
  .optional();

// How long an emailed /chat?resume=<id> recovery link stays valid.
const RESUME_LINK_EXPIRY_DAYS = 30;

// Did this V1 conversation ACTUALLY get paid for?
//
// `conversations.purchased` cannot answer that. /api/checkout flips it the moment
// the buy button is clicked — before Stripe has taken a cent — and nothing ever
// flips it back (see the markPurchased call in the checkout handler, comment and
// all: "optimistic - will be confirmed by webhook"). Over a recent 30-day window
// 1,813 rows claimed purchased=true while only 229 payments were webhook-confirmed.
// So trusting that flag alone locks ~1,100 people who reached for their card and
// stopped OUT of their own reading — precisely the group an emailed recovery link
// exists to bring back.
//
// Instead: consult only signals that cannot exist unless money moved, then ask
// Stripe directly. Affordable here because this runs once per emailed-link click,
// not as a bulk job.
async function conversationWasPaid(conversation: {
  mainPaidAt?: Date | null;
  upsellPurchased?: boolean | null;
  upsell2Purchased?: boolean | null;
  upsellOffered?: boolean | null;
  stripeSessionId?: string | null;
  stripeAccount?: string | null;
}): Promise<boolean> {
  // 1. Stamped by the checkout.session.completed webhook — server-side and
  //    browser-independent, so it catches buyers who paid then closed the tab.
  //    The strongest signal available.
  if (conversation.mainPaidAt) return true;

  // 2. Bought an upsell, which is only reachable after paying for the front-end
  //    offer. Implies the main purchase even when its own signal is missing.
  if (conversation.upsellPurchased || conversation.upsell2Purchased) return true;

  // 3. Reached /welcome1. Normally only happens via Stripe's post-payment
  //    redirect, but markUpsellOffered fires there WITHOUT re-verifying against
  //    Stripe — so this stays a heuristic, and step 4 is what makes the verdict
  //    trustworthy rather than merely probable.
  if (conversation.upsellOffered) return true;

  // 4. Nothing trustworthy on the row — ask Stripe about the saved session.
  //    Via getStripeForRow, because Stripe object ids only resolve against the
  //    account that created them (A primary / B backup).
  if (conversation.stripeSessionId) {
    const client = getStripeForRow(conversation.stripeAccount);
    if (client) {
      try {
        const session = await client.checkout.sessions.retrieve(
          conversation.stripeSessionId,
        );
        if (session.payment_status === "paid") return true;
      } catch (err) {
        // Stripe unreachable, or the session no longer resolves. Fall through to
        // "not paid" so she still gets her reading back. The only person that can
        // misjudge is someone who paid, whose webhook never landed, who never
        // loaded /welcome1, at the moment Stripe is erroring — and the AWeber
        // paid-list exclusion keeps her out of the send independently.
        logger.warn(
          "Resume paid-check: Stripe lookup failed, treating as unpaid:",
          err,
        );
      }
    }
  }

  return false;
}

const upsellChargeSchema = z.object({
  checkoutSessionId: z.string().min(1),
  email: z.string().email().optional(),
  firstName: z.string().optional(),
  funnel: funnelSchema,
  trackdeskClickId: z.string().nullable().optional(),
});

const upsellFallbackSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1),
  bucket: z.string().min(1),
  originalSessionId: z.string().min(1),
  funnel: funnelSchema,
});

const shippingSaveSchema = z.object({
  paymentIntentId: z.string().min(1),
  firstName: z.string().min(1),
  email: z.string().email(),
  address: z.object({
    name: z.string().min(1),
    line1: z.string().min(1),
    line2: z.string().optional(),
    city: z.string().min(1),
    state: z.string().min(1),
    postal: z.string().min(1),
    country: z.string().min(1),
  }),
});

const upsell2ChargeSchema = z.object({
  checkoutSessionId: z.string().min(1),
  email: z.string().email().optional(),
  firstName: z.string().optional(),
  type: z.enum(["full", "downsell"]),
  funnel: funnelSchema,
  trackdeskClickId: z.string().nullable().optional(),
  // /fb Upsell 2 stone test (v1_fb_u2_stone_2026): the bracelet the page SHOWED ("crackle" |
  // "rose"). Absent ⇒ manifestation (arm A and every other funnel send none). Loose on
  // purpose: an odd value must never 400 a charge; chargeBraceletFor() decides.
  bracelet: z.string().max(40).optional(),
});

const upsell2FallbackSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1),
  bucket: z.string().min(1),
  originalSessionId: z.string().min(1),
  type: z.enum(["full", "downsell"]),
  funnel: funnelSchema,
  // See upsell2ChargeSchema.bracelet.
  bracelet: z.string().max(40).optional(),
});

const upsell2ReadingSchema = z.object({
  type: z.enum(["manifest_reveal", "manifest_personalize"]),
  userData: z.object({
    firstName: z.string(),
    bucket: z.string(),
    concern: z.string().optional(),
    personName: z.string().optional(),
  }),
  concern: z.string().optional(),
  // The /fb Upsell 2 copy test's arm B sends "magnet" (v1_fb_u2_copy_2026). Anything else,
  // or nothing, is today's prompts. Loose on purpose: an odd value must never 400 the chat.
  copy: z.string().max(40).optional(),
});

// Ad-traffic funnel helpers — see /fb, /fb2, /gdn routes on the client. Funnel
// definitions (prefix, product suffix, AWeber suffix, PostHog name) live in
// shared/funnelConfig.ts. Customer-visible product names get a per-funnel
// suffix, AWeber tags get a per-funnel suffix, and inter-page Stripe redirects
// stay inside the funnel's URL prefix so each ad platform preserves URL-based
// event segmentation.
type FunnelId = FunnelParam | undefined;

// Coerce an untrusted value (req.body.funnel, Stripe metadata.funnel) into a
// known funnel param, or undefined for V1 / anything unrecognized.
function parseFunnel(value: unknown): FunnelId {
  return funnelDefForParam(value)?.param;
}

// True for any ad-traffic funnel (/fb, /fb2, /gdn). Used wherever server-side
// behavior differs from base V1 (email) regardless of ad platform — naming is
// historical (predates /gdn); semantics are "any marketing funnel".
function isFbFunnel(funnel: FunnelId): boolean {
  return funnelDefForParam(funnel) !== null;
}

// Per-funnel product-name suffix (" - FB" / " - FB2" / " - GDN").
//
// /fb-read is the ONE funnel that serves several instruments from a single param, so
// it alone takes an optional device and bills " - TEA" / " - COFFEE" accordingly
// (Joel, 2026-09-02: "Read is too big. If it's tea, let's call it tea"). Every other
// funnel ignores the argument entirely and returns exactly what it returned before,
// so PALM / TAROT / FB / FB2 / GDN cannot move.
//
// 🔴 TEA IS THE FALLBACK IN EVERY FAILURE PATH. Absent device, unrecognized device,
// or a metadata read that comes back empty all fall through to the funnel's own
// productSuffix, which is " - TEA". A lost device therefore degrades to the behaviour
// that shipped this morning rather than to a blank or another instrument's label.
//
// 🔴 CLOSED CHECK, never a pass-through. `readDevice` reaches here from an untrusted
// request body and is only ever accepted via isReadDevice() against the same registry
// the lander renders from. The worst a forged value can do is put another real
// instrument's word on its own receipt: it cannot change a price, a product, a list,
// or anyone else's order.
function fbSuffix(funnel: FunnelId, readDevice?: unknown): string {
  // The funnel tag (" - FB"/" - TAROT"/" - PALM"/device), then the ORDER's language
  // tag (" - FR") so a French line item reads "Energy Clearing Ritual - FB - FR" in
  // the dashboard. English resolves to "" — byte-identical to the name shipped today.
  // Every customer-facing product name ends with this call, so wiring it here covers
  // the main line, the bump, and both upsells' fallback/1-click names in one place.
  const def = funnelDefForParam(funnel);
  const funnelPart = !def
    ? ""
    : def.param === "v1-read" && isReadDevice(readDevice)
      ? deviceProductSuffix(readDevice)
      : def.productSuffix;
  return funnelPart + localeProductSuffix();
}

// The /fb-read instrument recorded on the ORIGINAL main-purchase session, for the
// upsell charges. Their own request bodies cannot carry it: /fb-read/welcome1 and
// /welcome2 are reached by Stripe redirect with only `session_id`, and the client's
// parseReadParams reads `?device=` from the URL alone — so by upsell time the device
// exists nowhere but here. All four charge paths already retrieve this session, and
// /api/upsell/charge already reads metadata.noemail and metadata.src off it the same
// way; this is that established pattern, not a new mechanism.
//
// Returns undefined for every non-read funnel and for any unrecognized value, which
// makes fbSuffix() fall back to the funnel's own " - TEA". A tea buyer is therefore
// bit-for-bit unaffected whether or not the stamp is present — which also means orders
// placed BEFORE this shipped keep billing their upsells exactly as they do today.
function readDeviceFromSession(session: {
  metadata?: Stripe.Metadata | null;
}): string | undefined {
  const v = session?.metadata?.readDevice;
  return isReadDevice(v) ? v : undefined;
}

// Per-funnel AWeber tag suffix ("-fb" / "-fb2" / "-gdn").
function fbTagSuffix(funnel: FunnelId): string {
  return funnelDefForParam(funnel)?.aweberSuffix ?? "";
}

// PostHog `funnel` property value for a backend funnel param. Defaults to "v1"
// for base email traffic.
function fbPosthogName(funnel: FunnelId): string {
  return funnelDefForParam(funnel)?.posthog ?? "v1";
}

function funnelPath(v1Path: string, funnel: FunnelId): string {
  const def = funnelDefForParam(funnel);
  if (!def) return v1Path;
  if (v1Path === "/") return def.prefix;
  return `${def.prefix}${v1Path}`;
}

// Tag the "seer-within" / "seer-within-upsell" / "seer-within-upsell2" base
// AWeber tags with the funnel's suffix when the user is in an ad funnel. Other
// tags (bucket name, "shipping-confirmed", bracelet variant, etc.) are passed
// through unchanged so existing segmentation still works.
function fbifyAweberTags(tags: string[], funnel: FunnelId): string[] {
  const suffix = fbTagSuffix(funnel);
  if (!suffix) return tags;
  return tags.map((t) =>
    t === "seer-within" || t.startsWith("seer-within-")
      ? `${t}${suffix}`
      : t,
  );
}

// /fb Upsell 2 stone test (v1_fb_u2_stone_2026): the bracelet an Upsell 2 charge is FOR. The
// page sends the bracelet it showed; anything but a stone is manifestation with NO lookup, so
// arm A and every other funnel run exactly as before. A stone is accepted only for an order
// the test could have shown one to (chargeBraceletFor); otherwise manifestation + a warning.
// The price never depends on it.
async function upsell2ChargeBracelet(requested: unknown, orderId: string): Promise<U2Bracelet> {
  if (requested !== "crackle" && requested !== "rose") return "manifestation";
  try {
    const { bracelet, warning } = chargeBraceletFor(requested, await getConversationByStripeSession(orderId));
    if (warning) logger.warn(`Upsell2 bracelet: ${warning} — charging manifestation`, { orderId });
    return bracelet;
  } catch (err) {
    logger.warn("Upsell2 bracelet: order lookup failed — charging manifestation", { orderId, err: String(err) });
    return "manifestation";
  }
}

// The extra AWeber tag (list 6939683) for a stone buyer. Empty for manifestation, so today's
// tags are sent unchanged. Never fbified: it is a new tag, matched exactly by its own campaigns.
function upsell2BraceletTags(bracelet: unknown): string[] {
  const tag = u2BraceletInfo(bracelet).aweberTag;
  return tag ? [tag] : [];
}

// The routes.ts-private funnel helpers the Payments.AI half of the split needs, so it
// tags, names and redirects exactly as the Stripe path does without moving them.
const paiLiveDeps: PaiLiveDeps = {
  fbifyAweberTags,
  funnelPath,
  fbPosthogName,
  fbTagSuffix,
  isFbFunnel,
};

// Kit funnel tag for a lead: each ad funnel's PostHog value doubles as its Kit
// tag name ("fb"/"fb2"/"gdn"/"palm"); base V1 (undefined) maps to "v1". These
// tags must exist in the Kit dashboard for tagging to take effect.
function kitFunnelTag(funnel: FunnelId): string {
  return funnelDefForParam(funnel)?.posthog ?? "v1";
}

// Lander label for list/audience segmentation: "homepage" for base V1 email
// traffic, else the funnel's URL prefix without the slash ("fb"/"fb2"/"gdn"/
// "fb-palm"). Soulmate is labelled at its own endpoint.
function landerLabel(funnel: FunnelId): string {
  const def = funnelDefForParam(funnel);
  return def ? def.prefix.slice(1) : "homepage";
}

// Per-lander AWeber FREE/lead list. Each ad funnel can have its own list via
// AWEBER_LIST_ID_<FB|FB2|GDN|PALM>; homepage (base V1) and any unset funnel
// fall back to the shared AWEBER_LIST_ID — so lead capture is byte-identical
// until the per-lander env vars are configured.
//
// The eleven /fb-tarot money-block landers get their OWN free list ahead of that
// chain (AWEBER_LIST_ID_TAROT_MONEY, list 6971693 "theseerwithin_free_tarot_money"),
// so money leads are separable without depending on a bare `money` tag — that tag is
// NOT funnel-suffixed by fbifyAweberTags() and is therefore shared with every other
// funnel's money-bucket traffic.
//
// 🔴 UNSET ENV ⇒ EXACT OLD PATH. With AWEBER_LIST_ID_TAROT_MONEY absent this falls
// straight through to the tarot/shared chain, so shipping the code changes nothing
// until the variable is set in Railway — the deploy and the cutover stay separate,
// independently reversible steps.
//
// ⚠️ The new list must define the `resume_url` custom field. AWeber rejects an
// undefined custom field for the WHOLE request, so without it addSubscriberToList()
// retries without custom fields (aweber.ts) and every money lead silently loses its
// recovery link. Confirmed created on 6971693 by Lewis, 2026-08-20.
function aweberLeadListId(
  funnel: FunnelId,
  bucket?: unknown,
  tarotHook?: unknown,
  locale: LocaleCode = requestLocale(),
): string | undefined {
  // The English per-funnel free list this lead would land on. A non-English order
  // then routes to that language's single mirror free list below.
  const englishList = ((): string | undefined => {
    const moneyList = moneyLanderListId(funnel, bucket);
    if (moneyList) return moneyList;
    // The nineteen soulmate landers, keyed on the HOOK rather than the bucket — they
    // are all `love`, so bucket cannot tell them from the other tarot landers. Same
    // dark-ship guarantee: undefined until AWEBER_LIST_ID_TAROT_SOULMATE is set.
    const soulmateList = soulmateLanderListId(funnel, tarotHook);
    if (soulmateList) return soulmateList;
    const def = funnelDefForParam(funnel);
    if (def) {
      const perLander = process.env[`AWEBER_LIST_ID_${def.posthog.toUpperCase()}`];
      if (perLander) return perLander;
    }
    return process.env.AWEBER_LIST_ID;
  })();
  // A French lead goes to the French free list (AWEBER_LIST_ID_FRNCH), mirroring the
  // paid path; English (or an unset French var) is byte-identical to the line above.
  return localizedAweberList(englishList ?? "", "AWEBER_LIST_ID", locale) || englishList;
}

// Absolute per-person link back to her own unfinished reading, stored on the
// AWeber subscriber as the `resume_url` custom field for the recovery sequence
// to use as a merge field. Full URL rather than the bare id so the email
// button's href is one merge field and domain/path/params stay ours.
//
// THE PATH MUST CARRY THE FUNNEL'S OWN PREFIX. client/src/lib/funnel.ts →
// currentFunnel() derives the funnel from window.location.pathname and nothing
// else; `conversations` has no funnel column and the resume endpoint returns
// none. So a palm/tarot lead resuming on the bare /chat is treated as base V1
// from that point on — her Stripe product loses its " - PALM"/" - TAROT"
// suffix, her paid AWeber tag loses -palm/-tarot, and PostHog records her as
// v1. Her PRICE is unaffected (locked to her email, returned by the resume
// endpoint), but the revenue is credited to the wrong funnel, understating
// those funnels' ROAS. Derived from the shared registry so any future funnel
// gets this behaviour for free. Not retrofittable: a link is only written at
// opt-in and she won't opt in twice.
//
// BASE_URL, never getBaseUrl(req) — the latter takes the host from the
// visitor's own request headers, which would permanently bake a
// *.up.railway.app hostname into her email.
export function buildResumeUrl(
  funnel: FunnelId,
  conversationId: string | null,
  // The lead's locale — same source aweberLeadListId uses, so the recovery link
  // and the free list agree on language. Default to the request locale.
  locale: LocaleCode = requestLocale(),
  // The /fb-tarot lander she opted in on. A translated tarot page is only served
  // when ITS hook is translated (client/src/l10n/coverage.ts), and a link without
  // one is checked against DEFAULT_HOOK — so a Spanish/French lead would resume in
  // English. Non-English only: English links stay byte-identical.
  tarot?: { hook?: string; deck?: string },
): string | undefined {
  if (!conversationId) return undefined;

  const base = process.env.BASE_URL;
  // A missing BASE_URL would fall through to a localhost link on a real
  // subscriber — the local .env carries live AWeber credentials, so that write
  // reaches the production list. Skip the field instead; the lead still lands.
  if (!base || /localhost|127\.0\.0\.1/.test(base)) {
    logger.warn("resume_url skipped: BASE_URL unset or local");
    return undefined;
  }

  const prefix = funnelDefForParam(funnel)?.prefix ?? ""; // "" for base traffic
  // Carry the lead's language so she resumes in it. Without this, a French/Spanish
  // lead opening the recovery email in a fresh session (no seer_locale cookie)
  // resumes in English → her checkout loses metadata.locale and n8n sends the
  // English PDF / English paid list. English stays byte-identical (no lang param).
  const langParam = locale === "en" ? "" : `&lang=${localeDef(locale).param}`;
  const tarotParam = localizedTarotParams(funnel, locale, tarot);
  return `${base.replace(/\/+$/, "")}${prefix}/chat?resume=${conversationId}${langParam}${tarotParam}&src=recovery`;
}

// `&hook=&deck=` for a non-English /fb-tarot visitor, "" for everyone else. Any
// link that re-enters the tarot chat needs it: without a hook the page is checked
// against DEFAULT_HOOK, is not translated, and the visit settles on English.
function localizedTarotParams(
  funnel: FunnelId,
  locale: LocaleCode,
  tarot?: { hook?: string; deck?: string },
): string {
  if (locale === "en" || funnel !== "v1-tarot" || !tarot?.hook) return "";
  const deck = tarot.deck ? `&deck=${encodeURIComponent(tarot.deck)}` : "";
  return `&hook=${encodeURIComponent(tarot.hook)}${deck}`;
}

// Where Stripe's back arrow returns a chat buyer. English is byte-identical to the
// link it has always been.
export function buildChatCancelPath(
  funnel: FunnelId,
  locale: LocaleCode = requestLocale(),
  tarot?: { hook?: string; deck?: string },
): string {
  return `${funnelPath("/chat", funnel)}?cancelled=true${localizedTarotParams(funnel, locale, tarot)}`;
}

// Stripe client for the active account (A primary / B backup). Resolved at boot
// from ACTIVE_STRIPE_ACCOUNT via the central helper; null when unconfigured.
const stripe = getStripe();

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  // /fb-tarot/c → /fb-tarot/b. Registered FIRST so it is reached before the SPA
  // catch-all (serveStatic / setupVite, both mounted after registerRoutes in
  // index.ts) ever sees the request. The full rationale — why 302, why the query
  // string is forwarded verbatim, and why fb-palm is deliberately excluded — is
  // in server/lib/tarotRedirect.ts.
  //
  // The Version C campaign hooks are EXEMPT and fall through to the SPA, so those
  // ads reach the /c bridge and get the interactive opener rather than B's
  // pre-written read. shouldRedirectTarotC holds that list and the reasoning.
  app.get(TAROT_C_PATH, (req: Request, res: Response, next: NextFunction) => {
    if (!shouldRedirectTarotC(req.originalUrl)) return next();
    return res.redirect(302, tarotBTarget(req.originalUrl));
  });

  // Health check endpoint - visit this URL to verify production server is running
  app.get("/api/health-check", async (req: Request, res: Response) => {
    logger.info("Health check called");
    return res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      stripeConfigured: !!stripe,
      environment: process.env.NODE_ENV || "development",
    });
  });

  // Comprehensive health endpoint - checks all dependencies (DB, Stripe, Anthropic, Resend, memory)
  app.get("/api/health", async (_req: Request, res: Response) => {
    try {
      const result = await runHealthCheck();
      const statusCode = result.status === 'unhealthy' ? 503 : 200;
      return res.status(statusCode).json(result);
    } catch (error) {
      return res.status(503).json({
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: 'Health check failed',
      });
    }
  });

  // Readiness probe - lightweight check for load balancer / orchestrator
  app.get("/api/ready", async (_req: Request, res: Response) => {
    try {
      const result = await runReadinessCheck();
      return res.status(result.ready ? 200 : 503).json(result);
    } catch (error) {
      return res.status(503).json({ ready: false });
    }
  });

  // Prometheus-format metrics endpoint
  app.get("/api/metrics", async (_req: Request, res: Response) => {
    try {
      const metrics = await getMetrics();
      res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
      return res.send(metrics);
    } catch (error) {
      return res.status(500).send('# Error collecting metrics\n');
    }
  });

  // Track API request/error counts for Prometheus metrics
  app.use("/api", (req: Request, res: Response, next) => {
    recordApiRequest();
    res.on('finish', () => {
      if (res.statusCode >= 500) {
        recordApiError();
      }
    });
    next();
  });

  // Serve uploaded persona avatars (persists across builds)
  app.use("/uploads", express.static(path.join(process.cwd(), "uploads"), { maxAge: '30d' }));

  // CRUD API routes (secured with API key)
  app.use("/api/v1", crudRouter);

  // Chat service routes
  app.use("/api/auth", authRouter);
  app.use("/api/chat-service", chatServiceRouter);
  app.use("/api/credits", creditsRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api/ab", abTestingPublicRouter);
  app.use("/api/personas", personasRouter);
  app.use("/api/webhooks", webhooksRouter);
  app.use("/api/user", userStatsRouter);
  app.use("/api/migrate", migrateRouter);
  app.use("/api/astrology", astrologyRouter);
  app.use("/api/quiz", quizRouter);
  app.use("/api/pai", paiFunnelRouter);
  // The live split's card form. 404s unless PAI_LIVE_ENABLED=1 + PAI_LIVE_* are set.
  app.use("/api/pai-live", createPaiLiveRouter(paiLiveDeps));
  // TEMPORARY live-card test page (16 Oct 2026). 404s unless PAI_PROD_TEST_* are set. Remove after the test.
  app.use("/pai-prod-test", createPaiProdTestRouter());
  // Apple Pay domain file for the Payments.AI checkout (server/routes/appleDomainFile.ts).
  registerAppleDomainFile(app);
  app.use("/api/evelyn-lander", evelynLanderRouter);
  // Standalone post-purchase SMS opt-in on the thank-you page (Twilio 30446 fix).
  // Inert unless the funnel is in SMS_CONSENT_FUNNELS — see server/lib/smsConsent.ts.
  app.use(
    "/api/sms-optin",
    createSmsOptInRouter({
      retrieveSession: (id) => {
        if (!stripe) throw new Error("Stripe not configured");
        return stripe.checkout.sessions.retrieve(id);
      },
      // Payments.AI orders (txn_…) on the SMS in-between page — read from our own
      // order records, never the browser (Lewis, 26 Nov 2026).
      retrievePaiOrder: paiPaidOrderForSmsPage,
      upsertOptIn: upsertSmsOptIn,
      getConsent: getSmsConsentForSession,
      policyBase: (req) => process.env.BASE_URL || getBaseUrl(req),
      // Text 1 straight away (Joel, 24 Nov 2026). Fire-and-forget: her "Text me"
      // answer never waits on Twilio, and the cron tick is the backup.
      onOptedIn: (phone) => {
        processSmsQueue(new Date(), { onlyPhone: phone }).catch((err) =>
          logger.error("SMS instant text 1 failed", { error: (err as Error).message }),
        );
      },
    }),
  );
  // Short links in the SMS texts: /s/<step>/<token> → her Evelyn chat login.
  registerSmsShortLinks(app);
  // Generalized lander for the additional personas (Marcus, Luna, Nova, Maren).
  app.use("/api/persona-lander/:persona", personaLanderRouter);
  // Stripe Checkout for the Facebook-compliance product pages (/products/:slug).
  // Isolated from the funnels: it uses NEW `bracelet_*` product names, which every
  // branch of the Stripe webhook skips as unknown. See server/routes/products.ts.
  app.use("/api/products", productsRouter);
  // Stripe Checkout for the one-time BACKEND offers (02 Twin Flame, 03 Judgement Day, …).
  // One endpoint for the whole deck — each offer's price model is a catalog row in
  // shared/backendOffers.ts. Isolated from the funnels the same way the storefront is:
  // its `be_*` product names are unknown to every branch of the Stripe webhook.
  // See server/routes/backendOffers.ts.
  app.use("/api/backend", backendOffersRouter);
  // n8n's Bearer-token door into backend-deck FULFILMENT (order + intake + draw read,
  // grade log, delivered stamp, send log). Machine-only; a browser never calls it.
  // Offer-generic: /api/be/:offer/… — see server/routes/beFulfilment.ts.
  app.use("/api/be", beFulfilmentRouter);
  // Evelyn VSL alias — the SAME offer-generic router behind a clean, Evelyn-branded
  // path, so the funnel's n8n delivery flow (and any future reference to it) reads
  // `/api/evelyn/soulmate-initials/…` rather than `/api/be/…`. No behaviour change.
  app.use("/api/evelyn", beFulfilmentRouter);

  // Public unsubscribe endpoint for partner emails (CAN-SPAM compliance).
  // Mounted at root so the URL is a clean https://www.theseerwithin.com/unsubscribe?email=...&src=...
  // Kept separate from /api/webhooks/unsubscribe (token-based, for our own emails).
  app.use("/", unsubscribeRouter);

  // Short-link redirector for marketing emails (Live Thread). Mounted at
  // root so the URL is a clean https://www.theseerwithin.com/e/<code>.
  app.use(emailLinkRedirectRouter);

  // Diagnostic endpoint to test Stripe session retrieval
  // Usage: GET /api/upsell/test-session/cs_xxx (replace cs_xxx with actual Stripe session ID)
  app.get(
    "/api/upsell/test-session/:sessionId",
    async (req: Request, res: Response) => {
      const sessionId = req.params.sessionId as string;
      logger.info(`=== TEST SESSION ENDPOINT CALLED for ${sessionId} ===`);

      if (!stripe) {
        return res.json({
          error: "Stripe not configured",
          stripeConfigured: false,
        });
      }

      try {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        const sessionAny = session as any;

        return res.json({
          success: true,
          sessionId: session.id,
          paymentStatus: session.payment_status,
          customerEmail: session.customer_email,
          metadata: session.metadata,
          paymentIntent: session.payment_intent,
          collectedShipping:
            sessionAny.collected_information?.shipping_details || null,
          topLevelShipping: sessionAny.shipping_details || null,
        });
      } catch (error: any) {
        logger.error("Test session error:", error);
        return res.json({
          success: false,
          error: error.message,
        });
      }
    },
  );

  // Chat API - Claude integration
  app.post("/api/chat", async (req: Request, res: Response) => {
    try {
      const { action, userData, input, objectionCount, palmSign, palmHook, palmThumb, tarotDeck, tarotHook, tarotCard, readDevice, readHook, readCard, earlier } =
        req.body as ChatRequest;

      // Belief lane — rides on userData exactly as readHook does, and is read by
      // laneDirective() in the prompt builders. CLOSED CHECK, never a pass-through:
      // anything the registry does not know is dropped here, so a forged or stale id
      // can only ever turn into today's plain prompt.
      if (userData && typeof userData === "object" && "lane" in userData) {
        const lane = getLane(userData.lane);
        if (lane) userData.lane = lane.id;
        else delete userData.lane;
      }

      // V1 price split test — enrich userData with the variant prices
      // server-side so prompts that quote price (objection handling,
      // upsell context) always use the variant the user actually saw.
      // The variant ID rides along so close-style branches (sliding-scale
      // '55-35*' vs classic) stay server-authoritative too.
      if (userData?.email) {
        const variant = await getVariantForEmail(userData.email);
        userData.priceDollars = Math.round(variant.priceCents / 100);
        userData.downsellDollars = Math.round(variant.downsellCents / 100);
        userData.priceVariantId = variant.variant;
      }

      // Universal safety check — same protections as V2 chat service
      if (input && typeof input === "string") {
        const userIP = req.ip || (req.headers['x-forwarded-for'] as string) || undefined;
        const countryCode = await getCountryFromIP(userIP);
        const safetyResult = await checkAndLogSafety(input, {
          ipAddress: userIP,
          userAgent: req.headers['user-agent'] || undefined,
          countryCode,
        });
        if (!safetyResult.safe && safetyResult.response) {
          return res.json({
            messages: [safetyResult.response],
          });
        }
      }

      // Refund / billing deflection — same guard the V2 chat service uses.
      // A refund/chargeback/cancel request is NOT routed to the persona (which
      // would improvise or keep pitching — the Traci McKennon incident). We
      // hand off to the support inbox with a fixed template. Placed AFTER the
      // safety check so a crisis message that also mentions "refund" still gets
      // the crisis response first.
      if (input && typeof input === "string" && isRefundRequest(input)) {
        return res.json({
          messages: [refundReply()],
        });
      }

      let result: {
        messages: string[];
        needsClarification?: boolean;
        detectedTopic?: string;
      };

      switch (action) {
        // New expanded flow actions
        case "reading1":
          result = await generateReading1(userData, input);
          break;
        case "reading2":
          result = await generateReading2(userData, input);
          break;
        case "futureValidation":
          result = await generateFutureValidation(userData, input);
          break;
        case "crisisReveal":
          result = await generateCrisisReveal(userData, input);
          break;
        case "crisisCost":
          result = await generateCrisisCost(userData, input);
          break;
        case "crisisUrgency":
          result = await generateCrisisUrgency(userData, input);
          break;
        case "shadowSummary":
          result = await generateShadowSummary(userData);
          break;
        // /fb chat-flow B (v1_fb_chat_flow_2026). Only a B session ever sends these.
        case "fbB1":
          result = await generateFbB1(userData, cleanEarlier(earlier), input);
          break;
        case "fbB2":
          result = await generateFbB2(userData, cleanEarlier(earlier), input);
          break;
        case "fbB3":
          result = await generateFbB3(userData, cleanEarlier(earlier), input);
          break;
        case "fbBDiagnosis":
          result = await generateFbBDiagnosis(userData, cleanEarlier(earlier));
          break;
        case "palmOpener": {
          // Validate against fixed enums before injecting into the prompt.
          // palmSign is optional and defaults to 'thumb' (original behavior).
          const validSigns = ["thumb", "finger-lock", "finger-shape", "palms", "palm-signs", "thumb-curve", "thumb-curve-alt", "hand-size", "finger-length", "finger-length-alt", "thumb-angle", "heart-line"];
          const validHooks = ["soulmate-timing", "already-met", "love-again", "is-he-true", "sense-lying", "heart-safe", "right-person", "love-taking-long", "wrong-person", "relationship-right"];
          const validThumbs = ["a", "b", "c"];
          const sign = palmSign ?? "thumb";
          if (!validSigns.includes(sign) || !validHooks.includes(palmHook ?? "") || !validThumbs.includes(palmThumb ?? "")) {
            return res.status(400).json({ error: "Invalid palm params" });
          }
          result = await generatePalmOpener(userData, sign, palmHook as string, palmThumb as string);
          break;
        }
        case "palmReflect": {
          // Interactive Version C — reads her typed answer (input).
          // palmSign is optional and defaults to 'thumb' (original behavior).
          const validSigns = ["thumb", "finger-lock", "finger-shape", "palms", "palm-signs", "thumb-curve", "thumb-curve-alt", "hand-size", "finger-length", "finger-length-alt", "thumb-angle", "heart-line"];
          const validHooks = ["soulmate-timing", "already-met", "love-again", "is-he-true", "sense-lying", "heart-safe", "right-person", "love-taking-long", "wrong-person", "relationship-right"];
          const validThumbs = ["a", "b", "c"];
          const sign = palmSign ?? "thumb";
          if (!validSigns.includes(sign) || !validHooks.includes(palmHook ?? "") || !validThumbs.includes(palmThumb ?? "")) {
            return res.status(400).json({ error: "Invalid palm params" });
          }
          result = await generatePalmReflect(userData, sign, palmHook as string, palmThumb as string, input ?? "");
          break;
        }
        case "tarotReflect": {
          // Interactive Version C for the /fb-tarot "decode-him card" bridge —
          // reads her typed answer (input), woven with the card she drew. Validate
          // against fixed enums; tarotDeck defaults to 'decode-him'. Keep these
          // rosters in sync with client/src/content/tarotReads.ts (fb-tarot-add-card).
          const validDecks = ["arcana-mfh", "arcana-eef", "return-mhf"]; // decode-him retired 2026-08-19
          const validHooks = ["cards-honest", "cards-return", "cards-feels", "cards-cheating", "cards-who-he-is", "cards-real-person", "cards-misled", "cards-will-commit", "cards-wont-commit", "cards-ready-commit", "cards-lied-to", "cards-truth", "cards-deceived", "cards-come-back", "cards-ever-back", "cards-moved-on", "cards-cant-stop", "cards-on-my-mind", "cards-who-hurt-me", "cards-pulling-away", "cards-gone-cold", "cards-losing-interest", "cards-back-together", "cards-still-a-chance", "cards-really-over", "cards-new-soulmate", "cards-soulmate-out-there", "cards-ready-to-love", "cards-where-soulmate", "cards-soulmate-closer", "cards-not-found-yet", "cards-alone-forever", "cards-meant-alone", "cards-someone-for-me", "cards-someone-else", "cards-talking-someone", "cards-faithful", "cards-loyal", "cards-stop-hurting", "cards-stop-missing", "cards-still-miss-him", "cards-left-without-word", "cards-ghosted", "cards-not-enough", "cards-stop-searching", "cards-end-up-alone", "cards-given-up", "cards-twin-ready", "cards-twin-feels", "cards-twin-back", "cards-hiding-something", "cards-feels-off", "cards-really-love", "cards-feel-about-me", "cards-imagining-it", "cards-still-think", "cards-still-love", "cards-love-or-moved-on", "cards-forever-or-now", "cards-his-children", "cards-her-shadow", "cards-live-apart", "cards-too-long", "cards-really-soulmate", "cards-twin-or-connection", "cards-met-already", "cards-find-closure", "cards-heart-heal", "cards-feel-like-myself", "cards-my-soulmate-back", "cards-twinflame-back", "cards-was-he-soulmate", "cards-love-again", "cards-soulmate", "cards-blocked-retiring", "cards-nest-egg", "cards-too-late", "cards-still-working", "cards-how-much-longer", "cards-out-of-time", "cards-my-energy", "cards-money-wont-stay", "cards-energy-how-long", "cards-prayed-years", "cards-prayers-unanswered", "cards-slipping-past", "cards-choosing-wrong", "cards-found-me-yet", "cards-keeps-waiting", "cards-missed-chance", "cards-after-marriage", "cards-second-time", "cards-best-years", "cards-too-late-love", "cards-longer-to-wait", "cards-allowed-to-want", "cards-blocking-soulmate", "cards-blocked-before", "cards-connection-soulmate", "cards-connection-nothing", "cards-energy-away", "cards-energy-soulmate", "cards-waiting-to-heal", "cards-heal-first", "cards-money-time-running-out", "cards-money-has-to-last", "cards-trusted-loss-blocking-money", "cards-working-money-by-now", "cards-nothing-put-away", "cards-money-cant-stop-working", "cards-earn-and-gone", "cards-talk-myself-out", "cards-paycheck-to-paycheck", "cards-money-reach-me", "cards-paying-what-i-owe", "cards-destined-alone", "cards-how-long-alone", "cards-love-not-happened-yet", "cards-alone-for-years", "cards-more-years-alone", "cards-held-alone", "cards-empty-house-alone", "cards-alone-a-decade", "cards-too-late-or-now", "cards-alone-heavier-now", "cards-alone-rest-of-life", "cards-meant-alone-still-time", "cards-know-not-destined-alone", "cards-destined-or-not-yet", "cards-god-with-me-alone", "cards-god-mean-me-alone", "cards-gods-intention-alone", "cards-love-never-stays", "cards-connection-kept-alive", "cards-wait-on-connection", "cards-real-connection-coming", "cards-picking-noncommittal-men", "cards-time-to-commit-before-moving-on", "cards-slow-commit-or-wasting-time", "cards-doing-wrong-wont-commit", "cards-wait-commit-this-time", "cards-scared-or-never-commit", "cards-wont-commit-years-together", "cards-years-before-commitment", "cards-commitment-uncertain-years", "cards-no-time-to-waste-commit", "cards-how-much-longer-commit", "cards-commit-or-company", "cards-expecting-too-much", "cards-played-the-wife", "cards-instant-connection-commit", "cards-connection-without-commitment", "cards-connection-heading-commit", "cards-stopping-him-committing", "cards-end-same-way", "cards-give-more", "cards-marry-more-than-once", "cards-more-affection"];
          const validCards = ["a", "b", "c"];
          const deck = tarotDeck ?? "decode-him";
          if (!validDecks.includes(deck) || !validHooks.includes(tarotHook ?? "") || !validCards.includes(tarotCard ?? "")) {
            return res.status(400).json({ error: "Invalid tarot params" });
          }
          result = await generateTarotReflect(userData, deck, tarotHook as string, tarotCard as string, input ?? "");
          break;
        }
        case "readReflect": {
          // Interactive Version C for the /fb-read bridge. Every check below reads
          // the SHARED registry — there is deliberately no hand-typed list of
          // device ids or hooks here, which is the whole reason this funnel cannot
          // develop the drift that both other bridges have to guard against.
          //
          // isReadWritten is the last gate: a device can be in the registry with
          // its art shipped while its readings are still at the review gate, and
          // this is what stops a URL handed out early from serving placeholder copy.
          if (!isReadDevice(readDevice) || !isReadHook(readHook) || !isReadOption(readCard)) {
            return res.status(400).json({ error: "Invalid read params" });
          }
          if (!isReadWritten(readDevice, readHook, readCard)) {
            return res.status(400).json({ error: "Reading not published" });
          }
          result = await generateReadReflect(readDevice, readHook, readCard, input ?? "");
          break;
        }
        case "valueExplain":
          result = await generateValueExplain(userData);
          break;
        // Legacy actions
        case "reading":
          result = await generateReading1(userData, input);
          break;
        case "crisis":
          result = await generateCrisis(userData, input);
          break;
        case "objection":
          result = await handleObjection(userData, input, objectionCount || 1);
          break;
        default:
          return res.status(400).json({ error: "Invalid action" });
      }

      return res.json(result);
    } catch (error) {
      logger.error("Chat API error:", error);
      return res.json({
        messages: ["I sense something shifting...", "Let me focus..."],
      });
    }
  });

  // Helper: resolve location string from request IP (returns "City, Country" or null)
  async function resolveLocationFromIP(req: Request): Promise<string | null> {
    try {
      const forwarded = req.headers["x-forwarded-for"];
      const ip =
        typeof forwarded === "string"
          ? forwarded.split(",")[0]?.trim()
          : req.socket.remoteAddress || "";

      if (
        !ip ||
        ip === "::1" ||
        ip.startsWith("127.") ||
        ip.startsWith("192.168.") ||
        ip === "::ffff:127.0.0.1"
      ) {
        return null;
      }

      const response = await fetch(
        geoLookupUrl(ip, requestLocale()),
      );
      const data = await response.json();

      const country = geoCountryName(data, requestLocale());
      if (data.city) {
        return `${data.city}${country ? `, ${country}` : ""}`;
      }
      return country;
    } catch {
      return null;
    }
  }

  // Location API - IP geolocation
  app.get("/api/location", async (req: Request, res: Response) => {
    try {
      const forwarded = req.headers["x-forwarded-for"];
      const ip =
        typeof forwarded === "string"
          ? forwarded.split(",")[0]?.trim()
          : req.socket.remoteAddress || "";

      if (
        !ip ||
        ip === "::1" ||
        ip.startsWith("127.") ||
        ip.startsWith("192.168.") ||
        ip === "::ffff:127.0.0.1"
      ) {
        return res.json({ city: null, country: null });
      }

      const response = await fetch(
        geoLookupUrl(ip, requestLocale()),
      );
      const data = await response.json();

      return res.json({
        city: data.city || null,
        country: geoCountryName(data, requestLocale()),
      });
    } catch (error) {
      logger.error("Location API error:", error);
      return res.json({ city: null, country: null });
    }
  });

  // Checkout API - Stripe integration
  app.post("/api/checkout", async (req: Request, res: Response) => {
    try {
      const {
        email,
        firstName,
        bucket,
        type = "main",
        trackdeskClickId,
        posthogDistinctId,
      } = req.body as CheckoutRequest & { trackdeskClickId?: string; posthogDistinctId?: string };
      // No-optin (`?noemail=1`) variant: identifies a no-email-lander buyer.
      // Drives an internal Stripe description marker, AWeber `noemail` tags, and
      // V2 account creation on the purchase webhook. Falsy for every normal
      // funnel, so this whole feature is a no-op outside the no-optin arm.
      const noemail = req.body?.noemail === true;
      // Emailed-recovery order: she arrived on `<funnel>/chat?resume=<id>&src=recovery`
      // and bought in that same visit. Drives an internal Stripe description marker
      // plus `metadata.src`, which is what makes the abandoned-reading sequence
      // reportable at all — the link already carried `&src=recovery`, but until now
      // nothing read it, so recovered revenue could only be found by matching AWeber
      // click reports to Stripe by hand.
      //
      // CLOSED CHECK, never a pass-through. This is an untrusted client string that
      // ends up in Stripe metadata and therefore in Mike's n8n flow — the same reason
      // `bumpBucket` below is validated against its enum rather than forwarded.
      //
      // 2026-10-16: a SECOND marker, `retarget` — the /fb-tarot retargeting page
      // (`/fb-tarot/b?src=retarget`). Same closed check (normaliseSrc accepts exactly
      // these two strings), its own description marker, and `metadata.src = 'retarget'`.
      // Recovery is unchanged.
      const src: CheckoutSrc | null = normaliseSrc(req.body?.src);
      const isRecovery = src === "recovery";
      const isRetarget = src === "retarget";
      // The OFFER-PAGE marker (`retargetPage: 'offer'`, sent ONLY by the retargeting
      // offer page). Closed check, retarget orders only: `{ rtfmt: 'offer' }` on an
      // offer-page order, EMPTY on every other order, so their metadata is unchanged.
      // It is also what unlocks the $30 offer price below — a chat URL that merely
      // carries `src=retarget` never sends it.
      const retargetOfferMeta = retargetOfferMetadata(src, req.body?.retargetPage);
      const funnel: FunnelId =
        parseFunnel(req.body?.funnel);
      // Google Ads click id (from the _gcl_aw cookie). Stored in Stripe
      // metadata so the purchase webhook can later report a server-side
      // (offline) conversion to Google Ads via Stape sGTM.
      const gclid =
        typeof req.body?.gclid === "string" ? req.body.gclid.slice(0, 200) : undefined;
      // /fb-tarot lander hook — NEW on this endpoint (2026-08-21), and the only reason
      // it is here is the soulmate split. Every earlier lander decision could be made
      // from `bucket`; the nineteen soulmate landers are all `love`, so nothing already
      // in this payload can tell them from the other tarot landers or from a root-funnel
      // visitor who picked "Love" in the topic picker. The client already holds it in
      // sessionStorage for its PostHog properties (tarotAttribution.ts), so this reuses
      // that value rather than introducing a new source of truth.
      //
      // 🔴 UNTRUSTED, AND DELIBERATELY HARMLESS IF TAMPERED. It is length-capped here and
      // then only ever compared against the closed nineteen-hook roster, gated on
      // funnel === 'v1-tarot' (shared/soulmateLander.ts). The worst a forged value can do
      // is give its own order the soulmate bumpProduct — which SKIPS a follow-up list and
      // a PDF. It cannot change a price, a product, or anyone else's order. Same trust
      // posture as `bumpBucket` and `src` above: a closed check, never a pass-through.
      const tarotHook =
        typeof req.body?.tarotHook === "string"
          ? req.body.tarotHook.trim().slice(0, 40) || undefined
          : undefined;
      // /fb-read INSTRUMENT — the one funnel that serves several from a single param,
      // so this is what tells a coffee order from a tea one on the Stripe line. Gated on
      // funnel so no other funnel can set it, and validated against the SAME registry the
      // lander renders from (shared/readDevices.ts) — never a pass-through. An absent or
      // unrecognized value resolves to undefined and fbSuffix() falls back to " - TEA",
      // i.e. exactly the behaviour that shipped on 2026-09-02 before coffee existed.
      const readDevice =
        funnel === "v1-read" && isReadDevice(req.body?.readDevice)
          ? req.body.readDevice
          : undefined;
      const productName = `Energy Clearing Ritual${fbSuffix(funnel, readDevice)}`;
      // Belief lane (/fb?lane=<id>) — an ADDITIVE Stripe metadata key (decision D4).
      // Gated on v1-fb and resolved through the registry, never a pass-through. It
      // changes no price, no product name and no `product`: that stays
      // energy_clearing_ritual below, for the reasons written there.
      const lane = funnel === "v1-fb" ? getLane(req.body?.lane) : undefined;

      // ── V1 ORDER BUMP ("double reading") ──────────────────────────────────
      // The client asks for the bump; the SERVER decides. `bumpAccepted` is only
      // honoured when this email actually bucketed into the bump arm of a RUNNING
      // experiment, so a tampered or stale client can never add a charge — and
      // while the experiment is draft/paused this resolves false for everyone and
      // the whole block below is inert (no second line item, no extra metadata).
      //
      // BOTH TIERS since 2026-08-17. The downsell used to be excluded on the
      // reasoning that it is already the cheaper branch; it now carries the bump at a
      // PROPORTIONAL price ($9.77 on $25 vs $12.77 on $35) under
      // v1_downsell_bump_price_2026. See the spec for why that reversal was made
      // knowingly, and for the downsell-completion guardrail it ships with.
      const bumpRequested = req.body?.bumpAccepted === true;
      // Did the client actually PLAY the offer turn? Tracked separately from
      // `bumpAccepted` so the take-rate denominator is "was offered", not "was in
      // the arm" — an arm-B lead who abandons before the pitch never saw it.
      const bumpShown = req.body?.bumpOffered === true;
      // fb-palm sign, forwarded so the arm resolves identically to lead capture
      // even if a future edit scopes this test to one sign (scope.sign). Today the
      // test is funnel-scoped only, so this is belt-and-braces.
      const bumpSign =
        typeof req.body?.sign === "string" ? req.body.sign.slice(0, 40) : undefined;
      // Resolved for every main checkout with an email — one 30s-cached config read
      // — so `offered` is recorded even when she declines. Sticky per email, so it
      // returns the same arm she was assigned at lead capture.
      const bumpArm =
        typeof email === "string" && email.trim()
          ? await resolveV1Bump(email, funnel, bumpSign)
          // The no-optin arm, with no email to bucket on. No bump is charged, so the
          // copy arm is irrelevant — but it is spelled out rather than omitted so the
          // two branches share one shape and the Stripe line below can read `.copy`
          // unconditionally.
          : { bump: false, variant: null, enrolled: false, copy: 'control' as const };
      // BOTH sides must agree: the server says she's in the bump arm AND the client
      // says she accepted. Either alone charges nothing.
      const bumpApplied = bumpArm.bump === true && bumpRequested;
      const bumpWasOffered = bumpArm.bump === true && (bumpShown || bumpRequested);

      // 🔴 THE CLIENT OFFERED A BUMP THAT THE SERVER WILL NOT HONOUR.
      //
      // This is the fail-closed path working as designed — `resolveV1Bump` returns
      // false for any key that resolves to no RUNNING, in-scope experiment, and that
      // is deliberately what stops a tampered client adding a charge. But until now it
      // was SILENT, and silence is what made it cost days: the buyer sees the offer
      // card, taps "yes", and the checkout comes back with no second line item and no
      // bumpProduct, with nothing anywhere saying why. Reported by Lewis 2026-08-21 as
      // "a bug in Joel's build"; reproduced 2026-08-25 as this exact state.
      //
      // It means the client's `orderBump` and the server's live resolution disagree.
      // In practice that is one of:
      //   · v1_bump_copy_2026 is not RUNNING on this environment (draft/paused/absent
      //     — remember pausing it turns the bump off for everyone), or
      //   · its scope.funnel does not include the funnel on this request, or
      //   · she was assigned while it WAS running and is checking out after it stopped,
      //     or is on a restored session carrying a stale orderBump, or
      //   · V1_BUMP_QA_EMAILS covered the lead call but not this one.
      //
      // Logged, never corrected: honouring the client here would be exactly the
      // free-charge hole the two-sided check exists to close.
      if (bumpRequested && bumpArm.bump !== true) {
        logger.warn(
          "order bump REQUESTED by the client but REFUSED by the server — no bump line item will be added",
          {
            email,
            funnel: funnel ?? null,
            tier: type === "downsell" ? "downsell" : "main",
            experimentKey: v1BumpKeyFor(funnel),
            armVariant: bumpArm.variant,
            enrolled: bumpArm.enrolled,
            hint: "is this experimentKey running, and does its scope.funnel include this funnel?",
          },
        );
      }
      // Which tier the bump rides on, resolved from the checkout TYPE — never from a
      // client-sent price. `type` is already validated above and drives the main
      // amount, so deriving the bump from it means the two lines can never disagree
      // about which offer she accepted.
      const bumpTier: BumpTier = type === "downsell" ? "downsell" : "main";
      // Only the DOWNSELL is under test (v1_downsell_bump_price_2026); main keeps its
      // flat constant. resolveBumpCents validates against a closed set, so an absent
      // arm (experiment draft/OFF) or a junk payload falls back to the tier default
      // rather than charging something nobody chose.
      const bumpPriceArm =
        bumpTier === "downsell" && typeof email === "string" && email.trim()
          ? await resolveV1DownsellBumpPrice(email, funnel)
          : null;
      // A fixed-price market (euro today; CZK/PLN/Nordics next) charges its table's
      // bump, never the US bump experiment — which resolveV1DownsellBumpPrice already
      // declines for it, so this is the one place its amount is applied. fr-FR/it-IT
      // hold 1277/977, so this is byte-identical; a USD locale (null table) keeps the
      // existing experiment/default path untouched.
      const fixedBumpTable = localePriceTable(requestLocale());
      const bumpCentsResolved = bumpTier === "downsell"
        ? (fixedBumpTable?.bumpDownsellCents ?? resolveBumpCents(bumpPriceArm?.cents, "downsell"))
        : (fixedBumpTable?.bumpMainCents ?? V1_BUMP_CENTS);
      // Which second topic she was offered. Validated against the closed bucket
      // enum — it reaches Stripe metadata and Mike's n8n flow, so an arbitrary
      // client string must never flow through. An invalid/absent value falls back
      // to the shared pairing table, which is what the client rendered from
      // anyway, so the charge always matches the offer she accepted.
      const bumpBucket = bumpApplied
        ? isBumpBucket(req.body?.bumpBucket)
          ? req.body.bumpBucket
          : pairedBumpBucket(bucket)
        : undefined;

      // 🔴 `product` STAYS `energy_clearing_ritual` — NEVER renamed or suffixed.
      // Mike's n8n filter EXACT-matches it ({{ $json.body.data.object.metadata
      // .product }} = energy_clearing_ritual), and it is exact-matched in 5 more
      // places internally (webhooks.ts, purchaseAnalytics.ts, facebook.ts x3,
      // googleAds.ts). Renaming it for bump orders would make his condition
      // evaluate false and a bump buyer would receive NO reading at all — not
      // even the base one she paid for — while also dropping her from FB CAPI and
      // Google Ads conversions. The bump is ADDITIVE metadata instead: Mike's
      // existing condition keeps passing and he branches on `bumpProduct`.
      //
      // Keys are ABSENT (not empty-string) on a normal order, which is what makes
      // "does bumpProduct exist" a clean test on his side.
      //
      // 🔴 The eleven /fb-tarot MONEY-BLOCK landers send a DIFFERENT `bumpProduct`
      // (Lewis, 2026-08-20). Mike's n8n branches on this value to generate the
      // second-reading PDF; those landers have no second-reading product yet, so a
      // value his condition cannot match is what keeps them out of that branch. The
      // string is deliberately disjoint from `double_reading` so a CONTAINS filter
      // fails too — see V1_BUMP_PRODUCT_KEY_MONEY_LANDER for the full rationale.
      //
      // Every other lander on every funnel — including the other 74 tarot landers and
      // any non-tarot visitor who picked the "Money" topic in chat — keeps
      // V1_BUMP_PRODUCT_KEY exactly as before.
      //
      // The KEY still EXISTS on these orders, which is what our own webhook gates on
      // (`metadata.bumpProduct` truthy, webhooks.ts) — so the bump-paid AWeber write,
      // the revenue tally and the Stripe line item are all unchanged.
      //
      // 🔴 THE TIER IS PASSED (Lewis, 2026-08-21). A DOWNSELL bump stamps
      // `double_strength_reading_ob` instead of `double_reading`, so Mike can route
      // it to its own fulfilment branch. The MAIN path is untouched — the argument is
      // trailing and defaulted, and `bumpProductKeyFor` only overrides the DEFAULT
      // key, so a money- or soulmate-lander downsell keeps its own family key and
      // stays off the order-bump paid list exactly as it does today.
      const bumpMetadata = bumpApplied
        ? {
            bumpProduct: bumpProductKeyFor(funnel, bucket, tarotHook, bumpTier, requestLocale()),
            bumpBucket: bumpBucket as string,
            bumpAmount: String(bumpCentsResolved),
          }
        : {};

      // ── DOWNSELL BUMP PRICE — the exposure row (the denominator) ────────────
      // 🔴 LOGGED AT THE OFFER, NOT AT LEAD CAPTURE. Every other V1 test enrols at
      // lead capture, and this one deliberately does not, for two reasons:
      //
      //  1. HONEST DENOMINATOR. Only ~3% of tarot leads ever reach the downsell. An
      //     exposure per lead would make "exposed" mean "was a tarot lead", and the
      //     dashboard would read a 0.1% conversion rate on a test about a $9.77 line.
      //  2. THE TAKE-RATE TABLE WOULD LIE. tallyV1BumpTakeRate counts
      //     conversations.bump_offered, which is set by the MAIN bump too. Enrol every
      //     lead and that block fills up with main-path bumps and reports them as this
      //     test's take rate.
      //
      // Fires for accept AND decline — declining goes straight on to this same
      // endpoint — so the denominator is "was offered the downsell bump", which is
      // exactly the population `bump_offered` records in the very same request.
      // The only women it misses are those who abandon on the offer card itself.
      //
      // conversationId is what tallyV1Main and the creation SQL's read query JOIN on;
      // without it this test has no numerator at all. onConflictDoNothing per
      // (key, subject) inside logExposure, so a second checkout never double-counts.
      if (
        bumpTier === "downsell" &&
        bumpWasOffered &&
        bumpPriceArm?.enrolled &&
        bumpPriceArm.variant &&
        typeof email === "string" &&
        email.trim()
      ) {
        try {
          const convo = await getConversationByEmail(email);
          if (convo?.id) {
            await logExposure(
              V1_DOWNSELL_BUMP_PRICE_KEY,
              hashEmail(email),
              bumpPriceArm.variant,
              "downsell_bump_assigned",
              { conversationId: convo.id, funnel: funnel ?? null },
            );
          }
        } catch (err) {
          // Never fail a checkout for a measurement row. A lost exposure costs one
          // row of denominator; a thrown error here would cost the sale.
          logger.error("downsell bump exposure logging failed", { err });
        }
      }

      // Mark as purchased in Supabase (optimistic - will be confirmed by webhook in production)
      if (email) {
        await markPurchased(email, type as "main" | "downsell");
      }

      // Check if Stripe is configured
      if (!stripe) {
        logger.warn("Stripe not configured - returning mock checkout URL");
        return res.json({ url: "/success" });
      }

      // V1 price split test — pull the variant assigned at lead capture.
      // Falls back to historical $35/$25 if no variant on row (old conversations
      // or feature flag off via missing system_config row).
      //
      // `funnel` is passed as a charge-path safety net: on a FIXED-price funnel
      // (/fb-tarot) a stored variant belonging to some OTHER funnel — a returning
      // visitor carrying the price she was assigned months ago on a different
      // lander — is ignored in favour of the funnel's own price. See
      // getVariantForEmail. Normal traffic is unaffected: lead capture already
      // stamps a matching variant, so this never fires.
      //
      // RETARGET, NO EMAIL: the retargeting page checks out with no email on purpose
      // (see retargetFixedVariant), so there is no row to read. Charge the funnel's
      // FIXED price entry — the same table the page prints its button from — instead
      // of the root "35" fallback, so the order is attributed to its funnel. Scoped to
      // `retarget`: the no-optin arm's no-email orders keep the old fallback exactly.
      //
      // RETARGET OFFER PAGE (2026-10-16): the offer page charges the returning-reader
      // price ($30, '30_tarot_rt') from RETARGET_OFFER_PRICES — the same table it prints
      // "$35 → $30 · 14%" from. Keyed on the closed-set offer-page marker (the same value
      // written to metadata.rtfmt), never a client price, and only with `src=retarget`
      // on v1-tarot. A retarget order without the marker and every other order take
      // exactly the branches above. Precedence lives in resolveCheckoutVariant
      // (shared/retargetCheckout.ts) and is unit tested there.
      const variantInfo = await resolveCheckoutVariant({
        src,
        funnel,
        offerMarker: retargetOfferMeta.rtfmt,
        email,
        lookupByEmail: getVariantForEmail,
      });
      const mainCents = variantInfo?.priceCents ?? 3500;
      const downsellCents = variantInfo?.downsellCents ?? 2500;
      const priceAmount = type === "downsell" ? downsellCents : mainCents;
      const variantId = variantInfo?.variant ?? "35";
      // What she is actually about to be charged: the offer plus the bump when it is
      // on. Only the Google Ads begin-checkout value below reads it — the Stripe line
      // items and every stored amount are unchanged.
      const checkoutTotalCents = priceAmount + (bumpApplied ? bumpCentsResolved : 0);

      // ── LIVE GATEWAY SPLIT: Stripe vs Payments.AI (shared/paymentGateway.ts) ──
      // Decided HERE, once, after the price and bump are settled, so both processors
      // charge exactly the same order. resolveGateway answers "stripe" — touching no
      // database or network — for every funnel and lander not on the hard allow-list,
      // for a deploy without PAI_LIVE_* config, and on any error. While the
      // experiment is draft or paused it answers "stripe" for everyone, so this whole
      // block is inert until it is started from /admin/experiments.
      //
      // `forceStripe`: the Payments.AI card form could not load in her browser, so the
      // page asks for Stripe instead. Only ever moves her TO Stripe — the default.
      if (req.body?.forceStripe !== true) {
        const tarotDeck =
          typeof req.body?.tarotDeck === "string"
            ? req.body.tarotDeck.trim().slice(0, 40) || undefined
            : undefined;
        const gateway = await resolveGateway({
          email,
          funnel,
          hook: tarotHook,
          deck: tarotDeck,
          noemail,
        });
        const gatewayEmail =
          typeof email === "string" && email.trim() ? email.trim().toLowerCase() : null;
        // The exposure — BOTH arms, so the report has a denominator. Logged at the
        // checkout click: that is where the two arms first differ. One row per buyer
        // (onConflictDoNothing), so a second click never double-counts.
        if (gateway.enrolled && gateway.variant && gatewayEmail) {
          try {
            const convo = await getConversationByEmail(email);
            await logExposure(
              GATEWAY_EXPERIMENT_KEY,
              hashEmail(gatewayEmail),
              gateway.variant,
              "checkout",
              {
                conversationId: convo?.id ?? null,
                funnel: funnel ?? null,
                hook: tarotHook ?? null,
                deck: tarotDeck ?? null,
                type,
              },
            );
          } catch (err) {
            logger.error("gateway split exposure logging failed", { err });
          }
        }
        if (gateway.gateway === "paymentsai" && gatewayEmail) {
          const order: PaiOrder = {
            v: 1,
            email: gatewayEmail,
            firstName: firstName || "Friend",
            bucket: bucket ?? null,
            funnel: funnel ?? null,
            hook: tarotHook ?? null,
            deck: tarotDeck ?? null,
            type: type === "downsell" ? "downsell" : "main",
            // A PAI_TEST_BUYERS email pays TEST_BUYER_CENTS (50 cents) a step (paiLive.ts); everyone else, the price.
            mainCents: testBuyerCents(gatewayEmail, priceAmount),
            bumpOffered: bumpWasOffered,
            bumpApplied,
            bumpCents: bumpApplied ? testBuyerCents(gatewayEmail, bumpCentsResolved) : 0,
            bumpBucket: bumpApplied ? (bumpBucket as string) : null,
            bumpProduct: bumpApplied
              ? (bumpMetadata as { bumpProduct?: string }).bumpProduct ?? null
              : null,
            priceVariant: variantId,
            productName,
            gclid: gclid ?? null,
            trackdeskClickId: trackdeskClickId ?? null,
            posthogDistinctId: posthogDistinctId ?? null,
            src,
            readDevice: readDevice ?? null,
            iat: Date.now(),
          };
          fireGoogleAdsConversion({
            step: "initiate_checkout",
            gclid,
            valueCents: checkoutTotalCents,
            email,
          }).catch(() => {
            /* logged inside */
          });
          logger.info(`Gateway split: ${gatewayEmail} → Payments.AI (${funnel ?? "root"}${tarotHook ? ` ${tarotHook}` : ""})`);
          return res.json({
            gateway: "paymentsai",
            orderToken: signOrder(order),
            totalCents: order.mainCents + order.bumpCents,
            mainCents: order.mainCents,
            bumpCents: order.bumpCents,
            productName,
            // The line items exactly as the Stripe checkout itemises them, so the
            // Payments.AI checkout page shows her the same order.
            productDescription: checkoutLineDescription(firstName, src),
            ...(bumpApplied
              ? {
                  bumpName: bumpProductName(fbSuffix(funnel, readDevice), bumpArm.copy),
                  bumpDescription: bumpCopy(
                    bumpArm.copy,
                    bumpBucket as BumpBucket,
                    undefined,
                    bumpCentsResolved,
                    requestLocale(),
                  ).lineDescription,
                }
              : {}),
          });
        }
      }

      // Create or get existing customer.
      // No-email variant (`?noemail=1`): `email` arrives null. We deliberately
      // skip the lookup — `customers.list({})` with no email returns an
      // arbitrary recent customer, so the session would otherwise attach to a
      // stranger. Instead we let Stripe Checkout create a fresh customer and
      // collect the email on its hosted page (read back at the upsell via
      // customer_details.email). The card is still saved for 1-click upsells
      // via setup_future_usage below.
      const hasEmail = typeof email === "string" && email.trim().length > 0;
      let customer: Stripe.Customer | undefined;
      if (hasEmail) {
        const customers = await stripe.customers.list({ email, limit: 1 });
        customer = customers.data[0];
        if (!customer) {
          customer = await stripe.customers.create({ email, name: firstName });
        }
      }

      // Optional "Can we text you?" question — OFF unless this funnel is listed in
      // SMS_CONSENT_FUNNELS (server/lib/smsConsent.ts). Policy links use BASE_URL
      // so the wording points at the public site, falling back to this request's
      // host (e.g. a dev deploy without BASE_URL).
      const smsPolicyBase = process.env.BASE_URL || getBaseUrl(req);
      const smsClientIp =
        req.ip || (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim();

      const session = await stripe.checkout.sessions.create({
        ...(customer
          ? { customer: customer.id }
          : { customer_creation: "always" }),
        // Empty on every funnel not switched on, so those sessions are unchanged.
        ...smsConsentSessionParams(funnel, readDevice, smsPolicyBase),
        // Compulsory phone field on every V1 reading funnel: root (no `funnel`),
        // /fb, /fb2, /gdn, /fb-palm, /fb-read and /fb-tarot — the allow-list is
        // server/lib/checkoutPhone.ts. Stripe won't let her pay without it. The number is read
        // back from customer_details.phone by the purchase webhook (DB) and
        // /api/upsell/user-data (DB + AWeber paid list).
        ...(collectsPhoneAtCheckout(funnel) && {
          phone_number_collection: { enabled: true },
        }),
        payment_method_types: ["card"],
        // French order → Stripe hosted page renders in French; undefined for
        // English leaves Stripe's own detection exactly as today.
        locale: requestStripeLocale(),
        // French reading = digital content: express consent to immediate delivery +
        // waiver of the 14-day withdrawal right, shown at the pay step (Code de la
        // consommation L221-28 13°). English orders carry no custom_text (unchanged).
        ...(requestLocale() === "cs-CZ"
          ? { custom_text: { submit: { message: "Potvrzením objednávky žádáš o okamžité dodání svého výkladu a bereš na vědomí, že tím ztrácíš právo odstoupit od smlouvy do 14 dnů." } } }
          : requestLocale() === "de-DE"
          ? { custom_text: { submit: { message: "Mit deiner Bestellung verlangst du, deine Deutung sofort zu erhalten, und bestätigst, dass du damit dein 14-tägiges Widerrufsrecht verlierst." } } }
          : requestLocale() === "it-IT"
          ? { custom_text: { submit: { message: "Confermando l'ordine, chiedi di ricevere subito la tua lettura e riconosci di perdere il diritto di recesso di 14 giorni." } } }
          : requestLocale() === "fr-FR"
          ? {
              custom_text: {
                submit: {
                  message:
                    "En confirmant votre commande, vous demandez la mise à disposition immédiate de votre étude et reconnaissez perdre votre droit de rétractation de 14 jours.",
                },
              },
            }
          : {}),
        line_items: [
          {
            price_data: {
              currency: requestCurrency(),
              product_data: {
                // Customer sees a clean localized name; the funnel+language tag stays on
                // payment_intent_data.description below (the dashboard column), unchanged.
                name: customerProductName("Energy Clearing Ritual", productName, requestLocale()),
                // Description stays English (Mike's call 2026-12-03): no receipts are emailed, so
                // this only shows on the checkout page, where English under a French name is fine.
                // Unchanged for every order except a retarget order with no name, which would
                // otherwise read "Personalized reading for undefined".
                // Spanish order: Spanish line (Lewis 2026-12-03); every other locale unchanged.
                description: customerLineDescription(checkoutLineDescription(firstName, src), requestLocale()),
              },
              unit_amount: priceAmount,
            },
            quantity: 1,
          },
          // Order bump as a SECOND line item on the same session — one
          // PaymentIntent, one checkout.session.completed webhook, amount_total =
          // main + bump. Mike asked for one webhook rather than two transactions
          // (2026-08-03) because the n8n flow is far simpler to build against it.
          // Itemised on the hosted checkout page, so she sees both lines and the
          // combined total before paying. Absent entirely when no bump.
          ...(bumpApplied
            ? [
                {
                  price_data: {
                    currency: requestCurrency(),
                    product_data: {
                      // Carries the SAME funnel suffix as the main line above
                      // (" - PALM" / " - TAROT"), from the same fbSuffix() call,
                      // so a bump order is attributable to its funnel and the two
                      // line items can never disagree about which funnel it was.
                      // COPY ARM resolved server-side, from the same table the
                      // client rendered her offer card from — never from the
                      // request body. A client that claims arm A cannot make
                      // Stripe bill arm A's line item.
                      name: bumpProductName(fbSuffix(funnel, readDevice), bumpArm.copy),
                      // Names the topic she is actually buying ("Money path"), so
                      // the extra line is self-explanatory on the checkout page
                      // and the receipt. bumpBucket is already validated against
                      // the closed enum above, so this can't render junk.
                      // Variation A has no topic, so its pack returns a
                      // topic-free description instead.
                      description: bumpCopy(
                        bumpArm.copy,
                        bumpBucket as BumpBucket,
                        undefined,
                        bumpCentsResolved,
                        requestLocale(),
                      ).lineDescription,
                    },
                    unit_amount: bumpCentsResolved,
                  },
                  quantity: 1,
                },
              ]
            : []),
        ],
        mode: "payment",
        payment_intent_data: {
          // Internal-only markers: appended to the PaymentIntent description so a
          // no-optin order, an ORDER-BUMP order, and now an order RECOVERED through
          // the emailed resume link are each identifiable in the Stripe Dashboard
          // "Description" column at a glance. Without the bump marker a two-product
          // order is indistinguishable from a normal one in the payments list except
          // by its amount; without the recovery marker the abandoned-reading
          // sequence has no visible revenue of its own at all.
          //
          // NOT the customer-facing line item (`product_data.name` stays clean),
          // so no marker ever shows on the receipt or the checkout page. This is
          // also why the marker stops here and is NOT repeated on the upsell
          // charges: those are off-session PaymentIntents, whose description DOES
          // reach the customer's receipt. Upsells inherit `metadata.src` instead.
          //
          // All three markers are EMPTY on a normal order, so this string is
          // byte-identical to what it has always been for ordinary traffic.
          description: paymentIntentDescription(productName, {
            bump: bumpApplied,
            recovery: isRecovery,
            retarget: isRetarget,
            noemail,
          }),
          setup_future_usage: "off_session",
          metadata: {
            firstName,
            bucket,
            ...(hasEmail && { email }),
            app: "the-seer-within",
            product: "energy_clearing_ritual",
            priceVariant: variantId,
            ...(funnel && { funnel }),
            // The instrument she was shown. THE UPSELLS HAVE NO OTHER SOURCE: their URLs
            // carry only session_id, and parseReadParams reads ?device= from the URL
            // alone, so without this a coffee buyer's upsell 1 and 2 would silently bill
            // as " - TEA". Both upsell endpoints already retrieve this session and
            // already read metadata.noemail / metadata.src the same way.
            ...(readDevice && { readDevice }),
            // Belief lane — additive, absent on every non-lane order.
            ...(lane && { lane: lane.id }),
            ...(gclid && { gclid }),
            ...(noemail && { noemail: "1" }),
            // `src` is 'recovery' | 'retarget' | null — closed set, see normaliseSrc.
            ...(src && { src }),
            // Offer-page orders only: `rtfmt: 'offer'` — see retargetOfferMeta.
            ...retargetOfferMeta,
            ...bumpMetadata,
            // `locale: 'fr-FR'` on a French order; absent on English (localeMetadata).
            ...localeMetadata(),
          },
        },
        // SMS in-between page (Joel, 25 Nov 2026): on a funnel where the SMS opt-in
        // is switched on, she lands on <funnel>/preparing first, which hands her on
        // to <funnel>/welcome1 with the SAME session_id. Every other funnel keeps
        // the exact welcome1 URL it has always had.
        success_url: `${getBaseUrl(req)}${funnelPath(
          showsPostPurchaseSmsOptIn(funnel, readDevice) ? "/preparing" : "/welcome1",
          funnel,
        )}?session_id={CHECKOUT_SESSION_ID}`,
        // The retargeting PAGE (not the chat) asks to come back to itself: she backed
        // out of Stripe, so she lands on her three cards face up with the offer again.
        // Needs both the marker and the page's own flag, so a chat checkout that
        // merely carries `src=retarget` still returns to its chat as before.
        cancel_url: `${getBaseUrl(req)}${
          (isRetarget && req.body?.returnTo === "lander"
            ? retargetLanderPath(funnel, tarotHook, { cancelled: true })
            : null) ??
          buildChatCancelPath(funnel, requestLocale(), {
            hook: tarotHook,
            deck:
              typeof req.body?.tarotDeck === "string"
                ? req.body.tarotDeck.trim().slice(0, 40) || undefined
                : undefined,
          })
        }`,
        metadata: {
          firstName,
          ...(hasEmail && { email }),
          bucket,
          type,
          app: "the-seer-within",
          product: "energy_clearing_ritual",
          priceVariant: variantId,
          ...(funnel && { funnel }),
          // See the note on the PaymentIntent metadata above — same value, same reason.
          ...(readDevice && { readDevice }),
          // Belief lane — additive, absent on every non-lane order. The paid AWeber
          // write in /api/upsell/user-data reads it back off this session.
          ...(lane && { lane: lane.id }),
          ...(trackdeskClickId && { trackdeskClickId }),
          // Which consent wording was shown + her IP — read by the purchase webhook
          // to write the sms_consents record. Absent when the question wasn't shown.
          ...smsConsentSessionMetadata(funnel, readDevice, smsPolicyBase, smsClientIp),
          // Browser PostHog id so the server-side purchase_completed event is
          // attributed to the SAME visitor as the funnel events (email_gate_*),
          // enabling a connected conversion funnel incl. the no-optin arm.
          ...(posthogDistinctId && { posthogDistinctId }),
          ...(gclid && { gclid }),
          // Authoritative no-optin flag. The purchase webhook + upsell + paid
          // paths read this off the session to tag AWeber and create the V2
          // account. Set once here so the whole funnel inherits it.
          ...(noemail && { noemail: "1" }),
          // 🔴 THE LOAD-BEARING COPY for recovery attribution too. Both upsell
          // paths inherit `src` by reading it back off THIS session, so a missing
          // key here silently un-attributes every upsell a recovered buyer takes.
          //
          // ABSENT (not empty-string) on a normal order, so "does src exist" stays
          // a clean test — same contract as the bump keys below.
          // 'retarget' rides the same key (normaliseSrc's closed set).
          ...(src && { src }),
          // Offer-page orders only (EMPTY on every other order): `rtfmt: 'offer'`, so
          // offer-page sales are identifiable. Upsells inherit it from here exactly as
          // they inherit `src`.
          ...retargetOfferMeta,
          // 🔴 THE LOAD-BEARING COPY. Mike's n8n filter reads
          // `body.data.object.metadata.*`, where data.object is the checkout
          // SESSION — so the bump keys must be in THIS block or he never sees
          // them. (They're mirrored onto the PaymentIntent above for parity, but
          // that copy is not what his flow reads.)
          ...bumpMetadata,
          // The order's language, for n8n's Stripe router: `locale: 'fr-FR'` sends a French
          // order to the French reading flow. ABSENT on English orders (localeMetadata), so
          // they route exactly as today.
          ...localeMetadata(),
        },
      });

      // Save Stripe session ID to database for upsell flow (upsert - creates if not exists)
      // This MUST complete before we return the URL to prevent race conditions.
      // No-email variant: no customer/email to key on here, so we skip — the
      // /api/upsell/user-data fallback creates the row from customer_details.email.
      if (hasEmail && customer) {
        try {
          await updateStripeData(
            email,
            {
              // Stripe Checkout path. The Payments.AI funnel writes its own row.
              paymentGateway: 'stripe',
              stripeSessionId: session.id,
              stripeCustomerId: customer.id,
              // MAIN OFFER ONLY — deliberately excludes the bump even on a bump
              // order, so the price test and /admin/price-test keep reading a
              // clean main-offer figure. The bump is recorded beside it.
              mainPurchaseAmount: priceAmount,
              // Only written on a main checkout for a lead in the bump arm; every
              // other order passes `undefined` here and drizzle omits the columns,
              // so nothing existing is touched. `bumpOffered` counts the offer
              // whether or not she took it — that's the take-rate denominator.
              ...(bumpWasOffered
                ? {
                    bumpOffered: true,
                    bumpPurchased: bumpApplied,
                    ...(bumpApplied
                      ? { bumpBucket, bumpAmountCents: bumpCentsResolved }
                      : {}),
                  }
                : {}),
            },
            {
              firstName,
              bucket,
            },
          );
          logger.info(`Saved Stripe session ${session.id} for ${email}`);
        } catch (dbError) {
          // Log but don't fail - the fallback in /api/upsell/user-data will handle this
          logger.error("Failed to save Stripe session to DB:", dbError);
        }
      }

      // Durable server-side Google Ads Begin-checkout conversion. Count="One"
      // so it auto-dedups with the client gtag IC fire per click. Ships dark
      // until SGTM_GADS_ENDPOINT is set; skips when there's no gclid.
      fireGoogleAdsConversion({
        step: "initiate_checkout",
        gclid,
        valueCents: checkoutTotalCents,
        email,
      }).catch(() => {
        /* logged inside */
      });

      return res.json({ url: session.url });
    } catch (error) {
      logger.error("Checkout error:", error);
      return res.status(500).json({ error: "Checkout failed" });
    }
  });

  // /fb-tarot arm assignment — BOTH tarot experiments, in one round trip. Called
  // before the opener is sent, because the arms decide the FIRST message of the chat.
  //
  //   `version`  B-vs-C (v1_tarot_version_bc_2026) — WHICH opener she gets.
  //   `method`   shadow-vs-natural (v1_tarot_shadow_2026) — which READ Version B
  //              delivers. Resolved from the ASSIGNED version, not the URL's, and
  //              only ever non-default when that resolves to 'b'.
  //
  // One endpoint rather than two because both are read at the same instant by the same
  // caller: a second round trip would let the two exposures land in different requests,
  // and a failure between them would count a visitor into one test and not the other.
  //
  // `v` is what the URL alone would have served (path /b -> b, /c -> c, else a) and
  // is returned unchanged whenever the experiment does not apply — so while the test
  // is draft this endpoint is a no-op that echoes its input, and the lander behaves
  // byte-identically to today. `method` defaults to "natural", which IS today's read,
  // for exactly the same reason.
  //
  // The exposure is logged HERE, in the same call that hands back the arm, so
  // "assigned" and "shown" are the same instant and the log can never claim an arm
  // the visitor did not see. That makes the denominator "everyone who reached the
  // chat" rather than "everyone who left an email" — which is the point, since the
  // two arms diverge at the opener, well before the email step. (Lander views are
  // deliberately NOT the denominator: the lander is identical in both arms, so
  // counting bounces there would only add noise to both sides.)
  //
  // hook/deck ride along because exposures are unique(key, subject_id) and written
  // exactly once — a lander not recorded now can never be back-filled, and without
  // it the per-ad-URL breakdown is permanently unanswerable.
  app.get("/api/tarot/version", async (req: Request, res: Response) => {
    try {
      const q = (name: string) => {
        const v = req.query[name];
        return typeof v === "string" && v.trim() ? v.trim().slice(0, 40) : undefined;
      };
      const raw = q("v");
      const fallback: TarotVersion = raw === "b" ? "b" : raw === "c" ? "c" : "a";
      const hook = q("hook");
      const deck = q("deck");

      // Version A never enters the test (it shows the reveal on the LANDER, a third
      // experience), so it needs no subject — and minting a cookie for it would add
      // visitors to the population who can never be assigned.
      if (fallback === "a") return res.json({ version: "a", method: "natural" });

      const visitorId = ensureVisitorId(req, res);
      const a = await resolveTarotVersion(visitorId, fallback, hook, deck);

      // PII-free: registry slugs and the anonymous cookie only. `facing`/`angle` are
      // the client's registry-derived labels, carried for parity with the gate's
      // exposure context so both tests break down the same way.
      const context = {
        funnel: "v1-tarot",
        hook: hook ?? null,
        deck: deck ?? null,
        facing: q("facing") ?? null,
        angle: q("angle") ?? null,
      };

      if (a.enrolled && a.variant) {
        await logExposure(V1_TAROT_VERSION_EXPERIMENT_KEY, visitorId, a.variant, "tarot_chat_opener", context);
      }

      // The method test rides on the version the visitor was ACTUALLY assigned, so a
      // visitor moved into C by the version test is never counted into a test whose
      // arms only exist on B.
      const m = await resolveTarotMethod(visitorId, a.version, hook, deck);
      if (m.enrolled && m.variant) {
        await logExposure(V1_TAROT_SHADOW_EXPERIMENT_KEY, visitorId, m.variant, "tarot_chat_opener", context);
      }

      return res.json({ version: a.version, method: m.method });
    } catch (error) {
      // Never fail the lander over an experiment. Falling back to the URL's own
      // version is exactly the draft/OFF behaviour, so an error here degrades to
      // "today's funnel" rather than to a broken page.
      logger.warn("tarot version assign failed (falling back to URL version):", error);
      const raw = typeof req.query.v === "string" ? req.query.v : "";
      return res.json({
        version: raw === "b" ? "b" : raw === "c" ? "c" : "a",
        method: "natural",
      });
    }
  });

  // /fb CHAT FLOW A vs B (v1_fb_chat_flow_2026) — which chat this /fb visitor gets.
  // Asked by the client at chat start, BEFORE the greeting, because B changes the step
  // right after her name. Same shape as /api/tarot/version: the exposure is logged in
  // the same call that hands back the arm, so "assigned" and "shown" are one instant.
  // Every failure path answers flow 'a', today's chat. The client only calls this on
  // plain /fb (no lane), and the experiment is also funnel-scoped to v1-fb.
  app.get("/api/fb/chat-flow", async (req: Request, res: Response) => {
    try {
      const visitorId = ensureVisitorId(req, res);
      // Each language enrols in its OWN experiment (fbChatFlowKeyForLocale): English →
      // the live English key, French → v1_fb_chat_flow_fr_2026, Mexican Spanish →
      // v1_fb_chat_flow_es_2026. The client only lets en / fr-FR / es-US / it-IT reach here
      // on /fb. Italian uses the English key (concluded, winner B ⇒ chat B, no exposure).
      const locale = requestLocale();
      const key = fbChatFlowKeyForLocale(locale);
      const a = await resolveFbChatFlow(visitorId, key);
      if (a.enrolled && a.variant) {
        // Tag the exposure with the belief lane (if any) so the results can split plain
        // /fb vs each lane (manifest / astrology / …). CLOSED CHECK via getLane: an
        // absent, unknown or forged ?lane= records no lane, so plain /fb stays `undefined`
        // and only a registered lane is ever written. Lanes are English-only.
        const laneId = locale === "en" && typeof req.query.lane === "string" ? req.query.lane : undefined;
        const lane = getLane(laneId);
        await logExposure(key, visitorId, a.variant, "fb_chat_opener", {
          funnel: "v1-fb",
          ...(lane && { lane: lane.id }),
          ...(locale !== "en" && { locale }),
        });
      }
      // /fb chat OPENER test (v1_fb_opener_2026): an English, non-lane chat-B visitor is
      // also assigned an opener, in this same call so it is logged before the greeting.
      // Any lane param at all (even an unknown one) sits out: the client gives a ?lane=
      // visit the lane's own opener. A failure here never costs her chat B.
      let opener: string | undefined;
      if (fbOpenerEligible({ flowB: a.b, locale, hasLane: req.query.lane !== undefined })) {
        try {
          const o = await resolveFbOpener(visitorId);
          if (o.enrolled && o.variant) {
            await logExposure(V1_FB_OPENER_EXPERIMENT_KEY, visitorId, o.variant, "fb_chat_opener", { funnel: "v1-fb" });
          }
          opener = o.opener ?? undefined;
        } catch (error) {
          logger.warn("fb opener assign failed (falling back to today's B opener):", error);
        }
      }
      return res.json({ flow: a.b ? "b" : "a", ...(opener && { opener }) });
    } catch (error) {
      logger.warn("fb chat-flow assign failed (falling back to flow a):", error);
      return res.json({ flow: "a" });
    }
  });

  // /fb UPSELL 1 COPY A vs B (v1_fb_u1_copy_2026) — which Upsell 1 script this /fb buyer
  // gets: today's (A) or "hook 6, the stone is a filter" (B). Asked by the client when the
  // Upsell 1 chat starts, BEFORE the first bubble. Same shape as /api/fb/chat-flow: the
  // exposure is logged in the same call that hands back the arm. Who is in is read off HER
  // ORDER ROW (session_id → conversations), never the client: /fb, no belief lane, Upsell 1
  // price exactly $47, a known topic (server/lib/fbU1Copy.ts). `candle` (B only) says she saw
  // the candle in /fb chat B, which picks one RITUAL line. Every failure path answers today's
  // copy. The client only calls this from /fb/welcome1 and gives up after 2s (then A).
  const fbU1CopyDeps: FbU1CopyDeps = {
    findOrder: (orderId) => getConversationByStripeSession(orderId),
    resolveArm: (email) => resolveFbU1Copy(email),
    sawCandle: (ids) => fbChatFlowShowedCandle(ids),
    logExposure: (subjectId, variant, context) =>
      logExposure(V1_FB_U1_COPY_EXPERIMENT_KEY, subjectId, variant, "upsell1_chat_start", context),
  };
  app.get("/api/fb/u1-copy", async (req: Request, res: Response) => {
    res.set("Cache-Control", "no-store");
    try {
      return res.json(await fbU1CopyForOrder(req.query.session_id, readVisitorId(req), fbU1CopyDeps));
    } catch (error) {
      logger.warn("fb u1-copy assign failed (falling back to today's copy):", error);
      return res.json(FB_U1_COPY_TODAY);
    }
  });

  // /fb UPSELL 2 COPY A vs B (v1_fb_u2_copy_2026) — which Upsell 2 script this /fb buyer
  // gets: today's (A) or "hook M, the magnet" (B). Asked by the client when the Upsell 2
  // chat starts, BEFORE the first bubble. Same shape as /api/fb/u1-copy: the exposure is
  // logged in the same call that hands back the arm, with the path (A bought Upsell 1, B
  // declined it), the topic and whether the candle line shows. Who is in is read off HER
  // ORDER ROW (session_id → conversations), never the client: /fb, no belief lane, a known
  // topic (server/lib/fbU2Copy.ts). `candle` (B only) says she saw the candle in /fb chat B,
  // which picks one RITUAL_INSTRUCTION line. Every failure path answers today's copy. The
  // client only calls this from /fb/welcome2 and gives up after 2s (then A).
  const fbU2CopyDeps: FbU2CopyDeps = {
    findOrder: (orderId) => getConversationByStripeSession(orderId),
    resolveArm: (email) => resolveFbU2Copy(email),
    sawCandle: (ids) => fbChatFlowShowedCandle(ids),
    logExposure: (subjectId, variant, context) =>
      logExposure(V1_FB_U2_COPY_EXPERIMENT_KEY, subjectId, variant, "upsell2_chat_start", { ...context }),
  };
  app.get("/api/fb/u2-copy", async (req: Request, res: Response) => {
    res.set("Cache-Control", "no-store");
    try {
      return res.json(await fbU2CopyForOrder(req.query.session_id, readVisitorId(req), fbU2CopyDeps));
    } catch (error) {
      logger.warn("fb u2-copy assign failed (falling back to today's copy):", error);
      return res.json(FB_U2_COPY_TODAY);
    }
  });

  // /fb UPSELL 2 STONE A/B/C (v1_fb_u2_stone_2026) — which bracelet this /fb buyer's Upsell 2
  // sells: today's eight-stone Manifestation Bracelet (A), clear crackle quartz (B) or rose
  // quartz (C). Built like /api/fb/u2-copy: asked by the client when the Upsell 2 chat starts,
  // BEFORE the first bubble; the exposure is logged in the same call with the path, topic,
  // candle and bracelet. Who is in is read off HER ORDER ROW (server/lib/fbU2Stone.ts reuses
  // the copy test's eligibility). `candle` (rose only) picks RITUAL_INSTRUCTION bubble 1.
  // Every failure path answers manifestation. ⛔ The page asks this OR /api/fb/u2-copy, never both.
  const fbU2StoneDeps: FbU2StoneDeps = {
    findOrder: (orderId) => getConversationByStripeSession(orderId),
    resolveArm: (email) => resolveFbU2Stone(email),
    sawCandle: (ids) => fbChatFlowShowedCandle(ids),
    logExposure: (subjectId, variant, context) =>
      logExposure(V1_FB_U2_STONE_EXPERIMENT_KEY, subjectId, variant, "upsell2_chat_start", { ...context }),
  };
  app.get("/api/fb/u2-stone", async (req: Request, res: Response) => {
    res.set("Cache-Control", "no-store");
    try {
      return res.json(await fbU2StoneForOrder(req.query.session_id, readVisitorId(req), fbU2StoneDeps));
    } catch (error) {
      logger.warn("fb u2-stone assign failed (falling back to manifestation):", error);
      return res.json(FB_U2_STONE_MANIFESTATION);
    }
  });

  // HOME (base V1) chat-flow A/B (v1_home_chat_flow_2026). Same shape as /api/fb/chat-flow
  // but its OWN experiment key, so the two tests never share an exposure row. No lane
  // handling — the base funnel has no belief lanes. The exposure is logged in the same call
  // that hands back the arm, so "assigned" and "shown" are one instant. Every failure path
  // answers flow 'a', today's chat. The client only calls this from the base V1 funnel
  // (getPostHogFunnel() === 'v1'), and the experiment is also funnel-scoped to 'v1-home'.
  app.get("/api/home/chat-flow", async (req: Request, res: Response) => {
    try {
      const visitorId = ensureVisitorId(req, res);
      const a = await resolveHomeChatFlow(visitorId);
      if (a.enrolled && a.variant) {
        await logExposure(V1_HOME_CHAT_FLOW_EXPERIMENT_KEY, visitorId, a.variant, "home_chat_opener", {
          funnel: V1_HOME_FUNNEL_SCOPE,
        });
      }
      return res.json({ flow: a.b ? "b" : "a" });
    } catch (error) {
      logger.warn("home chat-flow assign failed (falling back to flow a):", error);
      return res.json({ flow: "a" });
    }
  });

  // Lead capture endpoint - saves to Supabase and AWeber
  app.post("/api/lead", async (req: Request, res: Response) => {
    try {
      const { email, firstName, bucket, location, timeOfDay, trackdeskClickId, fbp, fbc } = req.body;
      const funnel: FunnelId = parseFunnel(req.body?.funnel);
      const gclid =
        typeof req.body?.gclid === "string" ? req.body.gclid.slice(0, 200) : undefined;
      // fb-palm ad sign (thumb / hand-size / finger-shape / …). Only used to scope
      // the price variant pool; normalized + validated in priceVariant.normalizeSign.
      const palmSign =
        typeof req.body?.sign === "string" ? req.body.sign.slice(0, 40) : undefined;
      // fb-palm ad hook (soulmate-timing / already-met / love-again / …). Recorded
      // on the ORDER-BUMP exposure only, so that test breaks down per hook the way
      // it breaks down per sign — one sign carries several hooks, and the exposure
      // row is written once per subject with no back-fill. Gated on the funnel for
      // the same reason `tarotLander` is: the param is tab-scoped and would
      // otherwise mislabel a later non-palm lead. Deliberately NOT fed into pricing
      // or assignment — a label only, so length-capping is validation enough (a
      // 3rd hook roster on the server is exactly the drift this codebase avoids).
      const palmHook =
        funnel === "v1-palm" && typeof req.body?.hook === "string"
          ? req.body.hook.trim().slice(0, 40) || undefined
          : undefined;
      // /fb-tarot lander identity (deck + hook, plus the facing/angle the client
      // already derived from the registry). Recorded on the commitment-gate exposure
      // so the tarot landers break down the way the palm signs do. Deliberately NOT
      // `sign`: that feeds the palm price pool. Untrusted input, so each is just
      // normalized + length-capped here — they are labels for a diagnostic table and
      // never select a price, so an unrecognized value can only mislabel its own row.
      const str40 = (v: unknown) =>
        typeof v === "string" && v.trim() ? v.trim().slice(0, 40) : undefined;
      const tarotLander =
        funnel === "v1-tarot"
          ? {
              deck: str40(req.body?.tarotDeck),
              hook: str40(req.body?.tarotHook),
              facing: str40(req.body?.tarotFacing),
              angle: str40(req.body?.tarotAngle),
            }
          : undefined;
      // /fb-read device (tea / dream / …). Gated on the funnel for the same reason
      // `tarotLander` is: the param is tab-scoped and would otherwise mislabel a
      // later non-read lead. A LABEL ONLY — it selects no price, no list and no
      // reading, so normalising + length-capping is validation enough; an
      // unrecognised value can only mislabel its own AWeber tag.
      // /fb-read lander identity (device + ad hook). `device` also drives the
      // AWeber tag below; BOTH are recorded on the gate + bump exposures, which is
      // the /fb-read counterpart of `tarotLander` and is subject to the same
      // one-shot rule — anything not written at assignment can never be added.
      const readDevice = funnel === "v1-read" ? str40(req.body?.readDevice) : undefined;
      const readHook = funnel === "v1-read" ? str40(req.body?.readHook) : undefined;
      const readLander =
        readDevice || readHook ? { device: readDevice, hook: readHook } : undefined;
      // Belief lane (/fb?lane=<id>). Lanes live inside funnel v1-fb only (decision D4),
      // so the funnel gate comes first, then the registry: an unknown id is no lane.
      // Drives two ADDITIVE records — the `lane-<id>` AWeber tag and conversations.lane
      // — and selects nothing else: no price, no list, no experiment arm.
      const lane = funnel === "v1-fb" ? getLane(req.body?.lane) : undefined;

      logger.info("Lead captured:", { email, firstName, bucket, funnel, sign: palmSign ?? null, lane: lane?.id ?? null });

      // Server-side fallback if frontend didn't resolve location
      const resolvedLocation = location || await resolveLocationFromIP(req);

      // Save to database.
      //
      // `abVisitorId` carries the anonymous cookie this lead arrived on, so a
      // LANDER-time experiment (the /fb-tarot version test) can reach the purchase
      // it eventually produced — its exposure is keyed on the visitor, and the
      // purchase on the email, with nothing else joining them. READ, never minted:
      // a lead with no cookie simply records none. First write wins in
      // saveConversation, so a returning buyer is never moved between visitors.
      // The id is the recovery link's only secret — a random UUID is precisely
      // what stops someone editing the URL and reading other people's private
      // readings. saveConversation upserts on email (newest row per email), so
      // re-opting in returns the SAME id and rewrites the same link rather than
      // minting a second one.
      const conversationId = await saveConversation({
        email,
        firstName,
        bucket,
        location: resolvedLocation || null,
        timeOfDay: timeOfDay || null,
        abVisitorId: readVisitorId(req) ?? undefined,
        // First non-null write wins (see saveConversation), like abVisitorId.
        ...(lane ? { lane: lane.id } : {}),
      });

      // V1 price split test — assign a variant on first lead capture, idempotent
      // on subsequent calls (same email always gets the same price). Funnel-scoped:
      // /fb traffic only sees FB variants, other traffic only sees null-funnel ones.
      //
      // `sign` additionally scopes fb-palm variants that declare `signs` — that's
      // what keeps the $55/$35 sliding close on the THUMB ads only (Joel, 7/14:
      // "the test should go on to thumb"). Untrusted, so it's just normalized here;
      // it can only ever move a palm visitor between two legitimate configured arms,
      // and an unrecognized value simply falls through to the unscoped control.
      const assigned = await assignVariantIfMissing(
        email, funnel, palmSign, tarotLander, palmHook, readLander,
      );

      // Add to AWeber email list (non-blocking). Per-lander FREE list when the
      // funnel's AWEBER_LIST_ID_* env is set, else the shared AWEBER_LIST_ID.
      //
      // `resume_url` rides along on the same write so the recovery sequence can
      // link her back to her own unfinished reading. Deliberately NOT carrying
      // her email (the UUID is what keeps other people's readings private), her
      // price (a written commitment that could contradict her locked variant),
      // or her name (AWeber already has it).
      const resumeUrl = buildResumeUrl(funnel, conversationId, requestLocale(), tarotLander);
      // WHICH LIST THIS LEAD LANDED ON. Nothing recorded this until 2026-08-21, which
      // is why the money cutover could only be confirmed by watching a live walk and
      // then reading AWeber by hand. With two lander families now diverging from the
      // per-funnel default, a cutover is verifiable from the logs alone: resolve the id
      // once, log it, pass the same value on. `default` means no split and no
      // per-funnel override matched — the shared AWEBER_LIST_ID.
      // aweberLeadListId already sends a translated lead to her language's own free list
      // (AWEBER_LIST_ID_ES / _FRNCH) when that env var is set (Mayur, 2026-12-03).
      const leadListId = aweberLeadListId(funnel, bucket, tarotLander?.hook);
      logger.info("Lead list resolved:", {
        funnel,
        bucket: bucket ?? null,
        tarotHook: tarotLander?.hook ?? null,
        listId: leadListId ?? "default",
      });
      addSubscriberToList({
        email,
        name: firstName,
        listId: leadListId,
        // Base tags, plus the /fb-read DEVICE as its OWN tag. Deliberately not a
        // suffix on `seer-within-read`: the free list is keyed on the FUNNEL
        // (AWEBER_LIST_ID_READ), so carrying the device as a separate tag means a
        // future device needs no new list and no AWeber dashboard setup — AWeber
        // creates tag values on the fly and merges them under update_existing.
        tags: [
          ...fbifyAweberTags([bucket || "website", "seer-within"], funnel),
          ...(readDevice ? [`read-${readDevice}`] : []),
          // The belief lane as its own additive tag, same reasoning as the device tag:
          // the list stays the funnel's, so a new lane needs no AWeber setup.
          ...(lane ? [laneAweberTag(lane.id)] : []),
        ],
        // Omitted entirely when we have no link — never `custom_fields: {}`,
        // which AWeber reads as "clear every custom field" on an
        // update_existing write.
        customFields: resumeUrl ? { resume_url: resumeUrl } : undefined,
      })
        .then((result) => {
          if (result.success) {
            logger.info(`AWeber: Added ${email} to list`);
          } else {
            logger.warn(`AWeber: Failed to add ${email}:`, result.error);
          }
        })
        .catch((err) => {
          logger.warn("AWeber error (non-blocking):", err);
        });

      // Mirror the lead into the Resend audience, tagged by lander for
      // segmentation/Broadcasts (non-blocking). No-ops cleanly unless
      // RESEND_API_KEY + RESEND_AUDIENCE_ID are set. Does NOT affect the
      // transactional drip emails, which keep sending as before.
      addContactToResendAudience({
        email,
        firstName,
        lander: landerLabel(funnel),
      }).catch((err) => {
        logger.warn("Resend audience error (non-blocking):", err);
      });

      // Add to Kit alongside AWeber (non-blocking). Tagged by funnel so Kit's
      // per-tag subscriber counts answer "how many leads from which funnel".
      // No-ops cleanly if KIT_API_KEY / KIT_FORM_ID aren't set.
      addLeadToKit({
        email,
        firstName,
        tags: [kitFunnelTag(funnel)],
      })
        .then((result) => {
          if (result.success) {
            logger.info(`Kit: Added ${email} to form`);
          } else {
            logger.warn(`Kit: Failed to add ${email}:`, result.error);
          }
        })
        .catch((err) => {
          logger.warn("Kit error (non-blocking):", err);
        });

      // Report Lead conversion to Trackdesk (non-blocking)
      if (trackdeskClickId && email) {
        reportTrackdeskConversion({
          clickId: trackdeskClickId,
          conversionType: "lead",
          externalId: email,
          customerId: email,
        }).catch((err) => {
          logger.warn("Trackdesk lead error (non-blocking):", err);
        });
      }

      // Report Lead event to Facebook (server-side, non-blocking). Mirrors
      // the client-side trackLead() fire — both use the same deterministic
      // event_id (lead_${sha256(email).slice(0,16)}) so FB dedupes them as
      // one event. Survives tab-close / adblock cases where /api/fb-event
      // would otherwise be missed.
      if (email) {
        const forwarded = req.headers["x-forwarded-for"];
        const clientIpAddress =
          typeof forwarded === "string"
            ? forwarded.split(",")[0]?.trim()
            : req.socket.remoteAddress || undefined;
        fireLeadEvent({
          email,
          firstName,
          funnel,
          userAgent: req.headers["user-agent"] as string | undefined,
          clientIpAddress,
          fbc,
          fbp,
        }).catch((err) => {
          logger.warn("FB Lead event error (non-blocking):", err);
        });
      }

      // Durable server-side Google Ads Lead conversion. Count="One" so it
      // auto-dedups with the client gtag Lead fire per click. Ships dark until
      // SGTM_GADS_ENDPOINT is set; skips when there's no gclid to attribute.
      fireGoogleAdsConversion({ step: "lead", gclid, email }).catch(() => {
        /* logged inside */
      });

      return res.json({
        success: true,
        priceVariant: assigned?.variant ?? null,
        priceDollars: assigned ? Math.round(assigned.priceCents / 100) : null,
        downsellDollars: assigned ? Math.round(assigned.downsellCents / 100) : null,
        // fb-palm commitment-gate arm (UI only). Comes from the experiment
        // framework, NOT the price variant — false unless that test is running
        // and this lead bucketed into the gated arm.
        commitmentGate: assigned?.commitmentGate === true,
        // Order-bump arm (UI only). Same story as commitmentGate: it comes from
        // the experiment framework, so it's false unless that test is running and
        // this lead bucketed into the bump arm. The client uses it purely to
        // decide whether to show the extra turn — /api/checkout re-resolves it
        // server-side before adding the line item, so a tampered client can never
        // charge itself a bump.
        orderBump: assigned?.orderBump === true,
        // Which COPY arm that extra turn renders. Sent alongside the boolean
        // rather than folded into it because they answer different questions —
        // "is she offered a bump at all" vs "in which words". Absent/unknown ⇒
        // control, so a client running older code still renders today's copy.
        bumpCopy: assigned?.bumpCopy ?? 'control',
        // What the DOWNSELL bump will cost her (v1_downsell_bump_price_2026). The
        // offer card reads this; /api/checkout re-resolves the same arm to price the
        // Stripe line. Sending it is what stops the card showing $9.77 while arm A
        // charges $12.77 — the card had NO source for this value at all until now.
        //
        // ABSENT unless an arm applied, so while the test is draft this response is
        // byte-identical to today's and the client falls back to the $9.77 default
        // exactly as it does now. Advisory to the client only: the charge is always
        // the server's own re-resolution, never this number coming back.
        ...(assigned?.bumpCentsDownsell != null
          ? { bumpCentsDownsell: assigned.bumpCentsDownsell }
          : {}),
        // Close-depth arm (v1_close_depth_2026) — chat COPY only: which bubbles the
        // pitch sends. Emitted ONLY when the arm is 'deep', so while the experiment
        // is draft/paused this response is byte-identical to today's, key for key.
        // Nothing re-resolves it server-side (unlike orderBump/bumpCopy, which the
        // checkout must agree with) because no money depends on it.
        ...(assigned?.closeDepth === 'deep' ? { closeDepth: 'deep' } : {}),
      });
    } catch (error) {
      logger.error("Lead capture error:", error);
      return res.status(500).json({ error: "Failed to capture lead" });
    }
  });

  // Save conversation progress endpoint
  app.post("/api/save-progress", async (req: Request, res: Response) => {
    try {
      const { userData, conversationState, messages } = req.body;

      if (!userData.email) {
        return res.status(400).json({ error: "Email required" });
      }

      // Server-side fallback if frontend didn't resolve location
      const resolvedLocation = userData.location || await resolveLocationFromIP(req);

      await saveConversation({
        email: userData.email,
        firstName: userData.firstName,
        location: resolvedLocation,
        timeOfDay: userData.timeOfDay,
        bucket: userData.bucket,
        subBucket: userData.subBucket,
        personName: userData.personName,
        concern: userData.concern,
        vision: userData.desires,
        deeperResponse: userData.deeperResponse,
        emotionalResponse: userData.emotionalResponse,
        blockSource: userData.blockSource,
        commitmentResponse: userData.commitmentResponse,
        objectionCount: userData.objectionCount,
        conversationState: conversationState,
        messages: JSON.stringify(messages),
      });

      // Tier 1 funnel migration: auto-create V2 account and send personalized
      // email when user reaches DEEPENING_2 or beyond (non-blocking)
      if (conversationState && isTier1State(conversationState) && userData.email) {
        migrateAndEmailFunnelUser({
          email: userData.email,
          locale: requestLocale(),
          firstName: userData.firstName,
          bucket: userData.bucket,
          subBucket: userData.subBucket,
          concern: userData.concern,
          deeperResponse: userData.deeperResponse,
          vision: userData.desires,
          emotionalResponse: userData.emotionalResponse,
          blockSource: userData.blockSource,
          personName: userData.personName,
          location: resolvedLocation,
          timeOfDay: userData.timeOfDay,
        }).catch((err) => {
          logger.error('Funnel migration background error', { error: err?.message });
        });
      }

      return res.json({ success: true });
    } catch (error) {
      logger.error("Save progress error:", error);
      return res.status(500).json({ error: "Failed to save progress" });
    }
  });

  // Get conversation by email (for cross-device restore)
  app.get("/api/conversation/:email", async (req: Request, res: Response) => {
    try {
      const email = Array.isArray(req.params.email)
        ? req.params.email[0]
        : req.params.email;
      const conversation = await getConversationByEmail(email);

      if (!conversation) {
        return res.status(404).json({ error: "Not found" });
      }

      return res.json({
        userData: {
          firstName: conversation.firstName,
          email: conversation.email,
          bucket: conversation.bucket,
          subBucket: conversation.subBucket,
          personName: conversation.personName,
          concern: conversation.concern,
          desires: conversation.vision,
          location: conversation.location,
          timeOfDay: conversation.timeOfDay,
          objectionCount: conversation.objectionCount || 0,
        },
        conversationState: conversation.conversationState,
        messages: conversation.messages
          ? JSON.parse(conversation.messages)
          : [],
      });
    } catch (error) {
      logger.error("Get conversation error:", error);
      return res.status(500).json({ error: "Failed to get conversation" });
    }
  });

  // Resume a V1 funnel conversation from an emailed recovery link.
  //
  // Keyed on the conversation's own random UUID rather than the email, so the
  // link can't be used to enumerate other readers (see /api/conversation/:email).
  // Returns everything the client needs to rebuild the session, INCLUDING the
  // assigned price variant — a resumed reader must keep the price they were
  // originally assigned, otherwise the pitch renders the stale default while
  // Stripe charges the real variant.
  app.get("/api/conversation/resume/:id", async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
        return res.status(400).json({ error: "Bad link" });
      }

      const conversation = await getConversationById(id);
      if (!conversation || !conversation.conversationState) {
        return res.status(404).json({ error: "Not found" });
      }

      // Already bought — nothing to resume; never drop a paying customer back
      // into a pitch. Deliberately NOT `conversation.purchased`, which is set
      // optimistically at checkout-start and stays true for people who never
      // paid — see conversationWasPaid for why and what it checks instead.
      //
      // `reason` is the machine-readable half: BOTH terminal cases are 410, and
      // the client sends a buyer to the thank-you page while an expired link just
      // starts a fresh reading. Matching on the human `error` string would put a
      // wording change one edit away from restarting a paying customer's funnel.
      if (await conversationWasPaid(conversation)) {
        return res
          .status(410)
          .json({ error: "Already purchased", reason: "purchased" });
      }

      const ageDays =
        (Date.now() - new Date(conversation.createdAt).getTime()) / 86_400_000;
      if (ageDays > RESUME_LINK_EXPIRY_DAYS) {
        return res.status(410).json({ error: "Link expired", reason: "expired" });
      }

      // Which funnel she is resuming ON, passed by the client from its own path
      // (client/src/lib/funnel.ts → currentFunnel). Required, not decorative:
      // `conversations` has no funnel column, and BOTH V1 UI tests are
      // funnel-scoped, so without it every resumed reader falls out of scope and
      // silently loses the arm she was assigned.
      const resumeFunnel =
        typeof req.query.funnel === "string" ? req.query.funnel.slice(0, 40) : undefined;

      // The two UI arms she was assigned at lead capture — the commitment gate and
      // the order bump. Without these the recovery link renders the plain purchase
      // CTA and jumps straight to Stripe, so a returning reader in either arm sees
      // neither, while still sitting in that arm's denominator.
      //
      // 🔴 RESOLVED DIRECTLY, NEVER VIA assignVariantIfMissing. That function returns
      // these same three fields and is therefore the tempting one-liner — but it also
      // RE-DRAWS the price when a stored variant is no longer servable on this funnel
      // (see storedVariantIsServable, priceVariant.ts). On a resumed session that
      // would re-price her the moment a new price test starts: chat would quote the
      // stored price returned below while Stripe charged the freshly drawn one. Her
      // price must come off her row and nothing else.
      //
      // Not a re-roll either. Both resolvers bucket on the hashed email, so they
      // return the SAME arm she was assigned at lead capture — the same arm
      // /api/checkout independently re-resolves before it bills the bump line, by
      // the same call. And logExposure is onConflictDoNothing per (key, subject),
      // so resuming never adds a second row to the denominator.
      //
      // ⏰ THE ONE GAP: bucketing is stable, but the bucket→variant MAP moves with
      // the experiment's weights, so a weight edit landing BETWEEN her opt-in and
      // her click would show her the arm her exposure row does not record. The fix
      // is scope.freezeAssignment, which pins her to that row — see
      // docs/experiment-freeze-by-default.md. Not a live problem today: recovery
      // links only exist for leads captured since 2026-08-13 (9b596b7), so every
      // resumable exposure is newer than every running test's last weight change.
      const resumeSign = conversation.email
        ? await exposureSign(
            [PALM_GATE_EXPERIMENT_KEY, V1_BUMP_EXPERIMENT_KEY],
            hashEmail(conversation.email),
          )
        : null;
      const [palmGate, bumpArm, downsellBumpArm] = await Promise.all([
        resolvePalmGate(conversation.email, resumeFunnel, resumeSign),
        resolveV1Bump(conversation.email, resumeFunnel, resumeSign),
        // Resolved on resume for the same reason the two above are: a restored
        // session that dropped this field would draw the offer card at the $9.77
        // default while /api/checkout still charged her assigned arm. Pure read —
        // it enrols nobody and writes nothing.
        resolveV1DownsellBumpPrice(conversation.email, resumeFunnel),
      ]);

      return res.json({
        userData: {
          firstName: conversation.firstName,
          email: conversation.email,
          bucket: conversation.bucket,
          subBucket: conversation.subBucket,
          personName: conversation.personName,
          concern: conversation.concern,
          desires: conversation.vision,
          location: conversation.location,
          timeOfDay: conversation.timeOfDay,
          objectionCount: conversation.objectionCount || 0,
          // Keep them locked to the price they were assigned at lead capture.
          priceVariantId: conversation.priceVariant ?? undefined,
          priceDollars: conversation.priceAmountCents
            ? conversation.priceAmountCents / 100
            : undefined,
          downsellDollars: conversation.downsellAmountCents
            ? conversation.downsellAmountCents / 100
            : undefined,
          // Same shape /api/lead returns at email capture, so the client merges
          // them with the identical validation. Only ever true — absent means the
          // plain CTA straight to Stripe, i.e. today's behaviour.
          commitmentGate: palmGate.gate === true,
          orderBump: bumpArm.bump === true,
          bumpCopy: bumpArm.copy ?? "control",
          // Absent unless an arm applied ⇒ draft/OFF restores exactly as before.
          ...(downsellBumpArm.cents != null
            ? { bumpCentsDownsell: downsellBumpArm.cents }
            : {}),
        },
        conversationState: conversation.conversationState,
        messages: conversation.messages ? JSON.parse(conversation.messages) : [],
      });
    } catch (error) {
      logger.error("Resume conversation error:", error);
      return res.status(500).json({ error: "Failed to resume conversation" });
    }
  });

  // ============================================
  // UPSELL ROUTES
  // ============================================

  // Get user data for upsell page by session ID (marks upsell offered)
  // Add a paid Stripe buyer to the AWeber paid list (non-blocking, never throws).
  // Moved here UNCHANGED from /api/upsell/user-data so the SMS in-between page
  // (/api/upsell/prep, below) can run the very same write for a buyer who stops
  // there and never opens Upsell 1. Running it twice for one order is harmless:
  // the AWeber write is update_existing:true with the same email + tags, exactly
  // what already happens every time a buyer refreshes Upsell 1.
  //
  // savePhone: Upsell 1 also saves the checkout phone onto the order row. The
  // in-between page passes false — it makes NO database writes of its own.
  function addStripeBuyerToPaidList(
    sessionId: string,
    person: { email: string; firstName?: string | null; bucket?: string | null },
    opts: { savePhone: boolean },
  ): void {
    if (!stripe) return;
    stripe.checkout.sessions
      .retrieve(sessionId, { expand: ["payment_intent"] })
      .then((session) => {
        // Same cache warm as the user-data fallback (retarget orders, 2026-10-16).
        // Never throws, so the AWeber write below runs exactly as before.
        rememberRetargetSession(session);
        if (
          session.payment_status === "paid" &&
          session.payment_intent
        ) {
          const paymentIntentId =
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : session.payment_intent.id;

          const purchaseType = session.metadata?.type || "main";
          const sessionFunnel: FunnelId =
            parseFunnel(session.metadata?.funnel);

          const purchaseTypeTag =
            purchaseType === "downsell" ? "downsell" : "initial-purchase";
          const paidTags = [
            person.bucket || "seer-within",
            "paid",
            purchaseTypeTag,
          ];
          // Append (not replace) a funnel-suffixed marker for ad-funnel
          // buyers so existing AWeber automations matching the unsuffixed
          // tag keep firing while we gain a separate count per ad funnel.
          if (isFbFunnel(sessionFunnel)) {
            paidTags.push(`${purchaseTypeTag}${fbTagSuffix(sessionFunnel)}`);
          }
          // No-optin buyers get a `noemail` tag so they're identifiable on
          // the paid list. Read off the session metadata set at checkout.
          if (session.metadata?.noemail === "1") {
            paidTags.push("noemail");
          }
          // Belief-lane buyers keep their lane tag on the paid list too. Read off
          // the session metadata set at checkout, re-checked against the registry.
          const paidLane = getLane(session.metadata?.lane);
          if (paidLane) {
            paidTags.push(laneAweberTag(paidLane.id));
          }

          // Checkout phone (every V1 reading funnel — see checkoutPhone.ts). Also
          // saved to the row here, not only by the webhook, because the
          // no-email fallback in user-data creates the row AFTER the webhook ran.
          const phone = session.customer_details?.phone || undefined;
          if (phone && opts.savePhone) {
            savePhoneForSession(sessionId, phone).catch((err) =>
              logger.warn("savePhoneForSession error (non-blocking):", err),
            );
          }

          addPaidSubscriber({
            email: person.email,
            name: person.firstName || undefined,
            stripeOrderId: paymentIntentId,
            tags: fbifyAweberTags(paidTags, sessionFunnel),
            phone,
          })
            .then((result) => {
              if (result.success) {
                logger.info(
                  `AWeber Paid: Added ${person.email} to paid list (${purchaseType})`,
                );
              } else {
                logger.warn(
                  `AWeber Paid: Failed to add ${person.email}:`,
                  result.error,
                );
              }
            })
            .catch((err) => {
              logger.warn("AWeber paid list error (non-blocking):", err);
            });
        }
      })
      .catch((err) => {
        logger.warn("Stripe session retrieve error (non-blocking):", err);
      });
  }

  app.get("/api/upsell/user-data", async (req: Request, res: Response) => {
    try {
      const sessionId = req.query.session_id as string;

      if (!sessionId) {
        return res.status(400).json({ error: "Missing session_id" });
      }

      // Fetch from database by stripe session ID
      let conversation = await getConversationByStripeSession(sessionId);

      // FALLBACK: If not found in database, fetch directly from Stripe and create the record
      // This handles race conditions where the redirect is faster than the database write
      // (Payments.AI orders — `txn_…` — are written BEFORE the redirect, and are not
      // Stripe objects, so this never applies to them.)
      if (!conversation && stripe && !isPaiOrderId(sessionId)) {
        logger.info(`Session ${sessionId} not in DB, fetching from Stripe...`);

        try {
          const stripeSession = await stripe.checkout.sessions.retrieve(
            sessionId,
            {
              expand: ["customer", "payment_intent"],
            },
          );

          // Retarget orders (2026-10-16): remember this session's src so /welcome2 and
          // the thank-you page need no Stripe call of their own. A cache write only —
          // never throws, changes nothing on this page.
          rememberRetargetSession(stripeSession);

          // Only proceed if payment was successful
          if (stripeSession.payment_status === "paid") {
            // customer_details.email is the address Stripe Checkout collects on
            // its hosted page — the only place a no-email (`?noemail=1`) buyer's
            // email exists, since the chat never captured it and checkout sent
            // none. Reading it here lets the upsell recover/personalize instead
            // of 404-ing. (customer_email/metadata.email stay first for the
            // normal email flow, where they're already populated.)
            const email =
              stripeSession.customer_details?.email ||
              stripeSession.customer_email ||
              stripeSession.metadata?.email;
            const firstName = stripeSession.metadata?.firstName || "Friend";
            const bucket = stripeSession.metadata?.bucket;
            const customerId =
              typeof stripeSession.customer === "string"
                ? stripeSession.customer
                : stripeSession.customer?.id;

            if (email) {
              // Create the missing database record with all Stripe data
              await updateStripeData(
                email,
                {
                  // Stripe fallback/recovery path — always Stripe by construction.
                  paymentGateway: 'stripe',
                  stripeSessionId: sessionId,
                  stripeCustomerId: customerId || "",
                  mainPurchaseAmount: stripeSession.amount_total || 3500,
                },
                {
                  firstName,
                  bucket,
                },
              );

              logger.info(
                `Created DB record for ${email} from Stripe fallback`,
              );

              // Now fetch the freshly created record
              conversation = await getConversationByStripeSession(sessionId);
            }
          } else {
            logger.warn(
              `Stripe session ${sessionId} not paid: ${stripeSession.payment_status}`,
            );
          }
        } catch (stripeErr) {
          logger.error("Stripe fallback error:", stripeErr);
        }
      }

      if (!conversation) {
        return res.status(404).json({ error: "Order not found" });
      }

      // Mark upsell as offered
      await markUpsellOffered(sessionId);

      // Add to AWeber paid list with Stripe order ID (non-blocking)
      // A Payments.AI order was put on the paid list when its charge was approved
      // (server/lib/paiLive.ts) — there is no Stripe session to read here.
      if (stripe && conversation.email && !isPaiOrderId(sessionId)) {
        addStripeBuyerToPaidList(
          sessionId,
          {
            email: conversation.email,
            firstName: conversation.firstName,
            bucket: conversation.bucket,
          },
          { savePhone: true },
        );
      }

      return res.json({
        firstName: conversation.firstName,
        email: conversation.email,
        bucket: conversation.bucket,
        personName: conversation.personName,
        stripeCustomerId: conversation.stripeCustomerId,
        mainPurchaseAmount: conversation.mainPurchaseAmount || 3500,
        // Order-bump amount, so the client's Purchase pixel can report the TRUE
        // order total. mainPurchaseAmount is deliberately the main offer alone,
        // but the server-side CAPI fire uses Stripe's amount_total (main + bump)
        // — without this the two sides of the SAME deduped Purchase event would
        // disagree ($35 vs $47.77) on every bump order. 0 when there was no bump.
        bumpAmountCents: conversation.bumpAmountCents ?? 0,
        // Upsell 1 price for this conversation's variant (price split test).
        // Falls back to 4700 for pre-test conversations.
        upsell1PriceCents: conversation.upsell1AmountCents ?? 4700,
      });
    } catch (error) {
      logger.error("Get upsell user data error:", error);
      return res.status(500).json({ error: "Failed to get user data" });
    }
  });

  // SMS in-between page (Joel, 25 Nov 2026 call): after a paid Stripe checkout on a
  // funnel where the SMS opt-in is switched on, the buyer lands on
  // <funnel>/preparing BEFORE Upsell 1, instead of seeing the box on top of the
  // upsell chat. This is that page's ONE data call.
  //
  // What it does — and deliberately does NOT do:
  //  - READS the Stripe session + her order row (never writes the DB: no order-row
  //    creation, no "upsell offered" stamp, no phone save — those stay on Upsell 1,
  //    so the Upsell 1 price test still counts only women who really saw it).
  //  - Returns her email + main amount + bump amount, so the page can fire the
  //    main Purchase events (same values Upsell 1 would use; same once-only guards).
  //  - Puts her on the AWeber paid list (the same write Upsell 1 makes), so a
  //    buyer who stops here still lands on it.
  // Anything not eligible ⇒ { ok: false } and the page goes straight to Upsell 1.
  const PREP_SESSION_ID_RE = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;
  app.get("/api/upsell/prep", async (req: Request, res: Response) => {
    try {
      const sessionId = req.query.session_id;
      // Payments.AI order (txn_…, Lewis 26 Nov 2026): read-only from our own order
      // records. NO AWeber call here — fulfilMain already put her on the paid list
      // at payment time, before she was redirected to this page.
      if (isPaiOrderId(sessionId)) {
        const order = await paiPaidOrderForSmsPage(sessionId);
        if (!order || !showsPostPurchaseSmsOptIn(order.funnel, undefined)) return res.json({ ok: false });
        return res.json({
          ok: true,
          email: order.email,
          mainPurchaseAmount: order.mainPurchaseAmount,
          bumpAmountCents: order.bumpAmountCents,
        });
      }
      if (typeof sessionId !== "string" || !PREP_SESSION_ID_RE.test(sessionId) || !stripe) {
        return res.json({ ok: false });
      }
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.payment_status !== "paid") return res.json({ ok: false });
      const metaFunnel = funnelDefForParam(session.metadata?.funnel)?.param;
      const metaDevice = isReadDevice(session.metadata?.readDevice)
        ? session.metadata?.readDevice
        : undefined;
      if (!showsPostPurchaseSmsOptIn(metaFunnel, metaDevice)) return res.json({ ok: false });

      // Read-only. Missing when the payment webhook hasn't written the row yet
      // (or a no-email buyer) — then the Stripe session is the source.
      const conversation = await getConversationByStripeSession(sessionId);

      const email =
        conversation?.email ||
        session.customer_details?.email ||
        session.customer_email ||
        session.metadata?.email ||
        null;

      let mainPurchaseAmount: number;
      let bumpAmountCents: number;
      if (conversation) {
        // Exactly what /api/upsell/user-data returns for the same order.
        mainPurchaseAmount = conversation.mainPurchaseAmount || 3500;
        bumpAmountCents = conversation.bumpAmountCents ?? 0;
      } else {
        const bump = Number(session.metadata?.bumpAmount);
        bumpAmountCents = Number.isFinite(bump) && bump > 0 ? bump : 0;
        // amount_total = main + bump on the one checkout session.
        const total = session.amount_total ?? 0;
        mainPurchaseAmount = total > bumpAmountCents ? total - bumpAmountCents : 3500;
      }

      if (email) {
        addStripeBuyerToPaidList(
          sessionId,
          {
            email,
            firstName: conversation?.firstName ?? session.metadata?.firstName ?? null,
            bucket: conversation?.bucket ?? session.metadata?.bucket ?? null,
          },
          { savePhone: false },
        );
      }

      return res.json({ ok: true, email, mainPurchaseAmount, bumpAmountCents });
    } catch (error) {
      logger.error("Upsell prep error:", error);
      return res.json({ ok: false });
    }
  });

  // Get order details for success page (read-only, doesn't mark upsell offered)
  app.get("/api/order/details", async (req: Request, res: Response) => {
    try {
      const sessionId = req.query.session_id as string;

      if (!sessionId) {
        return res.status(400).json({ error: "Missing session_id" });
      }

      // Fetch from database by stripe session ID
      const conversation = await getConversationByStripeSession(sessionId);

      if (!conversation) {
        return res.status(404).json({ error: "Order not found" });
      }

      return res.json({
        firstName: conversation.firstName,
        email: conversation.email,
        bucket: conversation.bucket,
        upsellPurchased: conversation.upsellPurchased || false,
        upsellAmount: conversation.upsellAmount || null,
        upsell2Purchased: conversation.upsell2Purchased || false,
        upsell2Amount: conversation.upsell2Amount || null,
        // /fb Upsell 2 stone test: which bracelet she bought, for the /success summary line.
        // NULL (every order before the test, and arm A) ⇒ manifestation.
        upsell2Bracelet: parseU2Bracelet(conversation.upsell2Bracelet),
        // The thank-you page deck (v1_ty_deck_2026), so its order row + confirmed state
        // survive a reload.
        tyDeckPurchased: conversation.tyDeckPurchased === true,
        tyDeckShipsWith: conversation.tyDeckPurchased === true ? conversation.tyDeckShipsWith ?? null : null,
      });
    } catch (error) {
      logger.error("Get order details error:", error);
      return res.status(500).json({ error: "Failed to get order details" });
    }
  });

  // Luna thank-you offer handoff. The /success page calls this with its Stripe
  // session_id; we resolve the buyer's email server-side from the purchase (never
  // trusting a client-supplied email), then tell the page how to enter the Luna
  // lander: 'login' with a magic token for buyers who already have a V2 account
  // (the migrated majority — lands them logged-in, no register/"already exists"),
  // or 'signup' for buyers not yet migrated (their brand-new lander flow grants at
  // verify). The 1,800-coin gift itself is granted by claimLunaTyGift on arrival.
  app.post("/api/luna-ty/handoff", async (req: Request, res: Response) => {
    try {
      const sessionId = req.body?.sessionId;
      if (!sessionId || typeof sessionId !== "string") {
        return res.status(400).json({ error: "Missing sessionId" });
      }
      const conversation = await getConversationByStripeSession(sessionId);
      if (!conversation || !conversation.email) {
        return res.status(404).json({ error: "Order not found" });
      }
      // /fb buyers are handed to Evelyn (15-min gift + reading brief, Joel 2026-10-14);
      // every other funnel keeps Luna exactly as before. Decided from the server-side
      // order, never from the client. A response without `persona` means Luna, so an
      // older cached client keeps working.
      //
      // 2026-10-16: /fb-tarot RETARGETING buyers go to Evelyn too (same 15-min gift,
      // a reading brief built for them). Decided from the order's own Stripe session
      // (`src: 'retarget'` on v1-tarot — server/lib/retargetOrder.ts). The lookup only
      // runs for a row that could be a retarget order (no price variant, or a tarot
      // one); every other non-/fb order skips it and gets Luna exactly as before. A
      // failed lookup answers null ⇒ Luna, i.e. today's behaviour.
      const retargetOrder =
        !isEvelynTyConversation(conversation.priceVariant) &&
        couldBeRetargetOrder(conversation.priceVariant) &&
        !isPaiOrderId(sessionId)
          ? await lookupRetargetOrder(sessionId, stripe)
          : null;
      if (evelynTyPersonaFor(conversation.priceVariant, retargetOrder) === "evelyn") {
        const handoff = await resolveEvelynTyHandoff(
          conversation.email,
          conversation.firstName ?? null,
        );
        // `retarget` lets the card drop "she already knows your reading": a retarget
        // buyer never chatted, and her brief tells Evelyn she does NOT know what was said.
        return res.json({ ...handoff, persona: "evelyn", ...(retargetOrder ? { retarget: true } : {}) });
      }
      const handoff = await resolveLunaTyHandoff(
        conversation.email,
        conversation.firstName ?? null,
      );
      return res.json(handoff);
    } catch (error) {
      logger.error("Luna TY handoff error:", error);
      return res.status(500).json({ error: "Failed to build Luna handoff" });
    }
  });

  // THANK-YOU PAGE DECK A vs B (v1_ty_deck_2026) — does this /fb buyer's thank-you page
  // show the free Classic Rider-Waite deck box ($9.99 postage)? Asked by the /fb success
  // page on load; assign + exposure in the same call, for eligible buyers only (read off
  // her order row and her Stripe session: /fb, English, USD, a `cs_` order). Every
  // failure answers A (no box). A bought order answers the confirmed state.
  // Logic + tests: server/lib/tyDeck.ts; wiring: server/lib/tyDeckLive.ts.
  app.get("/api/ty-deck", async (req: Request, res: Response) => {
    res.set("Cache-Control", "no-store");
    try {
      return res.json(await tyDeckForOrder(req.query.session_id, tyDeckLiveDeps));
    } catch (error) {
      logger.warn("ty-deck assign failed (falling back to no box):", error);
      return res.json(TY_DECK_TODAY);
    }
  });

  // The deck's 1-tap charge: $9.99 off-session to the card she just used, ONCE per order
  // (a second Yes returns the first payment id), product `ty_tarot_deck`. Modelled on
  // POST /api/upsell2/charge; never touches the Upsell 2 path.
  app.post("/api/ty-deck/charge", async (req: Request, res: Response) => {
    const r = await chargeTyDeck(req.body, tyDeckChargeLiveDeps);
    return res.status(r.status).json(r.body);
  });

  // Verify and confirm fallback upsell purchase (server-side Stripe verification)
  app.post(
    "/api/upsell/confirm-fallback",
    async (req: Request, res: Response) => {
      logger.info("=== CONFIRM-FALLBACK ENDPOINT CALLED ===");
      logger.info("Request body:", JSON.stringify(req.body));

      try {
        const { originalSessionId, fallbackSessionId } = req.body;

        if (!originalSessionId) {
          logger.info("Missing originalSessionId");
          return res.status(400).json({ error: "Missing originalSessionId" });
        }

        // If no Stripe, just mark as purchased (dev mode)
        if (!stripe) {
          logger.info("No Stripe configured - dev mode");
          await markUpsellPurchased(
            originalSessionId,
            "fallback_checkout_dev",
            4700,
          );
          return res.json({ success: true });
        }

        // If we have a fallback session ID, verify the payment completed
        if (fallbackSessionId) {
          logger.info(`Retrieving Stripe session: ${fallbackSessionId}`);

          // Retrieve the session - shipping_details is not expandable, it's included by default
          const session =
            await stripe.checkout.sessions.retrieve(fallbackSessionId);

          logger.info("Session payment_status:", session.payment_status);
          logger.info("Session metadata:", JSON.stringify(session.metadata));

          if (session.payment_status !== "paid") {
            logger.info("Payment not completed");
            return res.status(400).json({ error: "Payment not completed" });
          }

          // Verify this session is for protection ritual product
          if (session.metadata?.product !== "protection_ritual") {
            logger.info("Invalid session - wrong product metadata");
            return res.status(400).json({ error: "Invalid session" });
          }

          // Verify session is tied to the original checkout session
          if (session.metadata?.originalSession !== originalSessionId) {
            logger.info(
              `Session mismatch: expected ${originalSessionId}, got ${session.metadata?.originalSession}`,
            );
            return res.status(400).json({ error: "Session mismatch" });
          }

          // Mark upsell as purchased in DB. Record the actual amount Stripe
          // charged (varies with the price split-test variant), not a constant.
          logger.info(
            `Marking upsell purchased for session ${originalSessionId}, payment ${session.payment_intent}`,
          );
          await markUpsellPurchased(
            originalSessionId,
            session.payment_intent as string,
            session.amount_total ?? 4700,
          );
          logger.info("markUpsellPurchased completed");

          // Save shipping address from fallback checkout to database
          // Try multiple Stripe API paths for shipping data (varies by API version)
          const sessionAny = session as any;
          logger.info(
            "Session shipping_details:",
            JSON.stringify(sessionAny.shipping_details),
          );
          logger.info(
            "Session collected_information:",
            JSON.stringify(sessionAny.collected_information),
          );
          logger.info("Session shipping:", JSON.stringify(sessionAny.shipping));

          const shippingDetails =
            sessionAny.shipping_details ||
            sessionAny.collected_information?.shipping_details ||
            sessionAny.shipping;
          logger.info(
            "Extracted shippingDetails:",
            JSON.stringify(shippingDetails),
          );

          if (shippingDetails?.address) {
            try {
              await saveShippingAddress(originalSessionId, {
                name: shippingDetails.name || "",
                line1: shippingDetails.address?.line1 || "",
                line2: shippingDetails.address?.line2 || undefined,
                city: shippingDetails.address?.city || "",
                state: shippingDetails.address?.state || "",
                postal: shippingDetails.address?.postal_code || "",
                country: shippingDetails.address?.country || "",
              });
              logger.info(
                `Saved shipping address from fallback checkout for session ${originalSessionId}`,
              );
            } catch (shippingErr) {
              logger.error(
                "Failed to save fallback shipping address:",
                shippingErr,
              );
            }
          } else {
            logger.warn(
              `No shipping details found in fallback session ${fallbackSessionId}`,
            );
          }

          // Add to AWeber upsell paid list with shipping details (non-blocking)
          // Fall back to DB conversation email if Stripe session email is null
          const upsell1Conversation =
            await getConversationByStripeSession(originalSessionId);
          const customerEmail =
            session.customer_details?.email ||
            session.customer_email ||
            session.metadata?.email ||
            upsell1Conversation?.email;
          const customerName =
            session.metadata?.firstName || upsell1Conversation?.firstName;
          logger.info(
            `AWeber upsell - email: ${customerEmail}, name: ${customerName}`,
          );

          const fallbackFunnel: FunnelId =
            parseFunnel(session.metadata?.funnel);

          if (customerEmail) {
            addUpsellSubscriber({
              email: customerEmail,
              name: customerName,
              stripeOrderId: session.payment_intent as string,
              tags: fbifyAweberTags(
                session.metadata?.noemail === "1"
                  ? ["seer-within-upsell", "noemail"]
                  : ["seer-within-upsell"],
                fallbackFunnel,
              ),
              shipping: shippingDetails?.address
                ? {
                    name: shippingDetails.name || "",
                    line1: shippingDetails.address?.line1 || "",
                    line2: shippingDetails.address?.line2 || "",
                    city: shippingDetails.address?.city || "",
                    state: shippingDetails.address?.state || "",
                    postal: shippingDetails.address?.postal_code || "",
                    country: shippingDetails.address?.country || "",
                  }
                : undefined,
            })
              .then(() => {
                logger.info("AWeber upsell subscriber added successfully");
              })
              .catch((err) =>
                logger.error("AWeber upsell fallback list error:", err),
              );
          } else {
            logger.info("No customer email found anywhere - skipping AWeber");
          }

          logger.info("=== CONFIRM-FALLBACK SUCCESS ===");
          return res.json({ success: true });
        }

        logger.info("Missing fallbackSessionId");
        return res.status(400).json({ error: "Missing fallbackSessionId" });
      } catch (error) {
        logger.error("Confirm fallback error:", error);
        return res.status(500).json({ error: "Failed to confirm purchase" });
      }
    },
  );

  // Upsell 1-Click Charge
  // upsellChargeQueue: one request at a time per order, so a double tap waits for the
  // first charge instead of racing it (see server/lib/upsellRepeatGuard.ts).
  app.post("/api/upsell/charge", upsellChargeQueue("upsell1"), async (req: Request, res: Response) => {
    // For payment_attempts only: what was being charged when an exception came back.
    let upsell1ChargeAttempted = false;
    let upsell1AttemptCents = 0;
    let upsell1AttemptOrder: string | null = null;
    let upsell1AttemptEmail: string | null = null;
    let upsell1AttemptFunnel: string | null = null;
    try {
      // Validate request body with Zod
      const parseResult = upsellChargeSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          success: false,
          error:
            "Invalid request: " +
            parseResult.error.errors.map((e) => e.message).join(", "),
        });
      }

      const { checkoutSessionId, email, firstName, funnel, trackdeskClickId } = parseResult.data;
      // Ad funnels use the cleaner PRD-spec name with a per-funnel suffix; V1
      // keeps its historical "Volcanic Stone (aka Black Lava)" label so existing
      // email-traffic receipts stay byte-identical to today.
      // LAZY because the /fb-read instrument lives on the ORIGINAL session, which is
      // only retrieved further down. Every other funnel ignores the argument, so their
      // names stay byte-identical to before.
      const upsell1NameFor = (device?: unknown) =>
        isFbFunnel(funnel)
          ? `Protection Ritual + Volcanic Stone${fbSuffix(funnel, device)}`
          : "Volcanic Stone (aka Black Lava)";

      // Price split test — the Upsell 1 price follows the variant assigned at
      // lead capture (falls back to 4700 for pre-test conversations or no email).
      const upsell1Cents = email
        ? (await getVariantForEmail(email)).upsell1Cents
        : 4700;

      // A Payments.AI order (`txn_…`) is charged on ITS saved card — same price, same
      // reply shape. Stripe orders (`cs_…`) never take this branch.
      if (isPaiOrderId(checkoutSessionId)) {
        const r = await chargeUpsell1Pai(
          {
            checkoutSessionId,
            email: email ?? undefined,
            firstName: firstName ?? undefined,
            funnel: parseFunnel(funnel),
            trackdeskClickId: trackdeskClickId ?? undefined,
          },
          upsell1Cents,
          paiLiveDeps,
        );
        return res.status(r.status).json(r.body);
      }

      if (!stripe) {
        logger.warn("Stripe not configured - returning fallback");
        return res.json({ success: false, fallback: true });
      }

      // ONCE PER ORDER (2026-12-03): four live orders were charged twice when she came
      // back and pressed Yes again. An order already stamped bought is answered with
      // its payment id and NOT charged again; the page shows the same success.
      const alreadyU1 = stripeUpsellAlreadyBought(await getConversationByStripeSession(checkoutSessionId), "upsell1");
      if (alreadyU1) {
        logger.warn(`Upsell1 repeat for ${checkoutSessionId}: already bought, NOT charged again`);
        return res.json({ success: true, paymentIntentId: alreadyU1, alreadyPurchased: true });
      }

      const session = await stripe.checkout.sessions.retrieve(
        checkoutSessionId,
        {
          expand: ["payment_intent", "payment_intent.payment_method"],
        },
      );

      // Validate session is paid
      if (session.payment_status !== "paid") {
        logger.warn("Session not paid:", session.id, session.payment_status);
        return res.json({
          success: false,
          fallback: true,
          error: "Session not paid",
        });
      }

      // Validate session ownership - check email matches
      if (
        email &&
        session.customer_email &&
        session.customer_email.toLowerCase() !== email.toLowerCase()
      ) {
        logger.warn(
          "Session email mismatch:",
          session.customer_email,
          "vs",
          email,
        );
        return res.status(403).json({
          success: false,
          error: "Session ownership verification failed",
        });
      }

      if (!session.customer || !session.payment_intent) {
        logger.warn("Missing customer or payment intent:", session.id);
        return res.json({ success: false, fallback: true });
      }

      const customerId =
        typeof session.customer === "string"
          ? session.customer
          : session.customer.id;

      const paymentIntent = session.payment_intent as Stripe.PaymentIntent;

      // Validate the original payment succeeded
      if (paymentIntent.status !== "succeeded") {
        logger.warn("Original payment not succeeded:", paymentIntent.status);
        return res.json({ success: false, fallback: true });
      }

      // Get the payment method - could be string or object
      let paymentMethodId: string | null = null;
      if (typeof paymentIntent.payment_method === "string") {
        paymentMethodId = paymentIntent.payment_method;
      } else if (
        paymentIntent.payment_method &&
        typeof paymentIntent.payment_method === "object"
      ) {
        paymentMethodId = paymentIntent.payment_method.id;
      }

      if (!paymentMethodId) {
        logger.warn("No reusable payment method found");
        return res.json({ success: false, fallback: true });
      }

      // payment_attempts: from here on, an exception IS the charge being refused.
      upsell1ChargeAttempted = true;
      upsell1AttemptCents = upsell1Cents;
      upsell1AttemptOrder = checkoutSessionId;
      upsell1AttemptEmail = email ?? null;
      upsell1AttemptFunnel = funnel ?? null;
      const upsellPayment = await stripe.paymentIntents.create({
        amount: upsell1Cents,
        // An off-session charge MUST use the ORIGINAL order's currency, never the
        // request locale (the cookie may be stale on this call) — a EUR customer
        // charged in USD is rejected by Stripe and the 1-click silently fails.
        currency: session.currency ?? "usd",
        customer: customerId,
        payment_method: paymentMethodId,
        off_session: true,
        confirm: true,
        // Dashboard-only: Stripe emails no receipts (account "Successful payments" off), so this
        // never reaches a customer. Keep it the English funnel-tagged name so every upsell row in
        // the payments list stays identifiable at a glance; the buyer's French is on the page.
        description: upsell1NameFor(readDeviceFromSession(session)),
        metadata: {
          product: "protection_ritual",
          originalSession: checkoutSessionId,
          // Marks this as a genuine 1-click charge so the webhook fires the FB
          // event from payment_intent.succeeded only. The fallback-Checkout PI
          // omits this marker, so its event fires from checkout.session.completed
          // instead — preventing the double-fire.
          flow: "1click",
          ...(funnel && { funnel }),
          // Inherit the no-optin flag from the main session (internal only —
          // no description suffix on off-session PIs so it can never reach a
          // customer receipt).
          ...(session.metadata?.noemail === "1" && { noemail: "1" }),
          // Same inheritance for the emailed-recovery marker, so Joel can see the
          // FULL value of a recovered buyer — front-end offer plus everything she
          // takes afterwards — rather than just the first $35.
          //
          // METADATA ONLY, deliberately no description marker: this is an
          // off-session PaymentIntent, whose `description` DOES surface on the
          // customer's Stripe receipt. The main checkout can carry the marker
          // because there the customer reads `product_data.name` instead.
          ...srcMetadata(session.metadata?.src),
          // …and the offer-page marker, same inheritance (empty unless an offer-page order).
          ...retargetOfferMetadata(session.metadata?.src, session.metadata?.rtfmt),
          // Inherit the order's language from the ORIGINAL session so n8n routes the
          // upsell reading to the French flow too. Absent on English orders.
          ...localeMetadata(resolveLocale(session.metadata?.locale)),
        },
      }, {
        // Double-charge guard: a repeat 1-click (double-tap, refresh-and-re-accept, or a
        // client/network retry) with the SAME order + amount returns the first charge instead
        // of creating a second. Amount is in the key so a later downsell (different amount) is
        // still a distinct, allowed charge. 24h Stripe key TTL is ample for an upsell.
        idempotencyKey: `u1-${checkoutSessionId}-${upsell1Cents}`,
      });

      recordPaymentAttempt({
        gateway: "stripe",
        step: "upsell1",
        initiator: "mit",
        result:
          upsellPayment.status === "succeeded"
            ? "approved"
            : upsellPayment.status === "requires_action" ||
                upsellPayment.status === "requires_confirmation"
              ? "needs_action"
              : "declined",
        amountCents: upsell1Cents,
        processorRef: upsellPayment.id,
        orderRef: checkoutSessionId,
        declineReason: upsellPayment.status === "succeeded" ? null : upsellPayment.status,
        email: email ?? null,
        funnel: funnel ?? null,
      });

      if (upsellPayment.status === "succeeded") {
        // Mark upsell purchased in database
        await markUpsellPurchased(checkoutSessionId, upsellPayment.id, upsell1Cents);

        // Trackdesk affiliate conversion — 1-click upsell 1 (server-side, reliable).
        // 1-click charges are PaymentIntents and never hit the checkout.session
        // .completed webhook, so we report here. Same externalId as the client
        // fire (Upsell2Page) so Trackdesk dedups the pair down to one conversion.
        if (trackdeskClickId) {
          reportTrackdeskConversion({
            clickId: trackdeskClickId,
            conversionType: "upsell1",
            amount: upsell1Cents / 100,
            currency: (session.currency ?? "usd").toUpperCase(),
            externalId: `${checkoutSessionId}_upsell1`,
            customerId: email || "",
          }).catch((err) => logger.warn("Trackdesk upsell1 error (non-blocking):", err));
        }

        // PostHog: 1-click upsell (webhook only fires for fallback checkout flow,
        // so we capture here to ensure inline 1-click charges land in the funnel).
        posthog.capture({
          distinctId: email || "anonymous",
          event: "purchase_completed",
          properties: {
            funnel: fbPosthogName(funnel),
            step: "upsell1",
            product: "protection_ritual",
            payment_method: "stripe_1click",
            // The order's language (2026-12-07), same as the main sale event.
            locale: resolveLocale(session.metadata?.locale),
            // Additive (2026-10-12): names the processor, as the Payments.AI arm does.
            payment_gateway: "stripe",
            amount_cents: upsell1Cents,
            payment_intent_id: upsellPayment.id,
            email,
            // No-optin arm marker so palm no-optin upsells are separable from the
            // email arm in PostHog (mirrors the FE purchase + client funnel events).
            email_gate: session.metadata?.noemail === "1" ? "off" : "on",
            // Checkout-source marker inherited from the main session, so retargeting
            // (and recovery) revenue can include this upsell, not just the main offer.
            src: session.metadata?.src ?? null,
          },
        });

        // Return success immediately to user, then handle AWeber and Stripe update in background
        // This ensures fast response while shipping form submission completes
        const customerEmail = email || session.customer_email;

        // Add subscriber to AWeber upsell list immediately (without shipping — shipping
        // is added later when /api/shipping/save fires, using update_existing: true).
        // This ensures the subscriber is on the list even if the user abandons the shipping form.
        if (customerEmail) {
          addUpsellSubscriber({
            email: customerEmail,
            name: firstName,
            stripeOrderId: upsellPayment.id,
            tags: fbifyAweberTags(
              session.metadata?.noemail === "1"
                ? ["seer-within-upsell", "noemail"]
                : ["seer-within-upsell"],
              funnel,
            ),
          })
            .then(() => logger.info("1-click upsell: AWeber subscriber added (without shipping — shipping added on form submit)"))
            .catch((err) => logger.error("1-click upsell: AWeber error:", err));
        }

        return res.json({
          success: true,
          paymentIntentId: upsellPayment.id,
        });
      } else if (
        upsellPayment.status === "requires_action" ||
        upsellPayment.status === "requires_confirmation"
      ) {
        // Card requires authentication - fallback to full checkout
        logger.info("Payment requires action, falling back to checkout");
        return res.json({ success: false, fallback: true });
      } else {
        return res.json({ success: false, fallback: true });
      }
    } catch (error: any) {
      logger.error("Upsell charge error:", error?.message || error);
      if (upsell1ChargeAttempted) {
        recordPaymentAttempt({
          gateway: "stripe",
          step: "upsell1",
          initiator: "mit",
          result: error?.code === "authentication_required" ? "needs_action" : "declined",
          amountCents: upsell1AttemptCents,
          processorRef: error?.payment_intent?.id ?? null,
          orderRef: upsell1AttemptOrder,
          declineReason: [error?.code, error?.decline_code].filter(Boolean).join(" · ") || String(error?.message ?? "error"),
          email: upsell1AttemptEmail,
          funnel: upsell1AttemptFunnel,
        });
      }

      // Handle Stripe-specific errors that require fallback
      const fallbackCodes = [
        "card_declined",
        "authentication_required",
        "payment_intent_unexpected_state",
        "payment_intent_authentication_failure",
      ];

      if (fallbackCodes.includes(error?.code)) {
        return res.json({ success: false, fallback: true });
      }

      return res.json({ success: false, fallback: true });
    }
  });

  // Upsell Fallback Checkout
  app.post(
    "/api/upsell/fallback-checkout",
    async (req: Request, res: Response) => {
      try {
        // Validate request body with Zod
        const parseResult = upsellFallbackSchema.safeParse(req.body);
        if (!parseResult.success) {
          return res.status(400).json({
            error:
              "Invalid request: " +
              parseResult.error.errors.map((e) => e.message).join(", "),
          });
        }

        const { email, firstName, bucket, originalSessionId, funnel } =
          parseResult.data;
        const trackdeskClickId = req.body?.trackdeskClickId as string | undefined;

        // A Payments.AI order: her card lives at Payments.AI, so the second chance is
        // OUR card page, not a hosted Stripe checkout. Stripe orders never take this.
        if (isPaiOrderId(originalSessionId)) {
          return res.json({
            url: `/pai/pay?${new URLSearchParams({ order: originalSessionId, step: "upsell1" }).toString()}`,
          });
        }
        // LAZY, for the same reason as the 1-click path: the /fb-read instrument is
        // inherited from the original session, retrieved below.
        const upsell1NameFor = (device?: unknown) =>
          isFbFunnel(funnel)
            ? `Protection Ritual + Volcanic Stone${fbSuffix(funnel, device)}`
            : "Volcanic Stone (aka Black Lava)";

        // Price split test — match the 1-click charge amount for this variant.
        const upsell1Cents = (await getVariantForEmail(email)).upsell1Cents;

        if (!stripe) {
          logger.warn("Stripe not configured - returning mock URL");
          return res.json({
            url: `${funnelPath("/welcome2", funnel)}?session_id=${encodeURIComponent(originalSessionId)}&fallback_session_id=mock_fallback`,
          });
        }

        // Inherit the no-optin flag from the original purchase so a fallback
        // upsell charge is marked internally + AWeber-tagged like the 1-click
        // path. Non-fatal lookup — defaults to off for normal funnels.
        //
        // `src` rides the SAME retrieve rather than adding a second Stripe call,
        // and fails the same way: on a lookup error both default to off, so a
        // recovered buyer's upsell books as ordinary revenue. That under-counts
        // the campaign, which is the right direction to be wrong in.
        let inheritNoemail = false;
        let inheritSrc: CheckoutSrc | null = null;
        // The offer-page marker (`rtfmt`) rides the same retrieve; EMPTY on every
        // other order and on a lookup error.
        let inheritRtfmt: { rtfmt?: string } = {};
        // The /fb-read instrument rides the SAME retrieve, and fails the same way: on a
        // lookup error it stays undefined and fbSuffix() falls back to " - TEA", i.e.
        // today's behaviour. Never fatal — a failed label lookup must not block a charge.
        let inheritReadDevice: string | undefined;
        // The order's currency + language ride the SAME retrieve. On a lookup
        // error both default to today's behaviour (USD / English), so a failed
        // lookup can never block the fallback checkout.
        let inheritCurrency: string = "usd";
        let inheritLocale: LocaleCode = "en";
        try {
          const orig = await stripe.checkout.sessions.retrieve(originalSessionId);
          inheritNoemail = orig.metadata?.noemail === "1";
          inheritSrc = normaliseSrc(orig.metadata?.src);
          inheritRtfmt = retargetOfferMetadata(orig.metadata?.src, orig.metadata?.rtfmt);
          inheritReadDevice = readDeviceFromSession(orig);
          inheritCurrency = orig.currency ?? "usd";
          inheritLocale = resolveLocale(orig.metadata?.locale);
        } catch (e) {
          logger.warn("Upsell fallback: noemail/src/device lookup failed (non-fatal)", e);
        }

        const session = await stripe.checkout.sessions.create({
          customer_email: email,
          payment_method_types: ["card"],
          // Match the ORIGINAL order's language on the hosted page.
          locale: requestStripeLocale(inheritLocale),
          line_items: [
            {
              price_data: {
                currency: inheritCurrency,
                product_data: {
                  name: customerProductName(
                    isFbFunnel(funnel) ? "Protection Ritual + Volcanic Stone" : "Volcanic Stone (aka Black Lava)",
                    upsell1NameFor(inheritReadDevice),
                    inheritLocale,
                  ),
                  description: customerLineDescription("Charged black lava protection talisman", inheritLocale),
                },
                unit_amount: upsell1Cents,
              },
              quantity: 1,
            },
          ],
          mode: "payment",
          payment_intent_data: {
            description: upsell1NameFor(inheritReadDevice),
            metadata: {
              product: "protection_ritual",
              originalSession: originalSessionId,
              firstName,
              email,
              ...(funnel && { funnel }),
              ...(inheritNoemail && { noemail: "1" }),
              ...(inheritSrc && { src: inheritSrc }),
              ...inheritRtfmt,
              ...localeMetadata(inheritLocale),
            },
          },
          shipping_address_collection: {
            allowed_countries: shippingCountries(["US", "CA", "GB", "AU", "NZ", "SG"], inheritLocale) as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[],
          },
          success_url: `${getBaseUrl(req)}${funnelPath("/welcome2", funnel)}?session_id=${encodeURIComponent(originalSessionId)}&fallback_session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${getBaseUrl(req)}${funnelPath("/welcome1", funnel)}?session_id=${encodeURIComponent(originalSessionId)}&declined=true`,
          metadata: {
            app: "the-seer-within",
            product: "protection_ritual",
            originalSession: originalSessionId,
            firstName,
            ...(email && { email }),
            bucket,
            ...(funnel && { funnel }),
            ...(trackdeskClickId && { trackdeskClickId }),
            ...(inheritNoemail && { noemail: "1" }),
            ...(inheritSrc && { src: inheritSrc }),
            ...inheritRtfmt,
            ...localeMetadata(inheritLocale),
          },
        });

        return res.json({ url: session.url });
      } catch (error) {
        logger.error("Fallback checkout error:", error);
        return res.status(500).json({ error: "Checkout failed" });
      }
    },
  );

  // ============================================
  // SHIPPING ROUTE
  // ============================================

  // Zod schema for shipping with session ID
  const shippingWithSessionSchema = z.object({
    sessionId: z.string().min(1),
    address: z.object({
      name: z.string().min(1),
      line1: z.string().min(1),
      line2: z.string().optional(),
      city: z.string().min(1),
      state: z.string().min(1),
      postal: z.string().min(1),
      country: z.string().min(1),
    }),
  });

  app.post("/api/shipping/save", async (req: Request, res: Response) => {
    try {
      // Try new schema first (sessionId-based)
      const newSchemaResult = shippingWithSessionSchema.safeParse(req.body);

      if (newSchemaResult.success) {
        const { sessionId, address } = newSchemaResult.data;

        // Save to database using session ID
        const saved = await saveShippingAddress(sessionId, address);

        if (!saved) {
          logger.error("Shipping save FAILED — 0 rows updated", { sessionId, address });
          return res.status(500).json({ error: "Failed to save shipping address — session not found" });
        }

        logger.info("Upsell shipping saved to DB:", {
          sessionId,
          address,
          createdAt: new Date().toISOString(),
        });

        // Update AWeber and Stripe with shipping data now that it's saved.
        // Uses retry to handle race condition where upsellPaymentId may not
        // be committed yet (1-click charge and shipping save can overlap).
        (async () => {
          try {
            let conversation =
              await getConversationByStripeSession(sessionId);
            if (!conversation) return;

            // If upsellPaymentId isn't set yet, retry after 2 seconds
            // (the 1-click charge may still be committing)
            if (!conversation.upsellPaymentId) {
              logger.info("Shipping save: upsellPaymentId not found, retrying in 2s...");
              await new Promise((r) => setTimeout(r, 2000));
              conversation = await getConversationByStripeSession(sessionId);
            }
            // One more retry after 3 more seconds if still missing
            if (!conversation?.upsellPaymentId) {
              logger.info("Shipping save: upsellPaymentId still not found, retrying in 3s...");
              await new Promise((r) => setTimeout(r, 3000));
              conversation = await getConversationByStripeSession(sessionId);
            }

            if (!conversation) return;

            const shippingData = {
              name: address.name,
              line1: address.line1,
              line2: address.line2 || "",
              city: address.city,
              state: address.state,
              postal: address.postal,
              country: address.country,
            };

            // Update AWeber with shipping data (update_existing: true handles dedup)
            if (
              conversation.upsellPurchased &&
              conversation.upsellPaymentId &&
              conversation.email
            ) {
              // Read funnel from the upsell PaymentIntent metadata so ad-funnel
              // shipping confirmations get the per-funnel AWeber tag suffix.
              // A Payments.AI upsell is not a Stripe object: its funnel is on its
              // payment_attempts row instead.
              const paiUpsell = isPaiOrderId(conversation.upsellPaymentId);
              let shippingFunnel: FunnelId = undefined;
              if (paiUpsell) {
                shippingFunnel = await funnelForPaiPayment(conversation.upsellPaymentId);
              } else if (stripe) {
                try {
                  const pi = await stripe.paymentIntents.retrieve(
                    conversation.upsellPaymentId,
                  );
                  shippingFunnel = parseFunnel(pi.metadata?.funnel);
                } catch (err) {
                  logger.warn(
                    "Shipping save: could not retrieve upsell PaymentIntent for funnel lookup",
                    err,
                  );
                }
              }

              addUpsellSubscriber({
                email: conversation.email,
                name: conversation.firstName || undefined,
                stripeOrderId: conversation.upsellPaymentId,
                tags: [
                  ...fbifyAweberTags(
                    ["seer-within-upsell", "shipping-confirmed"],
                    shippingFunnel,
                  ),
                  ...(paiUpsell ? [PAI_TAG] : []),
                ],
                shipping: shippingData,
              })
                .then(() => {
                  logger.info(
                    "Shipping save: AWeber upsell subscriber updated with shipping",
                  );
                })
                .catch((err) =>
                  logger.error("Shipping save: AWeber update error:", err),
                );
            }

            // Update the upsell payment with shipping — on Payments.AI for a `txn_…`
            // upsell (same seven keys), on the Stripe PaymentIntent otherwise.
            if (conversation.upsellPaymentId && isPaiOrderId(conversation.upsellPaymentId)) {
              await attachShippingToPaiPayment(conversation.upsellPaymentId, shippingData);
            } else if (stripe && conversation.upsellPaymentId) {
              try {
                await stripe.paymentIntents.update(
                  conversation.upsellPaymentId,
                  {
                    metadata: {
                      product: "protection_ritual",
                      originalSession: sessionId,
                      shipping_name: address.name,
                      shipping_line1: address.line1,
                      shipping_line2: address.line2 || "",
                      shipping_city: address.city,
                      shipping_state: address.state,
                      shipping_postal: address.postal,
                      shipping_country: address.country,
                    },
                  },
                );
                logger.info(
                  "Shipping save: Updated Stripe payment with shipping metadata",
                );
              } catch (stripeErr) {
                logger.error(
                  "Shipping save: Failed to update Stripe metadata:",
                  stripeErr,
                );
              }
            } else {
              logger.warn("Shipping save: upsellPaymentId not found after retries — Stripe metadata not updated", { sessionId });
            }
          } catch (bgErr) {
            logger.error(
              "Shipping save: Background AWeber/Stripe update error:",
              bgErr,
            );
          }
        })();

        return res.json({ success: true });
      }

      // Fallback to legacy schema (paymentIntentId-based)
      const parseResult = shippingSaveSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          error:
            "Invalid request: " +
            parseResult.error.errors.map((e) => e.message).join(", "),
        });
      }

      const { paymentIntentId, firstName, email, address } = parseResult.data;

      logger.info("Upsell order to ship (legacy):", {
        paymentIntentId,
        firstName,
        email,
        address,
        createdAt: new Date().toISOString(),
      });

      return res.json({ success: true });
    } catch (error) {
      logger.error("Shipping save error:", error);
      return res.status(500).json({ error: "Failed to save address" });
    }
  });

  // ============================================
  // UPSELL 2 ROUTES (Manifestation Bracelet)
  // ============================================

  app.get("/api/upsell2/user-data", async (req: Request, res: Response) => {
    try {
      const sessionId = req.query.session_id as string;
      if (!sessionId) {
        return res.status(400).json({ error: "Missing session_id" });
      }

      const conversation = await getConversationByStripeSession(sessionId);
      if (!conversation) {
        return res.status(404).json({ error: "Session not found" });
      }

      await markUpsell2Offered(sessionId);

      // /fb-tarot RETARGETING buyers (2026-10-16) never chatted before buying, so the
      // page shows them FIXED reveal copy (first name + love/money only) instead of
      // asking Claude to write one from a concern they never gave. Decided from the
      // order's Stripe session (server/lib/retargetOrder.ts); usually a cache hit,
      // because /welcome1 already read the same session. Only rows that could be a
      // retarget order are checked; for every other order `retarget` is null and the
      // response below is exactly what it was — no new keys.
      const retarget =
        stripe && !isPaiOrderId(sessionId) && couldBeRetargetOrder(conversation.priceVariant)
          ? await lookupRetargetOrder(sessionId, stripe)
          : null;

      return res.json({
        firstName: conversation.firstName,
        email: conversation.email,
        bucket: conversation.bucket || "love",
        // A retarget buyer has no concern / person of her own on this order; an older
        // lead row of hers may still hold one from a different visit, so it is blanked.
        concern: retarget ? "" : conversation.concern || "",
        personName: retarget ? "" : conversation.personName || "",
        ...(retarget ? { retarget: true, retargetBucket: retarget.bucket } : {}),
        upsellPurchased: conversation.upsellPurchased || false,
        // Actual amount charged for Upsell 1 (cents), varies by price-test
        // variant. Null for pre-test conversations → client defaults to $47.
        upsellAmountCents: conversation.upsellAmount ?? null,
        hasShipping: !!conversation.shippingLine1,
        shipping: conversation.shippingLine1
          ? {
              name: conversation.shippingName,
              line1: conversation.shippingLine1,
              line2: conversation.shippingLine2,
              city: conversation.shippingCity,
              state: conversation.shippingState,
              postal: conversation.shippingPostal,
              country: conversation.shippingCountry,
            }
          : null,
      });
    } catch (error) {
      logger.error("Upsell2 user-data error:", error);
      return res.status(500).json({ error: "Failed to fetch user data" });
    }
  });

  app.post("/api/upsell2/reading", async (req: Request, res: Response) => {
    try {
      const parseResult = upsell2ReadingSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          error:
            "Invalid request: " +
            parseResult.error.errors.map((e) => e.message).join(", "),
        });
      }

      const { type, userData, concern, copy } = parseResult.data;
      // Arm B of the /fb Upsell 2 copy test gets its own prompt pair; every other request
      // takes exactly today's path below.
      const magnet = copy === "magnet";
      const userDataForClaude = {
        firstName: userData.firstName,
        bucket: userData.bucket,
        concern: concern || userData.concern || "",
        personName: userData.personName,
      };

      // The /fb Upsell 2 stone test's arms B (crackle) and C (rose) get their own prompt pair,
      // with the same "no messages on any failure" rule as the magnet arm, so the page plays
      // the script's own fallback line, never today's generic "energy" lines.
      const stone = copy === "crackle" || copy === "rose" ? copy : null;

      let result;
      if (stone) {
        const c = concern || userData.concern || "";
        result =
          stone === "crackle"
            ? type === "manifest_reveal"
              ? await generateManifestRevealCrackle(userDataForClaude as any, c)
              : await generateManifestPersonalizeCrackle(userDataForClaude as any, c)
            : type === "manifest_reveal"
              ? await generateManifestRevealRose(userDataForClaude as any, c)
              : await generateManifestPersonalizeRose(userDataForClaude as any, c);
      } else if (magnet) {
        // Never the generic "energy" fallback lines: on any failure (or a reply that breaks
        // the script's rules) this answers no messages, and the page plays the script's own
        // fallback line (fbU2Magnet.ts).
        result =
          type === "manifest_reveal"
            ? await generateManifestRevealMagnet(userDataForClaude as any, concern || userData.concern || "")
            : await generateManifestPersonalizeMagnet(userDataForClaude as any, concern || userData.concern || "");
      } else if (type === "manifest_reveal") {
        result = await generateManifestReveal(
          userDataForClaude as any,
          concern || userData.concern || "",
        );
      } else {
        result = await generateManifestPersonalize(
          userDataForClaude as any,
          concern || userData.concern || "",
        );
      }

      return res.json(result);
    } catch (error) {
      logger.error("Upsell2 reading error:", error);
      return res.status(500).json({ error: "Failed to generate reading" });
    }
  });

  // One request at a time per order (see Upsell 1 above).
  app.post("/api/upsell2/charge", upsellChargeQueue("upsell2"), async (req: Request, res: Response) => {
    // For payment_attempts only: what was being charged when an exception came back.
    let upsell2ChargeAttempted = false;
    let upsell2AttemptCents = 0;
    let upsell2AttemptOrder: string | null = null;
    let upsell2AttemptEmail: string | null = null;
    let upsell2AttemptFunnel: string | null = null;
    try {
      const parseResult = upsell2ChargeSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          success: false,
          error:
            "Invalid request: " +
            parseResult.error.errors.map((e) => e.message).join(", "),
        });
      }

      const { checkoutSessionId, email, firstName, type, funnel, trackdeskClickId } =
        parseResult.data;
      // `amount` is resolved AFTER the session is retrieved, from the order's stored
      // locale (stale-cookie safe) — see the block below the retrieve. The PAI branch
      // returns before then and prices itself, so it never needs it here.
      // /fb Upsell 2 stone test: the bracelet the page showed, checked against her order.
      // Absent (arm A, every other funnel) ⇒ manifestation, no lookup. Never moves the price.
      const bracelet = await upsell2ChargeBracelet(parseResult.data.bracelet, checkoutSessionId);

      // A Payments.AI order (`txn_…`) is charged on ITS saved card — same price, same
      // reply shape. Stripe orders (`cs_…`) never take this branch.
      if (isPaiOrderId(checkoutSessionId)) {
        const r = await chargeUpsell2Pai(
          {
            checkoutSessionId,
            email: email ?? undefined,
            firstName: firstName ?? undefined,
            funnel: parseFunnel(funnel),
            trackdeskClickId: trackdeskClickId ?? undefined,
            type,
            bracelet,
          },
          paiLiveDeps,
        );
        return res.status(r.status).json(r.body);
      }

      if (!stripe) {
        logger.warn("Stripe not configured - returning fallback");
        return res.json({ success: false, fallback: true });
      }

      // ONCE PER ORDER (2026-12-03): four live orders were charged twice when she came
      // back and pressed Yes again. An order already stamped bought is answered with
      // its payment id and NOT charged again; the page shows the same success.
      const alreadyU2 = stripeUpsellAlreadyBought(await getConversationByStripeSession(checkoutSessionId), "upsell2");
      if (alreadyU2) {
        logger.warn(`Upsell2 repeat for ${checkoutSessionId}: already bought, NOT charged again`);
        return res.json({ success: true, paymentIntentId: alreadyU2, alreadyPurchased: true });
      }

      const session = await stripe.checkout.sessions.retrieve(
        checkoutSessionId,
        {
          expand: ["payment_intent", "payment_intent.payment_method"],
        },
      );

      if (session.payment_status !== "paid") {
        logger.warn(
          "Upsell2: Session not paid:",
          session.id,
          session.payment_status,
        );
        return res.json({
          success: false,
          fallback: true,
          error: "Session not paid",
        });
      }

      if (
        email &&
        session.customer_email &&
        session.customer_email.toLowerCase() !== email.toLowerCase()
      ) {
        logger.warn(
          "Upsell2: Session email mismatch:",
          session.customer_email,
          "vs",
          email,
        );
        return res.status(403).json({
          success: false,
          error: "Session ownership verification failed",
        });
      }

      if (!session.customer || !session.payment_intent) {
        logger.warn(
          "Upsell2: Missing customer or payment intent:",
          session.id,
        );
        return res.json({ success: false, fallback: true });
      }

      // U2 price in the ORIGINAL order's own table, keyed off the locale stored on that
      // order's metadata — never the request cookie, which the FB iPhone app can drop
      // mid-funnel (stale-cookie safe, exactly like `currency: session.currency` below).
      // A USD order has no table ⇒ the historical 4700/3000. fr-FR/it-IT hold 4700/3000
      // too, so euro orders are byte-identical; a CZK order charges its real U2 price,
      // not 4700 haléř (47 Kč). The old hard-coded `amount` bypassed all of this.
      const u2Table = localePriceTable(resolveLocale(session.metadata?.locale));
      const amount = u2Table
        ? type === "full"
          ? u2Table.u2FullCents
          : u2Table.u2DownsellCents
        : type === "full"
          ? 4700
          : 3000;

      const customerId =
        typeof session.customer === "string"
          ? session.customer
          : session.customer.id;

      const paymentIntent = session.payment_intent as Stripe.PaymentIntent;

      if (paymentIntent.status !== "succeeded") {
        logger.warn(
          "Upsell2: Original payment not succeeded:",
          paymentIntent.status,
        );
        return res.json({ success: false, fallback: true });
      }

      let paymentMethodId: string | null = null;
      if (typeof paymentIntent.payment_method === "string") {
        paymentMethodId = paymentIntent.payment_method;
      } else if (
        paymentIntent.payment_method &&
        typeof paymentIntent.payment_method === "object"
      ) {
        paymentMethodId = paymentIntent.payment_method.id;
      }

      if (!paymentMethodId) {
        logger.warn("Upsell2: No reusable payment method found");
        return res.json({ success: false, fallback: true });
      }

      // Today's "Manifestation Bracelet" / "Manifestation Bracelet (Standard)" for arm A and
      // every other funnel; the stone's own name for a stone (shared/u2Bracelets.ts).
      const baseProductName = u2BraceletInfo(bracelet).stripeName[type];
      // The session is already retrieved above, so the /fb-read instrument is read
      // straight off it. Non-read funnels ignore the argument.
      const productName = `${baseProductName}${fbSuffix(funnel, readDeviceFromSession(session))}`;

      // payment_attempts: from here on, an exception IS the charge being refused.
      upsell2ChargeAttempted = true;
      upsell2AttemptCents = amount;
      upsell2AttemptOrder = checkoutSessionId;
      upsell2AttemptEmail = email ?? null;
      upsell2AttemptFunnel = funnel ?? null;
      const upsell2Payment = await stripe.paymentIntents.create({
        amount,
        // Off-session charge in the ORIGINAL order's currency, never the request
        // locale (stale-cookie safe) — see the upsell-1 note.
        currency: session.currency ?? "usd",
        customer: customerId,
        payment_method: paymentMethodId,
        off_session: true,
        confirm: true,
        // Dashboard-only (no receipts emitted) — keep the English funnel-tagged name. See upsell-1.
        description: productName,
        metadata: {
          product: "manifestation_bracelet",
          type,
          // Which bracelet ships (/fb Upsell 2 stone test). product stays the same on every arm.
          bracelet,
          originalSession: checkoutSessionId,
          // See protection_ritual note: 1-click marker prevents the
          // fallback-Checkout double-fire of the FB event.
          flow: "1click",
          ...(funnel && { funnel }),
          // Inherit the no-optin flag from the main session (internal only).
          ...(session.metadata?.noemail === "1" && { noemail: "1" }),
          // Emailed-recovery marker, inherited the same way. Metadata only — see
          // the protection_ritual note: an off-session PI's description reaches
          // the customer's receipt, so no marker goes there.
          ...srcMetadata(session.metadata?.src),
          // …and the offer-page marker, same inheritance (empty unless an offer-page order).
          ...retargetOfferMetadata(session.metadata?.src, session.metadata?.rtfmt),
          // Inherit the order's language from the ORIGINAL session for n8n routing.
          ...localeMetadata(resolveLocale(session.metadata?.locale)),
        },
      }, {
        // Double-charge guard — see the upsell-1 note. Keyed on order + amount so a repeat
        // 1-click returns the first charge, while a later downsell (different amount) is allowed.
        idempotencyKey: `u2-${checkoutSessionId}-${amount}`,
      });

      recordPaymentAttempt({
        gateway: "stripe",
        step: "upsell2",
        initiator: "mit",
        result:
          upsell2Payment.status === "succeeded"
            ? "approved"
            : upsell2Payment.status === "requires_action" ||
                upsell2Payment.status === "requires_confirmation"
              ? "needs_action"
              : "declined",
        amountCents: amount,
        processorRef: upsell2Payment.id,
        orderRef: checkoutSessionId,
        declineReason: upsell2Payment.status === "succeeded" ? null : upsell2Payment.status,
        email: email ?? null,
        funnel: funnel ?? null,
      });

      if (upsell2Payment.status === "succeeded") {
        await markUpsell2Purchased(
          checkoutSessionId,
          upsell2Payment.id,
          amount,
          type,
          bracelet,
        );

        // Trackdesk affiliate conversion — 1-click upsell 2 (server-side, reliable).
        // Same rationale as upsell 1: 1-click PaymentIntents never hit the
        // checkout.session.completed webhook. Same externalId as the client fire.
        if (trackdeskClickId) {
          reportTrackdeskConversion({
            clickId: trackdeskClickId,
            conversionType: "upsell2",
            amount: amount / 100,
            currency: (session.currency ?? "usd").toUpperCase(),
            externalId: `${checkoutSessionId}_upsell2`,
            customerId: email || "",
          }).catch((err) => logger.warn("Trackdesk upsell2 error (non-blocking):", err));
        }

        // PostHog: 1-click upsell2 (mirror of upsell1 — webhook only catches
        // the fallback checkout path).
        posthog.capture({
          distinctId: email || "anonymous",
          event: "purchase_completed",
          properties: {
            funnel: fbPosthogName(funnel),
            step: "upsell2",
            product: "manifestation_bracelet",
            // /fb Upsell 2 stone test: which bracelet (product is kept so insights hold).
            bracelet,
            payment_method: "stripe_1click",
            // The order's language (2026-12-07), same as the main sale event.
            locale: resolveLocale(session.metadata?.locale),
            // Additive (2026-10-12): names the processor, as the Payments.AI arm does.
            payment_gateway: "stripe",
            amount_cents: amount,
            amount_variant: type,
            payment_intent_id: upsell2Payment.id,
            email,
            // No-optin arm marker so palm no-optin upsells are separable from the
            // email arm in PostHog (mirrors the FE purchase + client funnel events).
            email_gate: session.metadata?.noemail === "1" ? "off" : "on",
            // Checkout-source marker inherited from the main session, so retargeting
            // (and recovery) revenue can include this upsell, not just the main offer.
            src: session.metadata?.src ?? null,
          },
        });

        const customerEmail = email || session.customer_email;

        (async () => {
          try {
            // First check if shipping already exists (Path A — reused from Upsell 1)
            let conversation =
              await getConversationByStripeSession(checkoutSessionId);

            if (!conversation?.shipping2Line1 && !conversation?.shippingLine1) {
              // Path B — shipping form will be submitted separately; wait for it
              logger.info(
                "Upsell2 1-click: No shipping yet, waiting 3 seconds for form submission...",
              );
              await new Promise((resolve) => setTimeout(resolve, 3000));
              conversation =
                await getConversationByStripeSession(checkoutSessionId);
            }

            if (!conversation?.shipping2Line1 && !conversation?.shippingLine1) {
              logger.info(
                "Upsell2 1-click: Shipping still not found, retrying in 2 seconds...",
              );
              await new Promise((resolve) => setTimeout(resolve, 2000));
              conversation =
                await getConversationByStripeSession(checkoutSessionId);
            }

            const hasShipping2 = !!conversation?.shipping2Line1;
            const hasShipping1 = !!conversation?.shippingLine1;

            if (hasShipping2 && conversation) {
              try {
                await stripe.paymentIntents.update(upsell2Payment.id, {
                  metadata: {
                    product: "manifestation_bracelet",
                    type,
                    bracelet,
                    originalSession: checkoutSessionId,
                    shipping_name: conversation.shipping2Name || "",
                    shipping_line1: conversation.shipping2Line1 || "",
                    shipping_line2: conversation.shipping2Line2 || "",
                    shipping_city: conversation.shipping2City || "",
                    shipping_state: conversation.shipping2State || "",
                    shipping_postal: conversation.shipping2Postal || "",
                    shipping_country: conversation.shipping2Country || "",
                  },
                });
                logger.info(
                  "Upsell2 1-click: Updated Stripe with shipping2 metadata",
                );
              } catch (stripeErr) {
                logger.error(
                  "Upsell2 1-click: Failed to update Stripe metadata:",
                  stripeErr,
                );
              }
            } else if (hasShipping1 && conversation) {
              try {
                await stripe.paymentIntents.update(upsell2Payment.id, {
                  metadata: {
                    product: "manifestation_bracelet",
                    type,
                    bracelet,
                    originalSession: checkoutSessionId,
                    shipping_name: conversation.shippingName || "",
                    shipping_line1: conversation.shippingLine1 || "",
                    shipping_line2: conversation.shippingLine2 || "",
                    shipping_city: conversation.shippingCity || "",
                    shipping_state: conversation.shippingState || "",
                    shipping_postal: conversation.shippingPostal || "",
                    shipping_country: conversation.shippingCountry || "",
                  },
                });
                logger.info(
                  "Upsell2 1-click: Updated Stripe with shipping1 metadata (reused)",
                );
              } catch (stripeErr) {
                logger.error(
                  "Upsell2 1-click: Failed to update Stripe metadata:",
                  stripeErr,
                );
              }
            }

            if (customerEmail) {
              addUpsell2Subscriber({
                email: customerEmail,
                name: firstName,
                stripeOrderId: upsell2Payment.id,
                tags: fbifyAweberTags(
                  session.metadata?.noemail === "1"
                    ? ["seer-within-upsell2", `bracelet-${type}`, "noemail"]
                    : ["seer-within-upsell2", `bracelet-${type}`],
                  funnel,
                ).concat(upsell2BraceletTags(bracelet)),
                bracelet,
                shipping:
                  hasShipping2 && conversation
                    ? {
                        name: conversation.shipping2Name || "",
                        line1: conversation.shipping2Line1 || "",
                        line2: conversation.shipping2Line2 || "",
                        city: conversation.shipping2City || "",
                        state: conversation.shipping2State || "",
                        postal: conversation.shipping2Postal || "",
                        country: conversation.shipping2Country || "",
                      }
                    : hasShipping1 && conversation
                      ? {
                          name: conversation.shippingName || "",
                          line1: conversation.shippingLine1 || "",
                          line2: conversation.shippingLine2 || "",
                          city: conversation.shippingCity || "",
                          state: conversation.shippingState || "",
                          postal: conversation.shippingPostal || "",
                          country: conversation.shippingCountry || "",
                        }
                      : undefined,
              })
                .then(() => {
                  logger.info(
                    "Upsell2 1-click: AWeber subscriber added to list 6939683",
                  );
                })
                .catch((err) =>
                  logger.error("Upsell2 1-click: AWeber error:", err),
                );
            }
          } catch (bgErr) {
            logger.error("Upsell2 1-click: Background task error:", bgErr);
          }
        })();

        return res.json({
          success: true,
          paymentIntentId: upsell2Payment.id,
        });
      } else if (
        upsell2Payment.status === "requires_action" ||
        upsell2Payment.status === "requires_confirmation"
      ) {
        logger.info(
          "Upsell2: Payment requires action, falling back to checkout",
        );
        return res.json({ success: false, fallback: true });
      } else {
        return res.json({ success: false, fallback: true });
      }
    } catch (error: any) {
      logger.error("Upsell2 charge error:", error?.message || error);
      if (upsell2ChargeAttempted) {
        recordPaymentAttempt({
          gateway: "stripe",
          step: "upsell2",
          initiator: "mit",
          result: error?.code === "authentication_required" ? "needs_action" : "declined",
          amountCents: upsell2AttemptCents,
          processorRef: error?.payment_intent?.id ?? null,
          orderRef: upsell2AttemptOrder,
          declineReason: [error?.code, error?.decline_code].filter(Boolean).join(" · ") || String(error?.message ?? "error"),
          email: upsell2AttemptEmail,
          funnel: upsell2AttemptFunnel,
        });
      }

      const fallbackCodes = [
        "card_declined",
        "authentication_required",
        "payment_intent_unexpected_state",
        "payment_intent_authentication_failure",
      ];

      if (fallbackCodes.includes(error?.code)) {
        return res.json({ success: false, fallback: true });
      }

      return res.json({ success: false, fallback: true });
    }
  });

  app.post(
    "/api/upsell2/fallback-checkout",
    async (req: Request, res: Response) => {
      try {
        const parseResult = upsell2FallbackSchema.safeParse(req.body);
        if (!parseResult.success) {
          return res.status(400).json({
            error:
              "Invalid request: " +
              parseResult.error.errors.map((e) => e.message).join(", "),
          });
        }

        const { email, firstName, bucket, originalSessionId, type, funnel } =
          parseResult.data;
        const trackdeskClickId = req.body?.trackdeskClickId as string | undefined;
        // `amount` is resolved AFTER the retrieve below, from the order's inherited
        // locale (stale-cookie safe). The PAI and no-Stripe branches return before it.
        // /fb Upsell 2 stone test: the bracelet the page showed (see /api/upsell2/charge).
        const bracelet = await upsell2ChargeBracelet(parseResult.data.bracelet, originalSessionId);
        const braceletInfo = u2BraceletInfo(bracelet);

        // A Payments.AI order: the second chance is OUR card page (see upsell 1). A stone rides
        // the URL (the card page sends it back with the payment); manifestation adds nothing.
        if (isPaiOrderId(originalSessionId)) {
          return res.json({
            url: `/pai/pay?${new URLSearchParams({
              order: originalSessionId,
              step: "upsell2",
              type,
              ...(bracelet !== "manifestation" ? { bracelet } : {}),
            }).toString()}`,
          });
        }

        if (!stripe) {
          logger.warn("Stripe not configured - returning mock URL");
          return res.json({
            url: `${funnelPath("/success", funnel)}?upsell2=true&session_id=${encodeURIComponent(originalSessionId)}&fallback_session_id=mock_fallback`,
          });
        }

        // Today's "Manifestation Bracelet (Attuned)" / "(Standard)" for arm A and every other
        // funnel; the stone's own name for a stone (shared/u2Bracelets.ts).
        const baseProductName = braceletInfo.hostedName[type];

        // Inherit the no-optin flag from the original purchase so a fallback
        // upsell-2 charge is marked internally like the 1-click path. `src` rides
        // the same retrieve, and defaults to off on a lookup error — under-counting
        // the recovery campaign rather than over-claiming for it.
        let inheritNoemail = false;
        let inheritSrc: CheckoutSrc | null = null;
        // The offer-page marker (`rtfmt`) rides the same retrieve; EMPTY on every
        // other order and on a lookup error.
        let inheritRtfmt: { rtfmt?: string } = {};
        // The /fb-read instrument rides the SAME retrieve and fails the same way: on a
        // lookup error it stays undefined and fbSuffix() falls back to " - TEA".
        let inheritReadDevice: string | undefined;
        // Order currency + language ride the SAME retrieve; default to today's
        // behaviour (USD / English) on a lookup error.
        let inheritCurrency: string = "usd";
        let inheritLocale: LocaleCode = "en";
        try {
          const orig = await stripe.checkout.sessions.retrieve(originalSessionId);
          inheritNoemail = orig.metadata?.noemail === "1";
          inheritSrc = normaliseSrc(orig.metadata?.src);
          inheritRtfmt = retargetOfferMetadata(orig.metadata?.src, orig.metadata?.rtfmt);
          inheritReadDevice = readDeviceFromSession(orig);
          inheritCurrency = orig.currency ?? "usd";
          inheritLocale = resolveLocale(orig.metadata?.locale);
        } catch (e) {
          logger.warn("Upsell2 fallback: noemail/src/device lookup failed (non-fatal)", e);
        }
        // U2 price in the ORIGINAL order's table, from the locale inherited above
        // (stale-cookie safe). USD orders ⇒ 4700/3000; fr-FR/it-IT match it; a CZK order
        // gets its real price, not 4700 haléř.
        const u2FallbackTable = localePriceTable(inheritLocale);
        const amount = u2FallbackTable
          ? type === "full"
            ? u2FallbackTable.u2FullCents
            : u2FallbackTable.u2DownsellCents
          : type === "full"
            ? 4700
            : 3000;
        // Built AFTER the retrieve so it can carry the instrument.
        const productName = `${baseProductName}${fbSuffix(funnel, inheritReadDevice)}`;

        const session = await stripe.checkout.sessions.create({
          customer_email: email,
          payment_method_types: ["card"],
          // Match the ORIGINAL order's language on the hosted page.
          locale: requestStripeLocale(inheritLocale),
          line_items: [
            {
              price_data: {
                currency: inheritCurrency,
                product_data: {
                  // Stones are English-only (/fb), so their names never reach the catalog.
                  name: customerProductName(braceletInfo.successTitle, productName, inheritLocale),
                  description: customerLineDescription(braceletInfo.hostedLine, inheritLocale),
                },
                unit_amount: amount,
              },
              quantity: 1,
            },
          ],
          mode: "payment",
          payment_intent_data: {
            description: productName,
            metadata: {
              product: "manifestation_bracelet",
              type,
              bracelet,
              originalSession: originalSessionId,
              firstName,
              email,
              ...(funnel && { funnel }),
              ...(inheritNoemail && { noemail: "1" }),
              ...(inheritSrc && { src: inheritSrc }),
              ...inheritRtfmt,
              ...localeMetadata(inheritLocale),
            },
          },
          shipping_address_collection: {
            allowed_countries: shippingCountries(["US", "CA", "GB", "AU", "NZ", "SG"], inheritLocale) as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[],
          },
          success_url: `${getBaseUrl(req)}${funnelPath("/success", funnel)}?upsell2=true&session_id=${encodeURIComponent(originalSessionId)}&fallback_session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${getBaseUrl(req)}${funnelPath("/welcome2", funnel)}?session_id=${encodeURIComponent(originalSessionId)}&declined=true`,
          metadata: {
            app: "the-seer-within",
            product: "manifestation_bracelet",
            type,
            // Read back by /api/upsell2/confirm-fallback and the webhook's purchase event.
            bracelet,
            originalSession: originalSessionId,
            firstName,
            ...(email && { email }),
            bucket,
            ...(funnel && { funnel }),
            ...(trackdeskClickId && { trackdeskClickId }),
            ...(inheritNoemail && { noemail: "1" }),
            ...(inheritSrc && { src: inheritSrc }),
            ...inheritRtfmt,
            ...localeMetadata(inheritLocale),
          },
        });

        return res.json({ url: session.url });
      } catch (error) {
        logger.error("Upsell2 fallback checkout error:", error);
        return res.status(500).json({ error: "Checkout failed" });
      }
    },
  );

  app.post("/api/upsell2/shipping", async (req: Request, res: Response) => {
    try {
      const parseResult = shippingWithSessionSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          error:
            "Invalid request: " +
            parseResult.error.errors.map((e) => e.message).join(", "),
        });
      }

      const { sessionId, address } = parseResult.data;

      const saved = await saveShipping2Address(sessionId, address);

      if (!saved) {
        logger.error("Upsell2 shipping save FAILED — 0 rows updated", { sessionId, address });
        return res.status(500).json({ error: "Failed to save shipping address — session not found" });
      }

      logger.info("Upsell2 bracelet shipping saved to DB:", {
        sessionId,
        address,
        createdAt: new Date().toISOString(),
      });

      // Non-blocking: Update AWeber and Stripe with shipping data now that it's saved
      (async () => {
        try {
          const conversation = await getConversationByStripeSession(sessionId);
          if (!conversation) return;

          // Update AWeber with shipping data (update_existing: true handles dedup)
          if (
            conversation.upsell2Purchased &&
            conversation.upsell2PaymentId &&
            conversation.email
          ) {
            let shipping2Funnel: FunnelId = undefined;
            // Carry the no-optin flag from the upsell-2 charge so a fallback
            // buyer (whose first AWeber add happens here) still gets tagged.
            let shipping2Noemail = false;
            // A Payments.AI upsell: funnel from its payment_attempts row.
            const paiUpsell2 = isPaiOrderId(conversation.upsell2PaymentId);
            if (paiUpsell2) {
              shipping2Funnel = await funnelForPaiPayment(conversation.upsell2PaymentId);
            } else if (stripe) {
              try {
                const pi = await stripe.paymentIntents.retrieve(
                  conversation.upsell2PaymentId,
                );
                shipping2Funnel = parseFunnel(pi.metadata?.funnel);
                shipping2Noemail = pi.metadata?.noemail === "1";
              } catch (err) {
                logger.warn(
                  "Upsell2 shipping save: could not retrieve PaymentIntent for funnel lookup",
                  err,
                );
              }
            }

            addUpsell2Subscriber({
              email: conversation.email,
              name: conversation.firstName || undefined,
              stripeOrderId: conversation.upsell2PaymentId,
              tags: fbifyAweberTags(
                [
                  "seer-within-upsell2",
                  `bracelet-${conversation.upsell2Type || "full"}`,
                  "shipping-confirmed",
                  ...(shipping2Noemail ? ["noemail"] : []),
                ],
                shipping2Funnel,
              )
                .concat(paiUpsell2 ? [PAI_TAG] : [])
                .concat(upsell2BraceletTags(conversation.upsell2Bracelet)),
              bracelet: conversation.upsell2Bracelet ?? undefined,
              shipping: {
                name: address.name,
                line1: address.line1,
                line2: address.line2 || "",
                city: address.city,
                state: address.state,
                postal: address.postal,
                country: address.country,
              },
            })
              .then(() => {
                logger.info(
                  "Upsell2 shipping save: AWeber subscriber updated with shipping",
                );
              })
              .catch((err) =>
                logger.error(
                  "Upsell2 shipping save: AWeber update error:",
                  err,
                ),
              );
          }

          // Update the upsell payment with shipping — on Payments.AI for a `txn_…`
          // upsell (same seven keys), on the Stripe PaymentIntent otherwise.
          if (conversation.upsell2PaymentId && isPaiOrderId(conversation.upsell2PaymentId)) {
            await attachShippingToPaiPayment(conversation.upsell2PaymentId, address);
          } else if (stripe && conversation.upsell2PaymentId) {
            try {
              await stripe.paymentIntents.update(
                conversation.upsell2PaymentId,
                {
                  metadata: {
                    product: "manifestation_bracelet",
                    type: conversation.upsell2Type || "full",
                    // A metadata update MERGES keys, but keep the bracelet in the same write
                    // as the address so the shipper reads both off one object.
                    bracelet: conversation.upsell2Bracelet || "manifestation",
                    originalSession: sessionId,
                    shipping_name: address.name,
                    shipping_line1: address.line1,
                    shipping_line2: address.line2 || "",
                    shipping_city: address.city,
                    shipping_state: address.state,
                    shipping_postal: address.postal,
                    shipping_country: address.country,
                  },
                },
              );
              logger.info(
                "Upsell2 shipping save: Updated Stripe payment with shipping metadata",
              );
            } catch (stripeErr) {
              logger.error(
                "Upsell2 shipping save: Failed to update Stripe metadata:",
                stripeErr,
              );
            }
          }
        } catch (bgErr) {
          logger.error(
            "Upsell2 shipping save: Background AWeber/Stripe update error:",
            bgErr,
          );
        }
      })();

      return res.json({ success: true });
    } catch (error) {
      logger.error("Upsell2 shipping save error:", error);
      return res.status(500).json({ error: "Failed to save address" });
    }
  });

  // Verify and confirm fallback upsell2 purchase (server-side Stripe verification)
  app.post(
    "/api/upsell2/confirm-fallback",
    async (req: Request, res: Response) => {
      logger.info("=== UPSELL2 CONFIRM-FALLBACK ENDPOINT CALLED ===");
      logger.info("Request body:", JSON.stringify(req.body));

      try {
        const { originalSessionId, fallbackSessionId } = req.body;

        if (!originalSessionId) {
          logger.info("Missing originalSessionId");
          return res.status(400).json({ error: "Missing originalSessionId" });
        }

        // If no Stripe, just mark as purchased (dev mode)
        if (!stripe) {
          logger.info("No Stripe configured - dev mode");
          await markUpsell2Purchased(
            originalSessionId,
            "fallback_checkout_dev",
            4700,
            "full",
          );
          return res.json({ success: true });
        }

        if (!fallbackSessionId) {
          logger.info("Missing fallbackSessionId");
          return res.status(400).json({ error: "Missing fallbackSessionId" });
        }

        logger.info(`Retrieving Stripe session: ${fallbackSessionId}`);
        const session =
          await stripe.checkout.sessions.retrieve(fallbackSessionId);

        logger.info("Session payment_status:", session.payment_status);
        logger.info("Session metadata:", JSON.stringify(session.metadata));

        if (session.payment_status !== "paid") {
          logger.info("Payment not completed");
          return res.status(400).json({ error: "Payment not completed" });
        }

        // Verify this session is for manifestation bracelet product
        if (session.metadata?.product !== "manifestation_bracelet") {
          logger.info("Invalid session - wrong product metadata");
          return res.status(400).json({ error: "Invalid session" });
        }

        // Verify session is tied to the original checkout session
        if (session.metadata?.originalSession !== originalSessionId) {
          logger.info(
            `Session mismatch: expected ${originalSessionId}, got ${session.metadata?.originalSession}`,
          );
          return res.status(400).json({ error: "Session mismatch" });
        }

        const braceletType = session.metadata?.type || "full";
        // /fb Upsell 2 stone test: the bracelet the hosted checkout was created for (absent on
        // every order before the test ⇒ manifestation). The product check above is unchanged.
        const bracelet: U2Bracelet = parseU2Bracelet(session.metadata?.bracelet);
        const amount =
          session.amount_total || (braceletType === "full" ? 4700 : 3000);

        // Mark upsell2 as purchased in DB
        logger.info(
          `Marking upsell2 purchased for session ${originalSessionId}, payment ${session.payment_intent}`,
        );
        await markUpsell2Purchased(
          originalSessionId,
          session.payment_intent as string,
          amount,
          braceletType,
          bracelet,
        );
        logger.info("markUpsell2Purchased completed");

        // Save shipping address from fallback checkout to database
        // Try multiple Stripe API paths for shipping data (varies by API version)
        const sessionAny = session as any;
        logger.info(
          "Session shipping_details:",
          JSON.stringify(sessionAny.shipping_details),
        );
        logger.info(
          "Session collected_information:",
          JSON.stringify(sessionAny.collected_information),
        );
        logger.info("Session shipping:", JSON.stringify(sessionAny.shipping));

        const shippingDetails =
          sessionAny.shipping_details ||
          sessionAny.collected_information?.shipping_details ||
          sessionAny.shipping;
        logger.info(
          "Extracted shippingDetails:",
          JSON.stringify(shippingDetails),
        );

        if (shippingDetails?.address) {
          try {
            await saveShipping2Address(originalSessionId, {
              name: shippingDetails.name || "",
              line1: shippingDetails.address?.line1 || "",
              line2: shippingDetails.address?.line2 || undefined,
              city: shippingDetails.address?.city || "",
              state: shippingDetails.address?.state || "",
              postal: shippingDetails.address?.postal_code || "",
              country: shippingDetails.address?.country || "",
            });
            logger.info(
              `Saved shipping2 address from fallback checkout for session ${originalSessionId}`,
            );
          } catch (shippingErr) {
            logger.error(
              "Failed to save fallback shipping2 address:",
              shippingErr,
            );
          }
        } else {
          logger.warn(
            `No shipping details found in fallback session ${fallbackSessionId}`,
          );
        }

        // Add to AWeber upsell2 paid list with shipping details (non-blocking)
        // Fall back to DB conversation email if Stripe session email is null
        const conversation =
          await getConversationByStripeSession(originalSessionId);
        const customerEmail =
          session.customer_details?.email ||
          session.customer_email ||
          session.metadata?.email ||
          conversation?.email;
        const customerName =
          session.metadata?.firstName || conversation?.firstName;
        logger.info(
          `AWeber upsell2 - email: ${customerEmail}, name: ${customerName}`,
        );

        const upsell2FallbackFunnel: FunnelId =
          parseFunnel(session.metadata?.funnel);

        if (customerEmail) {
          addUpsell2Subscriber({
            email: customerEmail,
            name: customerName,
            stripeOrderId: session.payment_intent as string,
            tags: fbifyAweberTags(
              ["seer-within-upsell2", `bracelet-${braceletType}`],
              upsell2FallbackFunnel,
            ).concat(upsell2BraceletTags(bracelet)),
            bracelet,
            shipping: shippingDetails?.address
              ? {
                  name: shippingDetails.name || "",
                  line1: shippingDetails.address?.line1 || "",
                  line2: shippingDetails.address?.line2 || "",
                  city: shippingDetails.address?.city || "",
                  state: shippingDetails.address?.state || "",
                  postal: shippingDetails.address?.postal_code || "",
                  country: shippingDetails.address?.country || "",
                }
              : undefined,
          })
            .then(() => {
              logger.info("AWeber upsell2 subscriber added successfully");
            })
            .catch((err) =>
              logger.error("AWeber upsell2 fallback list error:", err),
            );
        } else {
          logger.info("No customer email found anywhere - skipping AWeber");
        }

        logger.info("=== UPSELL2 CONFIRM-FALLBACK SUCCESS ===");
        return res.json({ success: true });
      } catch (error) {
        logger.error("Upsell2 confirm fallback error:", error);
        return res.status(500).json({ error: "Failed to confirm purchase" });
      }
    },
  );

  // ============================================
  // FACEBOOK CONVERSIONS API
  // ============================================

  const fbEventSchema = z.object({
    eventName: z.string().min(1),
    eventId: z.string().min(1),
    eventSourceUrl: z.string().optional(),
    userAgent: z.string().optional(),
    fbc: z.string().optional(),
    fbp: z.string().optional(),
    email: z.string().email().optional(),
    firstName: z.string().optional(),
    value: z.number().optional(),
    currency: z.string().optional(),
    content_name: z.string().optional(),
    content_category: z.string().optional(),
  });

  app.post("/api/fb-event", async (req: Request, res: Response) => {
    try {
      const parseResult = fbEventSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          error:
            "Invalid request: " +
            parseResult.error.errors.map((e) => e.message).join(", "),
        });
      }

      const {
        eventName,
        eventId,
        eventSourceUrl,
        userAgent,
        fbc,
        fbp,
        email,
        firstName,
        value,
        currency,
        content_name,
        content_category,
      } = parseResult.data;

      const forwarded = req.headers["x-forwarded-for"];
      const clientIpAddress =
        typeof forwarded === "string"
          ? forwarded.split(",")[0]?.trim()
          : req.socket.remoteAddress || undefined;

      const result = await sendFacebookEvent({
        eventName,
        eventId,
        eventSourceUrl,
        value,
        currency,
        contentName: content_name,
        contentCategory: content_category,
        userData: {
          email,
          firstName,
          userAgent,
          clientIpAddress,
          fbc,
          fbp,
        },
      });

      return res.json(result);
    } catch (error) {
      logger.error("FB event error:", error);
      return res.status(500).json({ error: "Failed to send event" });
    }
  });

  // ─── Soulmate Sketch Funnel ───────────────────────────────────────────────

  // POST /api/soulmate/lead — capture landing form submit on /soulmate.
  // Non-blocking: response returns immediately so client can navigate to
  // /soulmate/process without waiting on AWeber.
  app.post("/api/soulmate/lead", async (req: Request, res: Response) => {
    const {
      email,
      firstName,
      lastName,
      preference,
      ageRange,
      ethnicity,
      birthMonth,
      birthDay,
      birthYear,
      landerPath,
      utmSource,
      utmCampaign,
      utmMedium,
    } = req.body as {
      email?: string;
      firstName?: string;
      lastName?: string;
      preference?: string;
      ageRange?: string;
      ethnicity?: string;
      birthMonth?: string;
      birthDay?: string;
      birthYear?: string;
      landerPath?: string;
      utmSource?: string;
      utmCampaign?: string;
      utmMedium?: string;
    };

    if (!email || !firstName) {
      return res.status(400).json({ success: false, error: "email and firstName required" });
    }

    // Mint a single intake-resume token per form submit. AWeber drip emails
    // embed this in their CTA URLs (?t=<token>) so the cold-link click can
    // hydrate the sales page without re-asking the user for DOB/preferences.
    // 30-day expiry comfortably covers Joel's 11-day, 7-email sequence plus
    // ~19 days of late-clicker grace before the lead is treated as cold.
    // Revoked on sketch purchase + email unsubscribe.
    const intakeToken = randomUUID();
    const intakeTokenExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    addSoulmateLeadSubscriber({
      email,
      firstName,
      lastName,
      preference,
      ageRange,
      ethnicity,
      birthMonth,
      birthDay,
      birthYear,
      landerPath,
      utmSource,
      utmCampaign,
      utmMedium,
      intakeToken,
    }).catch((err) => logger.error("Soulmate lead AWeber error (non-blocking):", err));

    // Mirror to Kit alongside AWeber, tagged "soulmate". Uses a dedicated
    // soulmate form (KIT_SOULMATE_FORM_ID) when set, else falls back to the
    // default KIT_FORM_ID. Non-blocking; no-ops when Kit is unconfigured.
    addLeadToKit({
      email,
      firstName,
      tags: ["soulmate"],
      formId: process.env.KIT_SOULMATE_FORM_ID,
    }).catch((err) => logger.error("Soulmate lead Kit error (non-blocking):", err));

    // Mirror into the Resend audience, tagged lander="soulmate" (non-blocking).
    // No-ops unless RESEND_API_KEY + RESEND_AUDIENCE_ID are set.
    addContactToResendAudience({
      email,
      firstName,
      lastName,
      lander: "soulmate",
    }).catch((err) => logger.error("Soulmate lead Resend audience error (non-blocking):", err));

    // V2 handoff: create a passwordless Evelyn account so the user can claim
    // 5 free chat minutes whether or not they purchase the sketch. Existing
    // accounts get a magic-link instead of a duplicate. Fire-and-forget — must
    // never block the form-submit response (which the client is awaiting before
    // navigating to /soulmate/process).
    createSoulmateLanderV2Account({
      email,
      firstName,
      lastName,
      landerPath,
      utmSource,
      utmCampaign,
      utmMedium,
      ipAddress: extractClientIp(req),
      userAgent: extractUserAgent(req),
      birthMonth,
      birthDay,
      birthYear,
      preference,
      ageRange,
      ethnicity,
      intakeToken,
      intakeTokenExpiresAt,
    }).catch((err) => logger.error("Soulmate V2 handoff error (non-blocking):", err));

    return res.json({ success: true });
  });

  // GET /api/soulmate/intake/:token — resolves an AWeber drip CTA token back
  // to the original /soulmate form intake so the sales page can hydrate
  // sessionStorage.soulmate_form without re-asking the user. Returns:
  //   200 { firstName, email, birthMonth, birthDay, birthYear, preference, ageRange, ethnicity }
  //        when token valid + not expired + not revoked
  //   410 { code: 'expired' | 'revoked' | 'not_found' }
  //        client treats all 3 as "show the re-enter banner on /soulmate"
  // PII consideration: response contains email + DOB + preference. Treat the
  // token as a low-stakes bearer credential — leaking it lets a recipient see
  // those fields. Acceptable risk for lead-nurture; tighten with per-send
  // tokens later if needed.
  app.get("/api/soulmate/intake/:token", async (req: Request, res: Response) => {
    const { soulmateLanderSessions } = await import("@shared/schema");
    const { db } = await import("./lib/db");
    const { eq } = await import("drizzle-orm");

    const token = String(req.params.token || "").trim();
    if (!token) {
      return res.status(410).json({ code: "not_found" });
    }

    try {
      const row = await db
        .select({
          email: soulmateLanderSessions.email,
          firstName: soulmateLanderSessions.firstName,
          lastName: soulmateLanderSessions.lastName,
          birthMonth: soulmateLanderSessions.birthMonth,
          birthDay: soulmateLanderSessions.birthDay,
          birthYear: soulmateLanderSessions.birthYear,
          preference: soulmateLanderSessions.preference,
          ageRange: soulmateLanderSessions.ageRange,
          ethnicity: soulmateLanderSessions.ethnicity,
          intakeTokenExpiresAt: soulmateLanderSessions.intakeTokenExpiresAt,
          intakeTokenRevokedAt: soulmateLanderSessions.intakeTokenRevokedAt,
        })
        .from(soulmateLanderSessions)
        .where(eq(soulmateLanderSessions.intakeToken, token))
        .limit(1);

      if (!row[0]) {
        return res.status(410).json({ code: "not_found" });
      }

      const r = row[0];
      if (r.intakeTokenRevokedAt) {
        return res.status(410).json({ code: "revoked" });
      }
      if (r.intakeTokenExpiresAt && r.intakeTokenExpiresAt < new Date()) {
        return res.status(410).json({ code: "expired" });
      }

      return res.json({
        email: r.email,
        firstName: r.firstName,
        lastName: r.lastName,
        birthMonth: r.birthMonth,
        birthDay: r.birthDay,
        birthYear: r.birthYear,
        preference: r.preference,
        ageRange: r.ageRange,
        ethnicity: r.ethnicity,
      });
    } catch (err) {
      logger.error("Soulmate intake resolver error:", err);
      return res.status(500).json({ code: "server_error" });
    }
  });

  // POST /api/soulmate/upsell-declined — tag existing AWeber subscriber so
  // the drip can send a recovery offer. Fire-and-forget.
  app.post("/api/soulmate/upsell-declined", async (req: Request, res: Response) => {
    const { email, product } = req.body as {
      email?: string;
      product?: "soulmate_bracelet" | "soulmate_love_tuner";
    };

    if (!email || (product !== "soulmate_bracelet" && product !== "soulmate_love_tuner")) {
      return res.status(400).json({ success: false, error: "email and valid product required" });
    }

    tagSoulmateDeclinedUpsell({ email, declinedProduct: product })
      .catch((err) => logger.error("Soulmate decline tag error (non-blocking):", err));

    return res.json({ success: true });
  });

  // POST /api/soulmate/checkout — create Stripe session for sketch purchase
  app.post("/api/soulmate/checkout", async (req: Request, res: Response) => {
    try {
      const { email, firstName, priceCents, posthogDistinctId } = req.body as {
        email: string;
        firstName: string;
        priceCents: number;
        posthogDistinctId?: string;
      };

      const validPrices = [2800, 4200, 5500];
      const amount = validPrices.includes(Number(priceCents)) ? Number(priceCents) : 4200;

      if (!stripe) {
        logger.warn("Stripe not configured — returning mock URL");
        return res.json({ url: `/soulmate/gift` });
      }

      const customers = await stripe.customers.list({ email, limit: 1 });
      let customer = customers.data[0];
      if (!customer) {
        customer = await stripe.customers.create({ email, name: firstName });
      }

      const sharedMetadata: Record<string, string> = {
        firstName,
        email,
        app: "the-seer-within",
        product: "soulmate_sketch",
      };
      if (posthogDistinctId) sharedMetadata.posthogDistinctId = posthogDistinctId;

      const session = await stripe.checkout.sessions.create({
        customer: customer.id,
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: "Psychic Soulmate Love Sketch & Reading",
                description: `Complete soulmate sketch for ${firstName} — 24hr delivery`,
              },
              unit_amount: amount,
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        payment_intent_data: {
          description: "Soulmate Sketch Reading",
          setup_future_usage: "off_session",
          metadata: sharedMetadata,
        },
        success_url: `${getBaseUrl(req)}/soulmate/gift?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${getBaseUrl(req)}/soulmate`,
        metadata: sharedMetadata,
      });

      return res.json({ url: session.url });
    } catch (error) {
      logger.error("Soulmate checkout error:", error);
      return res.status(500).json({ error: "Checkout failed" });
    }
  });

  // GET /api/soulmate/shipping?email=X — returns saved shipping (or null) for upsell 2 to skip the form
  app.get("/api/soulmate/shipping", async (req: Request, res: Response) => {
    const email = String(req.query.email || "").toLowerCase();
    if (!email) return res.json({ shipping: null });
    try {
      const order = await getSoulmateOrderByEmail(email);
      if (!order || !order.shippingLine1) return res.json({ shipping: null });
      return res.json({
        shipping: {
          name: order.shippingName,
          line1: order.shippingLine1,
          line2: order.shippingLine2,
          city: order.shippingCity,
          state: order.shippingState,
          postal: order.shippingPostal,
          country: order.shippingCountry,
          phone: order.shippingPhone,
        },
      });
    } catch (error) {
      logger.error("Soulmate shipping lookup error:", error);
      return res.json({ shipping: null });
    }
  });

  // POST /api/soulmate/upsell/charge — 1-click charge $47 for bracelet
  app.post("/api/soulmate/upsell/charge", async (req: Request, res: Response) => {
    try {
      const { sessionId, email, firstName, shipping, billing, billingSameAsShipping, posthogDistinctId } = req.body as {
        sessionId: string;
        email: string;
        firstName: string;
        shipping?: ShippingPayload;
        billing?: BillingPayload;
        billingSameAsShipping?: boolean;
        posthogDistinctId?: string;
      };

      if (!shipping || !shipping.line1 || !shipping.city || !shipping.state || !shipping.postal || !shipping.country) {
        return res.status(400).json({ success: false, error: "Shipping address required" });
      }

      // Persist shipping immediately so a Stripe decline still leaves the address on file
      await upsertSoulmateOrderShipping({
        email,
        firstName,
        shipping,
        billing,
        billingSameAsShipping: billingSameAsShipping !== false,
      });

      if (!stripe) {
        return res.json({ success: false, fallback: true });
      }

      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ["payment_intent", "payment_intent.payment_method"],
      });

      if (session.payment_status !== "paid") {
        return res.json({ success: false, fallback: true, error: "Session not paid" });
      }

      if (
        email &&
        session.customer_email &&
        session.customer_email.toLowerCase() !== email.toLowerCase()
      ) {
        return res.status(403).json({ success: false, error: "Session ownership failed" });
      }

      if (!session.customer || !session.payment_intent) {
        return res.json({ success: false, fallback: true });
      }

      const customerId =
        typeof session.customer === "string" ? session.customer : session.customer.id;

      const stripeShipping = {
        name: shipping.name,
        phone: shipping.phone || undefined,
        address: {
          line1: shipping.line1,
          line2: shipping.line2 || undefined,
          city: shipping.city,
          state: shipping.state,
          postal_code: shipping.postal,
          country: shipping.country,
        },
      };

      // Persist shipping on the Stripe Customer so future PaymentIntents auto-populate
      try {
        await stripe.customers.update(customerId, { shipping: stripeShipping });
      } catch (err) {
        logger.warn("Stripe customer.shipping update failed (non-blocking):", err);
      }

      const paymentIntent = session.payment_intent as Stripe.PaymentIntent;

      if (paymentIntent.status !== "succeeded") {
        return res.json({ success: false, fallback: true });
      }

      let paymentMethodId: string | null = null;
      if (typeof paymentIntent.payment_method === "string") {
        paymentMethodId = paymentIntent.payment_method;
      } else if (
        paymentIntent.payment_method &&
        typeof paymentIntent.payment_method === "object"
      ) {
        paymentMethodId = paymentIntent.payment_method.id;
      }

      const upsell1Metadata: Record<string, string> = {
        firstName,
        email,
        app: "the-seer-within",
        product: "soulmate_bracelet",
        // Required by Stripe webhook to (a) recognize this PI as a 1-click upsell
        // (vs a main-purchase PI side-effect) and (b) construct the FB event_id
        // `upsell_sm_<sketch_session_id>` matching the browser-side fire.
        originalSession: sessionId,
      };
      if (posthogDistinctId) upsell1Metadata.posthogDistinctId = posthogDistinctId;

      if (!paymentMethodId) {
        // Fall back to Stripe checkout
        const fallback = await stripe.checkout.sessions.create({
          customer: customerId,
          payment_method_types: ["card"],
          line_items: [
            {
              price_data: {
                currency: "usd",
                product_data: { name: "Rose Quartz Soulmate Attraction Bracelet" },
                unit_amount: 4700,
              },
              quantity: 1,
            },
          ],
          mode: "payment",
          shipping_address_collection: { allowed_countries: ["US", "CA", "GB", "AU", "NZ", "IE", "SG"] },
          success_url: `${getBaseUrl(req)}/soulmate/gift2?session_id=${sessionId}`,
          cancel_url: `${getBaseUrl(req)}/soulmate/gift?session_id=${sessionId}`,
          metadata: upsell1Metadata,
        });
        return res.json({ success: false, fallback: true, url: fallback.url });
      }

      let charged: Stripe.PaymentIntent;
      try {
        charged = await stripe.paymentIntents.create({
          amount: 4700,
          currency: "usd",
          customer: customerId,
          payment_method: paymentMethodId,
          off_session: true,
          confirm: true,
          description: "Rose Quartz Soulmate Attraction Bracelet",
          shipping: stripeShipping,
          // flow:"1click" only on the off-session PI — the shared upsell1Metadata
          // (also used by the fallback Checkout above) stays unmarked so the
          // webhook fires the FB event once per path, never twice.
          metadata: { ...upsell1Metadata, flow: "1click" },
        });
      } catch (chargeError) {
        // Off-session charge failed (declined card, India mandate, anti-fraud, etc.).
        // Fall back to hosted Stripe Checkout with shipping pre-attached so the user
        // doesn't re-enter the address they just filled in on our form. AWeber +
        // soulmate_orders writes for this path live in the Stripe webhook
        // (checkout.session.completed handler in server/routes/webhooks.ts).
        logger.warn("Soulmate upsell off-session charge failed, creating fallback Checkout:", chargeError);
        const fallback = await stripe.checkout.sessions.create({
          customer: customerId,
          payment_method_types: ["card"],
          line_items: [
            {
              price_data: {
                currency: "usd",
                product_data: { name: "Rose Quartz Soulmate Attraction Bracelet" },
                unit_amount: 4700,
              },
              quantity: 1,
            },
          ],
          mode: "payment",
          billing_address_collection: "auto",
          payment_intent_data: {
            shipping: stripeShipping,
            metadata: upsell1Metadata,
            description: "Rose Quartz Soulmate Attraction Bracelet",
          },
          success_url: `${getBaseUrl(req)}/soulmate/gift2?session_id=${sessionId}`,
          cancel_url: `${getBaseUrl(req)}/soulmate/gift?session_id=${sessionId}`,
          metadata: upsell1Metadata,
        });
        return res.json({ success: false, fallback: true, url: fallback.url });
      }

      await recordSoulmatePurchase({
        email,
        product: "bracelet",
        paymentIntentId: charged.id,
        amountCents: 4700,
      });

      posthog.capture({
        distinctId: posthogDistinctId || email,
        event: 'purchase_completed',
        properties: {
          funnel: 'soulmate',
          step: 'upsell1',
          product: 'soulmate_bracelet',
          payment_method: 'stripe_1click',
          amount_cents: 4700,
          payment_intent_id: charged.id,
          email,
        },
      });

      // AWeber: shipping is guaranteed valid here (validated above + Stripe
      // Customer.shipping already updated). Fire-and-forget.
      addSoulmateUpsell1Subscriber({
        email,
        firstName,
        stripeOrderId: charged.id,
        purchaseAmountCents: 4700,
        shipping,
      }).catch((err) => logger.error("AWeber Soulmate Upsell1 error (non-blocking):", err));

      return res.json({ success: true });
    } catch (error) {
      logger.error("Soulmate upsell charge error:", error);
      return res.json({ success: false, fallback: true });
    }
  });

  // POST /api/soulmate/upsell2/charge — 1-click charge $79 for Love Tuner
  app.post("/api/soulmate/upsell2/charge", async (req: Request, res: Response) => {
    try {
      const { sessionId, email, firstName, shipping: bodyShipping, billing, billingSameAsShipping, posthogDistinctId } = req.body as {
        sessionId: string;
        email: string;
        firstName: string;
        shipping?: ShippingPayload;
        billing?: BillingPayload;
        billingSameAsShipping?: boolean;
        posthogDistinctId?: string;
      };

      // Reuse-or-collect: if client didn't pass shipping, load from DB. Reject if neither.
      let shipping: ShippingPayload | null = bodyShipping || null;
      if (!shipping) {
        const existing = await getSoulmateOrderByEmail(email);
        if (existing && existing.shippingLine1) {
          shipping = {
            name: existing.shippingName || firstName,
            line1: existing.shippingLine1,
            line2: existing.shippingLine2 || undefined,
            city: existing.shippingCity || "",
            state: existing.shippingState || "",
            postal: existing.shippingPostal || "",
            country: existing.shippingCountry || "US",
            phone: existing.shippingPhone || undefined,
          };
        }
      } else {
        await upsertSoulmateOrderShipping({
          email,
          firstName,
          shipping,
          billing,
          billingSameAsShipping: billingSameAsShipping !== false,
        });
      }

      if (!shipping || !shipping.line1) {
        return res.status(400).json({ success: false, error: "Shipping address required" });
      }

      if (!stripe) {
        return res.json({ success: false, fallback: true });
      }

      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ["payment_intent", "payment_intent.payment_method"],
      });

      if (session.payment_status !== "paid") {
        return res.json({ success: false, fallback: true, error: "Session not paid" });
      }

      if (
        email &&
        session.customer_email &&
        session.customer_email.toLowerCase() !== email.toLowerCase()
      ) {
        return res.status(403).json({ success: false, error: "Session ownership failed" });
      }

      if (!session.customer || !session.payment_intent) {
        return res.json({ success: false, fallback: true });
      }

      const customerId =
        typeof session.customer === "string" ? session.customer : session.customer.id;

      const stripeShipping = {
        name: shipping.name,
        phone: shipping.phone || undefined,
        address: {
          line1: shipping.line1,
          line2: shipping.line2 || undefined,
          city: shipping.city,
          state: shipping.state,
          postal_code: shipping.postal,
          country: shipping.country,
        },
      };

      // Keep Stripe Customer.shipping in sync (no-op if same)
      try {
        await stripe.customers.update(customerId, { shipping: stripeShipping });
      } catch (err) {
        logger.warn("Stripe customer.shipping update failed (non-blocking):", err);
      }

      const paymentIntent = session.payment_intent as Stripe.PaymentIntent;

      if (paymentIntent.status !== "succeeded") {
        return res.json({ success: false, fallback: true });
      }

      let paymentMethodId: string | null = null;
      if (typeof paymentIntent.payment_method === "string") {
        paymentMethodId = paymentIntent.payment_method;
      } else if (
        paymentIntent.payment_method &&
        typeof paymentIntent.payment_method === "object"
      ) {
        paymentMethodId = paymentIntent.payment_method.id;
      }

      const upsell2Metadata: Record<string, string> = {
        firstName,
        email,
        app: "the-seer-within",
        product: "soulmate_love_tuner",
        // Required by Stripe webhook to (a) recognize this PI as a 1-click upsell
        // (vs a main-purchase PI side-effect) and (b) construct the FB event_id
        // `upsell2_<sketch_session_id>` matching the browser-side fire.
        originalSession: sessionId,
      };
      if (posthogDistinctId) upsell2Metadata.posthogDistinctId = posthogDistinctId;

      if (!paymentMethodId) {
        const fallback = await stripe.checkout.sessions.create({
          customer: customerId,
          payment_method_types: ["card"],
          line_items: [
            {
              price_data: {
                currency: "usd",
                product_data: { name: "528 Hz Frequency of Love Tuner Necklace" },
                unit_amount: 7900,
              },
              quantity: 1,
            },
          ],
          mode: "payment",
          shipping_address_collection: { allowed_countries: ["US", "CA", "GB", "AU", "NZ", "IE", "SG"] },
          success_url: `${getBaseUrl(req)}/soulmate/thank-you`,
          cancel_url: `${getBaseUrl(req)}/soulmate/gift2?session_id=${sessionId}`,
          metadata: upsell2Metadata,
        });
        return res.json({ success: false, fallback: true, url: fallback.url });
      }

      let charged: Stripe.PaymentIntent;
      try {
        charged = await stripe.paymentIntents.create({
          amount: 7900,
          currency: "usd",
          customer: customerId,
          payment_method: paymentMethodId,
          off_session: true,
          confirm: true,
          description: "528 Hz Frequency of Love Tuner Necklace",
          shipping: stripeShipping,
          // flow:"1click" only on the off-session PI (see bracelet note) so the
          // shared upsell2Metadata used by the fallback Checkout stays unmarked.
          metadata: { ...upsell2Metadata, flow: "1click" },
        });
      } catch (chargeError) {
        // Off-session charge failed (declined card, India mandate, anti-fraud, etc.).
        // Fall back to hosted Stripe Checkout with shipping pre-attached. AWeber +
        // soulmate_orders writes for this path live in the Stripe webhook
        // (checkout.session.completed handler in server/routes/webhooks.ts).
        logger.warn("Soulmate upsell2 off-session charge failed, creating fallback Checkout:", chargeError);
        const fallback = await stripe.checkout.sessions.create({
          customer: customerId,
          payment_method_types: ["card"],
          line_items: [
            {
              price_data: {
                currency: "usd",
                product_data: { name: "528 Hz Frequency of Love Tuner Necklace" },
                unit_amount: 7900,
              },
              quantity: 1,
            },
          ],
          mode: "payment",
          billing_address_collection: "auto",
          payment_intent_data: {
            shipping: stripeShipping,
            metadata: upsell2Metadata,
            description: "528 Hz Frequency of Love Tuner Necklace",
          },
          success_url: `${getBaseUrl(req)}/soulmate/thank-you`,
          cancel_url: `${getBaseUrl(req)}/soulmate/gift2?session_id=${sessionId}`,
          metadata: upsell2Metadata,
        });
        return res.json({ success: false, fallback: true, url: fallback.url });
      }

      await recordSoulmatePurchase({
        email,
        product: "tuner",
        paymentIntentId: charged.id,
        amountCents: 7900,
      });

      posthog.capture({
        distinctId: posthogDistinctId || email,
        event: 'purchase_completed',
        properties: {
          funnel: 'soulmate',
          step: 'upsell2',
          product: 'soulmate_love_tuner',
          payment_method: 'stripe_1click',
          amount_cents: 7900,
          payment_intent_id: charged.id,
          email,
        },
      });

      // AWeber: shipping at this point is either fresh from the form (Path B)
      // or rehydrated from the soulmate_orders DB row (Path A). Either way the
      // local `shipping` is the source of truth that was just used to charge.
      addSoulmateUpsell2Subscriber({
        email,
        firstName,
        stripeOrderId: charged.id,
        purchaseAmountCents: 7900,
        shipping,
      }).catch((err) => logger.error("AWeber Soulmate Upsell2 error (non-blocking):", err));

      return res.json({ success: true });
    } catch (error) {
      logger.error("Soulmate upsell2 charge error:", error);
      return res.json({ success: false, fallback: true });
    }
  });

  // POST /api/soulmate/upsell2/checkout — fallback Stripe checkout for Love Tuner
  app.post("/api/soulmate/upsell2/checkout", async (req: Request, res: Response) => {
    try {
      const { email, firstName } = req.body as { email: string; firstName: string };

      if (!stripe) {
        return res.json({ url: `/soulmate/thank-you` });
      }

      const customers = await stripe.customers.list({ email, limit: 1 });
      let customer = customers.data[0];
      if (!customer) {
        customer = await stripe.customers.create({ email, name: firstName });
      }

      const session = await stripe.checkout.sessions.create({
        customer: customer.id,
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: "528 Hz Frequency of Love Tuner Necklace",
                description: "Mindfulness necklace tuned to 528 Hz — the Love Frequency",
              },
              unit_amount: 7900,
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${getBaseUrl(req)}/soulmate/thank-you`,
        cancel_url: `${getBaseUrl(req)}/soulmate/gift2`,
        metadata: {
          firstName,
          email,
          app: "the-seer-within",
          product: "soulmate_love_tuner",
        },
      });

      return res.json({ url: session.url });
    } catch (error) {
      logger.error("Soulmate upsell2 checkout error:", error);
      return res.status(500).json({ error: "Checkout failed" });
    }
  });

  return httpServer;
}
