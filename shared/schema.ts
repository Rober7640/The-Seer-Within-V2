import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean, integer, timestamp, date, real, jsonb, index, uniqueIndex, primaryKey } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

/**
 * Which payment processor took the money. Added 2026-09-18 for the 50/50
 * Stripe-vs-Payments.AI split: both processors write the same `stripe_*` id
 * columns, so this is the only thing that separates the two arms when the test
 * is read. See `conversations.paymentGateway`.
 */
export type PaymentGateway = 'stripe' | 'paymentsai';

export const conversations = pgTable("conversations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull(),
  firstName: text("first_name").notNull(),
  location: text("location"),
  timeOfDay: text("time_of_day"),
  bucket: text("bucket"),
  subBucket: text("sub_bucket"),
  personName: text("person_name"),
  concern: text("concern"),
  deeperResponse: text("deeper_response"),
  vision: text("vision"),
  emotionalResponse: text("emotional_response"),
  blockSource: text("block_source"),
  commitmentResponse: text("commitment_response"),
  purchased: boolean("purchased").default(false),
  purchaseType: text("purchase_type"),
  objectionCount: integer("objection_count").default(0),
  conversationState: text("conversation_state"),
  messages: text("messages"),
  
  // Which processor actually took the money on this row: 'stripe' | 'paymentsai'.
  // NULL = rows written before 2026-09-18, every one of which is Stripe — but read
  // it as "unknown, assume stripe", never as a Payments.AI sale.
  //
  // 🔴 THE THREE COLUMNS BELOW ARE SHARED BY BOTH PROCESSORS. Payments.AI has no
  // session object, so its `txn_…` transaction id takes stripe_session_id's place,
  // its `cus_…` customer takes stripe_customer_id, and its `inst_…` instrument takes
  // stripe_payment_method_id. Nothing is lost — but you CANNOT tell the processors
  // apart from those values: Payments.AI customers are ALSO `cus_`-prefixed. This
  // column is the only reliable discriminator, and the 50/50 gateway test reads it.
  paymentGateway: text("payment_gateway"),

  // Stripe fields
  stripeSessionId: text("stripe_session_id"),
  stripeCustomerId: text("stripe_customer_id"),
  stripePaymentMethodId: text("stripe_payment_method_id"),
  // Which Stripe account created the IDs on this row ('A' primary / 'B' backup).
  // NULL = legacy rows predating the backup-account work → treat as 'A'. Stripe
  // object IDs only resolve against their creating account, so refunds/disputes/
  // reconciliation must use getStripeFor(this).
  stripeAccount: text("stripe_account"),
  mainPurchaseAmount: integer("main_purchase_amount"),
  // Buyer's phone as Stripe Checkout collected it (E.164, e.g. "+15555550123").
  // Collected on every V1 reading funnel's main checkout (root 2026-09-23; /fb,
  // /fb2, /gdn, /fb-palm, /fb-read, /fb-tarot 2026-09-24 — server/lib/checkoutPhone.ts).
  // NULL on rows written before that, and on rows from any other checkout.
  //
  // 🔴 Added 2026-09-23 — run improve-v1/add-conversations-phone-column-2026-09-23.sql
  // on a database BEFORE deploying this code to it: Drizzle selects every schema
  // column, so without the column every conversations read fails.
  phone: text("phone"),

  // Server-side "front-end payment actually completed" signal, stamped by the
  // Stripe checkout.session.completed webhook (browser-independent). The legacy
  // paid signal used by the price-test dashboard — purchased && upsell_offered —
  // UNDER-counts, because upsell_offered only flips when the buyer's browser
  // reaches /welcome1; a buyer who pays then closes the tab is real revenue that
  // never gets flagged and is indistinguishable from an abandoned cart. Nullable:
  // null on historical rows (dashboard falls back to the legacy signal) until a
  // one-time Stripe backfill stamps them.
  mainPaidAt: timestamp("main_paid_at"),

  // V1 price split test (variant assigned at lead capture, drives all price displays + Stripe charge)
  priceVariant: text("price_variant"),
  priceAmountCents: integer("price_amount_cents"),
  downsellAmountCents: integer("downsell_amount_cents"),
  upsell1AmountCents: integer("upsell1_amount_cents"),

  // The `ab_vid` visitor cookie this conversation came from — the bridge between a
  // LANDER-time experiment and the purchase it eventually produced.
  //
  // WHY THIS EXISTS. Every other V1 experiment (price, commitment gate, order bump)
  // assigns at LEAD CAPTURE, bucketed on the email hash, and its exposure row carries
  // `conversationId` — so tallyV1Main joins exposure→conversation directly and this
  // column is not needed. The tarot VERSION test (B smart-template vs C LLM opener)
  // cannot work that way: it changes the very FIRST chat message, so it must be
  // assigned before an email exists, on the anonymous visitor cookie instead.
  //
  // That leaves the exposure keyed on a visitor id and the purchase keyed on an email,
  // with nothing joining them. Writing the visitor id here at lead capture is that
  // join — and it has to be a COLUMN rather than an exposure-context field because
  // exposures are unique(experiment_key, subject_id) and written exactly once, at
  // lander time, when no conversation row exists yet to point at.
  //
  // Consequence for the numbers: the denominator is everyone who REACHED THE CHAT, not
  // everyone who left an email. That is the whole point here — B and C differ before
  // the email step (C asks an open question and reads the answer with the LLM; B
  // delivers the read and asks her name), so an email-time denominator would hide the
  // effect being measured.
  //
  // Nullable, no default, never back-filled: every existing row reads exactly as it
  // does today, and any funnel that does not set it is simply absent from this join.
  abVisitorId: text("ab_visitor_id"),

  // The belief lane (/fb?lane=<id>, shared/beliefLanes.ts) the lead came through.
  // NULL on every non-lane conversation and on every row before lanes shipped.
  // Written once at lead capture, first non-null write wins (server/lib/db.ts).
  // 🔴 Apply improve-v1/add-conversations-lane-column-2026-11-18.sql to a database
  // BEFORE deploying this code to it: Drizzle names every schema column in its
  // SELECTs and INSERTs, so without the column every conversations read fails.
  lane: text("lane"),

  // V1 ORDER BUMP ("double reading") — the extra chat turn between the buy CTA
  // and the Stripe redirect. Rides the SAME checkout session as the main offer
  // (one PaymentIntent, two line items), so it has no session/payment id of its
  // own — stripeSessionId above covers both lines.
  //
  // 🔴 bumpAmountCents is deliberately SEPARATE from mainPurchaseAmount, which
  // keeps meaning "the main offer alone" ($35). Folding the bump into it would
  // silently inflate the V1 price test and /admin/price-test, which both sum
  // main_purchase_amount as main-offer revenue. The experiment tally adds this
  // column back explicitly — see tallyV1Main in server/lib/experiments.ts.
  //
  // All four are nullable / default-false, so every existing row reads exactly
  // as it does today (no bump offered, no bump bought, no bump revenue).
  bumpOffered: boolean("bump_offered").default(false),
  bumpPurchased: boolean("bump_purchased").default(false),
  bumpBucket: text("bump_bucket"),
  bumpAmountCents: integer("bump_amount_cents"),

  // Upsell 1 tracking (Protection Ritual + Lava Stone)
  upsellOffered: boolean("upsell_offered").default(false),
  upsellPurchased: boolean("upsell_purchased").default(false),
  upsellPaymentId: text("upsell_payment_id"),
  upsellAmount: integer("upsell_amount"),
  
  // Upsell 2 tracking (Manifestation Bracelet)
  upsell2Offered: boolean("upsell2_offered").default(false),
  upsell2Purchased: boolean("upsell2_purchased").default(false),
  upsell2PaymentId: text("upsell2_payment_id"),
  upsell2Amount: integer("upsell2_amount"),
  upsell2Type: text("upsell2_type"),
  // Which bracelet Upsell 2 sold (/fb Upsell 2 stone test, v1_fb_u2_stone_2026):
  // 'manifestation' | 'crackle' | 'rose'. NULL ⇒ manifestation (every order before the test).
  // ⛔ Added by hand: improve-v1/add-conversations-upsell2-bracelet-column-2026-12-07.sql must be
  // applied BEFORE the deploy (Drizzle names every column, so every conversations read fails
  // without it). Never db:push.
  upsell2Bracelet: text("upsell2_bracelet"),
  
  // Shipping address (for upsell physical products)
  shippingName: text("shipping_name"),
  shippingLine1: text("shipping_line1"),
  shippingLine2: text("shipping_line2"),
  shippingCity: text("shipping_city"),
  shippingState: text("shipping_state"),
  shippingPostal: text("shipping_postal"),
  shippingCountry: text("shipping_country"),
  
  // Upsell 2 shipping address (if different from upsell 1)
  shipping2Name: text("shipping2_name"),
  shipping2Line1: text("shipping2_line1"),
  shipping2Line2: text("shipping2_line2"),
  shipping2City: text("shipping2_city"),
  shipping2State: text("shipping2_state"),
  shipping2Postal: text("shipping2_postal"),
  shipping2Country: text("shipping2_country"),

  // Thank-you page deck (v1_ty_deck_2026, 2026-12-08): a free Classic Rider-Waite deck,
  // $9.99 postage, charged 1-tap on the /fb thank-you page (server/lib/tyDeck.ts).
  // Its OWN columns, never shipping_* (Upsell 1's) or shipping2_* (Upsell 2's).
  // ty_deck_ships_with says which box it goes in: 'u1' (with the stone, shipping_*),
  // 'u2' (with the bracelet, shipping2_*) or 'fe' (on its own, ty_deck_ship_* below).
  // The ty_deck_ship_* address is filled ONLY for 'fe' (front-end-only) buyers.
  // All nullable, no default: every existing row reads exactly as before.
  // 🔴 Apply improve-v1/add-conversations-ty-deck-columns-2026-12-08.sql to a database
  // BEFORE deploying this code to it: Drizzle names every schema column in its
  // SELECTs and INSERTs, so without the columns every conversations read fails.
  tyDeckPurchased: boolean("ty_deck_purchased"),
  tyDeckPaymentId: text("ty_deck_payment_id"),
  tyDeckAmount: integer("ty_deck_amount"),
  tyDeckShipsWith: text("ty_deck_ships_with"),
  tyDeckPurchasedAt: timestamp("ty_deck_purchased_at"),
  tyDeckShipName: text("ty_deck_ship_name"),
  tyDeckShipLine1: text("ty_deck_ship_line1"),
  tyDeckShipLine2: text("ty_deck_ship_line2"),
  tyDeckShipCity: text("ty_deck_ship_city"),
  tyDeckShipState: text("ty_deck_ship_state"),
  tyDeckShipPostal: text("ty_deck_ship_postal"),
  tyDeckShipCountry: text("ty_deck_ship_country"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertConversationSchema = createInsertSchema(conversations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Conversation = typeof conversations.$inferSelect;

// ============================================================
// Chat Service Tables (Multi-Persona Support)
// ============================================================

// 1. Personas - Core persona configuration
export const personas = pgTable("personas", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slug: text("slug").notNull().unique(),
  displayName: text("display_name").notNull(),
  tagline: text("tagline"),
  description: text("description"),
  avatarUrl: text("avatar_url"),

  // Persona behavior
  baseSystemPrompt: text("base_system_prompt").notNull(),
  personality: text("personality"), // JSON: tone, style, specialties
  categories: text("categories"), // JSON array: ["love", "money", "purpose"]

  // Status
  isActive: boolean("is_active").default(true).notNull(),
  isDefault: boolean("is_default").default(false).notNull(),
  isFeatured: boolean("is_featured").default(false).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  accuracyRank: integer("accuracy_rank"),  // null = unranked; 1 = top of "Voted Most Accurate"

  // Per-persona pricing (fully admin-editable). Dollar-wallet model (2026-07-23):
  // a coin is a CENT. free_coins = free minutes × rate (897¢ = 3:00 @ $2.99/min);
  // coins_per_minute = CENTS per minute = $/min × 100 (299 = $2.99/min).
  freeCoins: integer("free_coins").default(897).notNull(),
  coinsPerMinute: integer("coins_per_minute").default(299).notNull(),
  customPricing: text("custom_pricing"), // JSON array: PricingTier[]

  // Session timeout (configurable per advisor, default 30 minutes)
  sessionTimeoutMinutes: integer("session_timeout_minutes").default(30).notNull(),

  // Per-persona AI model overrides (null = use global default from system_config)
  aiModel: text("ai_model"),        // conversation model override, e.g. "claude-sonnet-4-5-20250929"
  basicModel: text("basic_model"),   // greeting/summarization model override, e.g. "claude-haiku-4-5-20251001"

  // Per-persona email sender identity (used for follow-up and session timeout emails)
  fromEmail: text("from_email"),  // e.g. "evelyn@theseerwithin.com" — falls back to FOLLOW_UP_FROM_EMAIL env var
  fromName: text("from_name"),    // e.g. "Evelyn Cross" — falls back to FOLLOW_UP_FROM_NAME env var

  // Availability scheduling
  availabilitySchedule: text("availability_schedule"), // JSON: { timezone, windows: [{days, startTime, endTime}] }
  onlineOverride: text("online_override"),             // null | 'online' | 'offline'
  overrideExpiresAt: timestamp("override_expires_at"), // optional expiry for the override
  cyclicBreakSchedule: text("cyclic_break_schedule"),  // JSON: { enabled, availableMinutes, breakMinutes } — e.g. 30 min on, 7 min break

  // Social proof stats (admin-editable)
  yearsExperience: integer("years_experience"),  // e.g. 12 — shown on persona card
  readingsCount: integer("readings_count"),       // e.g. 3200 — shown on persona card

  // Reviews & ratings (admin-managed)
  overallRating: real("overall_rating"),  // e.g. 4.8 — admin-set display rating

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_personas_active_sort").on(table.isActive, table.sortOrder),
]);

// 1b. Persona Reviews - Admin-managed testimonials displayed on persona profiles
export const personaReviews = pgTable("persona_reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  personaId: varchar("persona_id").notNull().references(() => personas.id, { onDelete: "cascade" }),

  reviewerName: text("reviewer_name").notNull(),
  reviewText: text("review_text"),          // optional — reviewer may leave no text
  starRating: integer("star_rating").notNull(), // 1–5

  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_persona_reviews_persona_created").on(table.personaId, table.createdAt),
]);

// 2. Persona Prompts - Versioned prompts per persona with A/B testing
export const personaPrompts = pgTable("persona_prompts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  personaId: varchar("persona_id").notNull().references(() => personas.id, { onDelete: "cascade" }),

  promptType: text("prompt_type").notNull(), // system, greeting, summary, context_injection
  promptContent: text("prompt_content").notNull(),
  version: integer("version").default(1).notNull(),
  isActive: boolean("is_active").default(true).notNull(),

  // A/B testing
  variantLabel: text("variant_label"), // "A", "B", etc.
  trafficPercent: integer("traffic_percent").default(100).notNull(),

  createdBy: varchar("created_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 3. Users - Authenticated user accounts
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  firstName: text("first_name").notNull(),
  location: text("location"),

  // Age confirmation (18+ gate)
  confirmed18Plus: boolean("confirmed_18_plus").default(false).notNull(),
  confirmed18PlusAt: timestamp("confirmed_18_plus_at"),

  // Email verification
  emailVerified: boolean("email_verified").default(false).notNull(),
  verificationToken: text("verification_token"),
  verificationTokenExpiry: timestamp("verification_token_expiry"),

  // Wallet balance in CENTS (a coin is a cent; dollar-wallet model 2026-07-23).
  // Minutes are derived per-guide: cents ÷ that guide's coins_per_minute(cents/min).
  coinBalance: integer("coin_balance").default(0).notNull(),
  totalCoinsUsed: integer("total_coins_used").default(0).notNull(),
  // Welcome free-coin grant marker — stamped once when the sign-up welcome grant is
  // applied (at registration when ENABLE_FREE_MINS_AT_REGISTRATION is on for the funnel,
  // otherwise at /verify-email). Idempotency guard so the grant fires exactly once even
  // if the reg-time flag is toggled between a user's registration and verification.
  welcomeCoinsGrantedAt: timestamp("welcome_coins_granted_at"),

  // Multi-persona
  defaultPersonaId: varchar("default_persona_id").references(() => personas.id, { onDelete: "set null" }),

  // Account status
  accountStatus: text("account_status").default("active").notNull(), // active, suspended, banned, flagged_for_review
  lastLoginAt: timestamp("last_login_at"),

  // Suspension tracking
  suspensionReason: text("suspension_reason"),
  suspendedAt: timestamp("suspended_at"),
  suspendedBy: varchar("suspended_by"),

  // Password reset
  passwordResetToken: text("password_reset_token"),
  passwordResetExpiry: timestamp("password_reset_expiry"),
  passwordChangedAt: timestamp("password_changed_at"),

  // Fraud detection / device tracking
  registrationIp: text("registration_ip"),
  lastLoginIp: text("last_login_ip"),
  registrationUserAgent: text("registration_user_agent"),
  deviceFingerprint: text("device_fingerprint"),
  accountFlags: text("account_flags"), // JSON array: ["ip_flagged", "manual_review", etc.]

  // Migration from funnel
  migratedFromConversationId: varchar("migrated_from_conversation_id"),

  // FB-attribution funnel — set once at signup based on entry surface
  // ('aiden' for /aiden quiz, 'evelyn' for /evelyn lander). Null for V1
  // and direct /login signups. Read server-side by fireV2PurchaseEvent
  // to decide whether to fire and how to set event_source_url.
  signupFunnel: text("signup_funnel"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_users_last_login").on(table.lastLoginAt),
  index("idx_users_account_status").on(table.accountStatus),
]);

// 4. Chat Sessions - Individual conversation sessions
export const chatSessions = pgTable("chat_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  personaId: varchar("persona_id").notNull().references(() => personas.id, { onDelete: "cascade" }),

  startedAt: timestamp("started_at").defaultNow().notNull(),
  endedAt: timestamp("ended_at"),
  durationSeconds: integer("duration_seconds").default(0).notNull(),
  coinsCharged: integer("coins_charged").default(0).notNull(),
  // Portion of coins_charged that came from a promo grant (rest came from real balance).
  // Lets endChatSession refund over-billing back to the correct source (real first, then promo).
  promoCoinsCharged: integer("promo_coins_charged").default(0).notNull(),
  status: text("status").default("active").notNull(), // active, ended, out_of_credits

  lastTopic: text("last_topic"),
  lastBucket: text("last_bucket"),
  lastHeartbeatAt: timestamp("last_heartbeat_at"),
  lastMessageAt: timestamp("last_message_at"),

  // A/B testing - which prompt variant was used
  promptVariantId: varchar("prompt_variant_id"),

  // Snapshot of pricing applied to this session (JSON, for audit)
  pricingApplied: text("pricing_applied"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  // Heartbeat and cleanup query: WHERE status = 'active' AND ended_at IS NULL
  index("idx_chat_sessions_status_ended").on(table.status, table.endedAt),
  // Session lookup per user: WHERE user_id = ? AND persona_id = ? AND status = 'active'
  index("idx_chat_sessions_user_persona_status").on(table.userId, table.personaId, table.status),
  // Session list per user: WHERE user_id = ?
  index("idx_chat_sessions_user_id").on(table.userId),
  // Cleanup query on idle sessions
  index("idx_chat_sessions_last_message").on(table.lastMessageAt),
]);

// 5. Chat Messages - Individual messages in sessions
export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull().references(() => chatSessions.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),

  role: text("role").notNull(), // user, assistant
  content: text("content").notNull(),
  inputTokens: integer("input_tokens").default(0),
  outputTokens: integer("output_tokens").default(0),

  // TRUE for rows copied from a prior session by "Continue Reading" so the model
  // has context — NOT words spoken in this session. Exclude from transcript
  // analytics, message counts, and memory extraction (2026-07-14 churn fix).
  isContextCopy: boolean("is_context_copy").default(false).notNull(),

  sentAt: timestamp("sent_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  // Most critical: fetching all messages for a session (memory manager, chat history)
  index("idx_chat_messages_session_sent").on(table.sessionId, table.sentAt),
  index("idx_chat_messages_user").on(table.userId),
]);

// 5b. Saved Messages - User-bookmarked messages
export const savedMessages = pgTable("saved_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  messageId: varchar("message_id").notNull().references(() => chatMessages.id, { onDelete: "cascade" }),
  sessionId: varchar("session_id").notNull().references(() => chatSessions.id, { onDelete: "cascade" }),
  savedAt: timestamp("saved_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("idx_saved_messages_user_message").on(table.userId, table.messageId),
  index("idx_saved_messages_user_session").on(table.userId, table.sessionId),
]);

// 6. User Memory - Persistent conversation context (per-persona)
export const userMemory = pgTable("user_memory", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  personaId: varchar("persona_id").references(() => personas.id, { onDelete: "set null" }),

  memoryType: text("memory_type").notNull(), // session_summary, long_term_context
  summary: text("summary").notNull(),
  fullContext: text("full_context"), // JSON stringified details

  sourceSessionId: varchar("source_session_id").references(() => chatSessions.id, { onDelete: "set null" }),
  importance: integer("importance").default(5).notNull(), // 1-10
  category: text("category"), // love, money, purpose, general

  expiresAt: timestamp("expires_at"), // Deprecated: retention is now activity-based (inactive users 6+ months)
  lastAccessedAt: timestamp("last_accessed_at").defaultNow(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  // Primary filter: load memories for a user+persona, ordered by importance
  index("idx_user_memory_user_persona").on(table.userId, table.personaId),
  // Cleanup: find all memories for inactive users
  index("idx_user_memory_user_id").on(table.userId),
]);

// 7. Credit Purchases - Transaction log
export const creditPurchases = pgTable("credit_purchases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  personaId: varchar("persona_id").references(() => personas.id, { onDelete: "set null" }),

  packageType: text("package_type").notNull(), // "starter", "popular", "best_value", "premium"
  coinsPurchased: integer("coins_purchased").notNull(),
  bonusCoins: integer("bonus_coins").default(0).notNull(),
  priceUsd: integer("price_usd").notNull(), // in cents

  stripeSessionId: text("stripe_session_id"),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  // Which Stripe account created these IDs ('A' primary / 'B' backup). NULL =
  // legacy rows → treat as 'A'. See getStripeFor() for tag-aware lookups.
  stripeAccount: text("stripe_account"),
  paypalOrderId: varchar('paypal_order_id', { length: 64 }),
  paypalCaptureId: varchar('paypal_capture_id', { length: 64 }),
  status: text("status").default("pending").notNull(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_credit_purchases_user_status").on(table.userId, table.status),
  index("idx_credit_purchases_stripe").on(table.stripeSessionId),
  index("idx_credit_purchases_paypal").on(table.paypalOrderId),
]);

// 8. Admin Users - Super admin accounts
export const adminUsers = pgTable("admin_users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").default("super_admin").notNull(),
  displayName: text("display_name").notNull(),
  lastLoginAt: timestamp("last_login_at"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 9. System Config - Global settings & prompts
export const systemConfig = pgTable("system_config", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  configKey: text("config_key").notNull().unique(),
  configValue: text("config_value").notNull(),
  configType: text("config_type").notNull(), // text, number, json, prompt
  description: text("description"),
  lastEditedBy: varchar("last_edited_by").references(() => adminUsers.id),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ============================================================
// Persona Safety, Intent & Follow-Up Tables
// ============================================================

// 10. Safety Violations - Universal safety logging
export const safetyViolations = pgTable("safety_violations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").references(() => chatSessions.id, { onDelete: "set null" }),
  userId: varchar("user_id").references(() => users.id, { onDelete: "set null" }),
  personaId: varchar("persona_id").references(() => personas.id, { onDelete: "set null" }),

  violationType: text("violation_type").notNull(), // crisis, inappropriate, prompt_injection, harassment, gibberish, non_english, minor
  userMessage: text("user_message").notNull(),
  systemResponse: text("system_response").notNull(),

  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),

  flaggedForReview: boolean("flagged_for_review").default(false).notNull(),
  reviewedAt: timestamp("reviewed_at"),
  reviewNotes: text("review_notes"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_safety_violations_user_created").on(table.userId, table.createdAt),
  index("idx_safety_violations_type_created").on(table.violationType, table.createdAt),
  index("idx_safety_violations_flagged").on(table.flaggedForReview, table.createdAt),
]);

// 11. Persona Intent Configs - Per-persona intent/bucket/character configuration
export const personaIntentConfigs = pgTable("persona_intent_configs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  personaId: varchar("persona_id").notNull().references(() => personas.id, { onDelete: "cascade" }),
  specialty: text("specialty").notNull(), // tarot, astrology, mediumship, etc.

  conversationBuckets: text("conversation_buckets").notNull(), // JSON array
  intents: text("intents").notNull(), // JSON array
  characterRules: text("character_rules").notNull(), // JSON object

  version: integer("version").default(1).notNull(),
  isActive: boolean("is_active").default(true).notNull(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_persona_intent_configs_persona").on(table.personaId, table.isActive, table.version),
]);

// 12. Conversation States - Per-session conversation tracking
export const conversationStates = pgTable("conversation_states", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull().references(() => chatSessions.id, { onDelete: "cascade" }),
  personaId: varchar("persona_id").notNull().references(() => personas.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),

  currentBucket: text("current_bucket"),
  turnCount: integer("turn_count").default(0).notNull(),
  detectedIntents: text("detected_intents"), // JSON array

  userEngagement: text("user_engagement").default("medium").notNull(), // high, medium, low
  lastIntentConfidence: real("last_intent_confidence").default(0.5).notNull(),

  bucketTransitions: text("bucket_transitions"), // JSON array

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("idx_conversation_states_session").on(table.sessionId),
  index("idx_conversation_states_user_persona").on(table.userId, table.personaId, table.createdAt),
]);

// 13. Follow-Up Emails - Re-engagement email tracking
export const followUpEmails = pgTable("follow_up_emails", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  personaId: varchar("persona_id").notNull().references(() => personas.id, { onDelete: "cascade" }),
  lastSessionId: varchar("last_session_id").references(() => chatSessions.id, { onDelete: "set null" }),

  recipientEmail: text("recipient_email").notNull(),
  subject: text("subject").notNull(),
  bodyHtml: text("body_html").notNull(),
  bodyText: text("body_text").notNull(),

  status: text("status").default("pending").notNull(), // pending, sent, failed, bounced
  sentAt: timestamp("sent_at"),
  deliveryStatus: text("delivery_status"),
  resendEmailId: text("resend_email_id"),

  opened: boolean("opened").default(false).notNull(),
  clicked: boolean("clicked").default(false).notNull(),
  openedAt: timestamp("opened_at"),
  clickedAt: timestamp("clicked_at"),

  sequenceNumber: integer("sequence_number").default(1).notNull(), // 1=day2, 2=day5, 3=day7

  generatedBy: text("generated_by").default("claude-haiku").notNull(),
  generationTokens: integer("generation_tokens"),
  daysSinceLastSession: integer("days_since_last_session"),

  unsubscribeToken: text("unsubscribe_token").notNull().unique(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_follow_up_emails_user_persona").on(table.userId, table.personaId, table.createdAt),
  index("idx_follow_up_emails_status").on(table.status, table.sentAt),
]);

// 14. User Follow-Up Preferences - Per-user email preferences
export const userFollowUpPreferences = pgTable("user_follow_up_preferences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),

  enableFollowUps: boolean("enable_follow_ups").default(true).notNull(),
  followUpDays: integer("follow_up_days").default(2).notNull(),
  maxFollowUpsPerMonth: integer("max_follow_ups_per_month").default(4).notNull(),

  followUpsSentThisMonth: integer("follow_ups_sent_this_month").default(0).notNull(),
  lastFollowUpSentAt: timestamp("last_follow_up_sent_at"),

  unsubscribedAt: timestamp("unsubscribed_at"),
  unsubscribeReason: text("unsubscribe_reason"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_user_follow_up_prefs_enabled").on(table.enableFollowUps, table.lastFollowUpSentAt),
]);

// 15. Magic Link Tokens - One-click re-engagement login from follow-up emails
export const magicLinkTokens = pgTable("magic_link_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  token: text("token").notNull().unique(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  personaId: varchar("persona_id").notNull().references(() => personas.id, { onDelete: "cascade" }),
  personaSlug: text("persona_slug").notNull(), // denormalised for fast redirect
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),               // null = not yet used
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_magic_link_tokens_user").on(table.userId, table.expiresAt),
]);

// 15b. Promo Grants - per-persona promotional coin wallets (e.g. the 6/6 launch promo).
// A separate pot the billing path spends BEFORE users.coin_balance, scoped to one
// persona, that expires after the campaign window. Real balances are never touched.
// Reusable across campaigns via campaign_tag (one active grant per user+persona+campaign).
export const promoGrants = pgTable("promo_grants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  personaId: varchar("persona_id").notNull().references(() => personas.id, { onDelete: "cascade" }),
  campaignTag: text("campaign_tag").notNull(), // e.g. 'promo-6-6' — groups a campaign's grants

  coinsGranted: integer("coins_granted").notNull(),       // original grant (e.g. 360 = 6 min)
  coinsRemaining: integer("coins_remaining").notNull(),   // spent down by the billing path
  coinsSpent: integer("coins_spent").default(0).notNull(),// running total spent (audit)

  expiresAt: timestamp("expires_at").notNull(),           // use-it-or-lose-it window
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  // Spend lookup: WHERE user_id=? AND persona_id=? AND expires_at>now AND coins_remaining>0
  index("idx_promo_grants_user_persona").on(table.userId, table.personaId),
  // No-double-grant safeguard for the one-time seeding script (ON CONFLICT DO NOTHING)
  uniqueIndex("idx_promo_grants_unique").on(table.userId, table.personaId, table.campaignTag),
]);

// 16. Session Feedback - User-submitted ratings after a session
export const sessionFeedback = pgTable("session_feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull().references(() => chatSessions.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  personaId: varchar("persona_id").notNull().references(() => personas.id, { onDelete: "cascade" }),

  starRating: integer("star_rating").notNull(), // 1–5
  feedbackText: text("feedback_text"),           // optional written feedback

  // Moderation
  approved: boolean("approved").default(false).notNull(),
  displayName: text("display_name"),             // null = opted out; set = user chose to show their name

  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_session_feedback_persona").on(table.personaId, table.createdAt),
  index("idx_session_feedback_user").on(table.userId, table.createdAt),
  uniqueIndex("idx_session_feedback_unique_session").on(table.sessionId),
]);

// 17. Top-Up Emails - Credit replenishment email tracking
export const topupEmails = pgTable("topup_emails", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  personaId: varchar("persona_id").references(() => personas.id, { onDelete: "set null" }), // last persona used

  // Segment that triggered this email
  segment: text("segment").notNull(), // 'empty_tank' | 'free_tier_dropoff' | 'loyal_refill' | 'dormant_low_balance'

  recipientEmail: text("recipient_email").notNull(),
  subject: text("subject").notNull(),
  bodyHtml: text("body_html").notNull(),
  bodyText: text("body_text").notNull(),

  coinBalanceAtSend: integer("coin_balance_at_send").notNull(),

  status: text("status").default("pending").notNull(), // pending, sent, failed
  sentAt: timestamp("sent_at"),
  resendEmailId: text("resend_email_id"),

  generatedBy: text("generated_by").default("claude-haiku").notNull(),
  generationTokens: integer("generation_tokens"),

  unsubscribeToken: text("unsubscribe_token").notNull().unique(),

  openedAt: timestamp("opened_at"),
  clickedAt: timestamp("clicked_at"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_topup_emails_user_created").on(table.userId, table.createdAt),
  index("idx_topup_emails_status").on(table.status, table.sentAt),
]);

// 18. Migration Drip Emails - V1→V2 migration email sequence tracking
export const migrationDripEmails = pgTable("migration_drip_emails", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),

  sequenceNumber: integer("sequence_number").notNull(), // 1, 2, or 3
  recipientEmail: text("recipient_email").notNull(),
  subject: text("subject").notNull(),
  bodyHtml: text("body_html").notNull(),
  bodyText: text("body_text").notNull(),

  status: text("status").default("pending").notNull(), // pending, sent, failed
  sentAt: timestamp("sent_at"),
  resendEmailId: text("resend_email_id"),

  generatedBy: text("generated_by").default("claude-haiku").notNull(),
  generationTokens: integer("generation_tokens"),

  openedAt: timestamp("opened_at"),
  clickedAt: timestamp("clicked_at"),

  unsubscribeToken: text("unsubscribe_token").unique(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_migration_drip_user_seq").on(table.userId, table.sequenceNumber),
  index("idx_migration_drip_status").on(table.status, table.sentAt),
]);

// 19. Aiden Follow-Up Emails - Nurture sequences for Aiden users.
// Two drip tracks share this table, discriminated by sequence_type:
//   - 'unverified'           : +10m / +24h / +48h from magic-register (pre-verification)
//   - 'verified_nopurchase'  : +1h  / +25h / +49h from verification (post-verify, pre-purchase)
export const aidenFollowupEmails = pgTable("aiden_followup_emails", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),

  // Discriminator for which drip this row belongs to. DB default preserves pre-existing rows
  // on the original unverified track; inserts explicitly set this from here on.
  sequenceType: text("sequence_type").default("unverified").notNull(), // 'unverified' | 'verified_nopurchase'

  sequenceNumber: integer("sequence_number").notNull(), // 1, 2, or 3
  scheduledFor: timestamp("scheduled_for").notNull(),

  recipientEmail: text("recipient_email").notNull(),
  subject: text("subject").notNull(),
  bodyHtml: text("body_html").notNull(),
  bodyText: text("body_text").notNull(),

  status: text("status").default("pending").notNull(), // pending, sent, failed, skipped
  sentAt: timestamp("sent_at"),
  resendEmailId: text("resend_email_id"),

  attemptCount: integer("attempt_count").default(0).notNull(),
  errorMessage: text("error_message"),

  openedAt: timestamp("opened_at"),
  clickedAt: timestamp("clicked_at"),

  unsubscribeToken: text("unsubscribe_token").unique(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_aiden_followup_user_seq").on(table.userId, table.sequenceNumber),
  index("idx_aiden_followup_status_scheduled").on(table.status, table.scheduledFor),
  index("idx_aiden_followup_type_status_scheduled").on(table.sequenceType, table.status, table.scheduledFor),
]);

// 21. Evelyn Follow-Up Emails - Nurture sequences for /evelyn lander signups.
// Two drip tracks share this table, discriminated by sequence_type:
//   - 'unverified'           : +10m / +24h / +48h from lander signup (pre-verification)
//   - 'verified_nopurchase'  : +1h  / +25h / +49h from verification (post-verify, pre-purchase)
// Mirrors aiden_followup_emails in shape but is independent (different persona,
// different scheduling triggers, different env-flag gates).
export const evelynFollowupEmails = pgTable("evelyn_followup_emails", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),

  sequenceType: text("sequence_type").default("unverified").notNull(), // 'unverified' | 'verified_nopurchase'

  sequenceNumber: integer("sequence_number").notNull(), // 1, 2, or 3
  scheduledFor: timestamp("scheduled_for").notNull(),

  recipientEmail: text("recipient_email").notNull(),
  subject: text("subject").notNull(),
  bodyHtml: text("body_html").notNull(),
  bodyText: text("body_text").notNull(),

  status: text("status").default("pending").notNull(), // pending, sent, failed, skipped
  sentAt: timestamp("sent_at"),
  resendEmailId: text("resend_email_id"),

  attemptCount: integer("attempt_count").default(0).notNull(),
  errorMessage: text("error_message"),

  openedAt: timestamp("opened_at"),
  clickedAt: timestamp("clicked_at"),

  unsubscribeToken: text("unsubscribe_token").unique(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_evelyn_followup_user_seq").on(table.userId, table.sequenceNumber),
  index("idx_evelyn_followup_status_scheduled").on(table.status, table.scheduledFor),
  index("idx_evelyn_followup_type_status_scheduled").on(table.sequenceType, table.status, table.scheduledFor),
]);

// 20. Email Suppression - Central list of every email that's opted out.
// Populated by: public /unsubscribe (partner emails), our own token-click unsubs,
// Resend bounce webhooks, Resend spam-complaint webhooks. Single source of truth
// for CAN-SPAM compliance exports to partners (GPBL, etc.).
export const emailSuppression = pgTable("email_suppression", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(), // lowercased + trimmed before insert
  reason: text("reason").notNull(),
  // 'user_unsubscribed' | 'bounced' | 'spam_complaint' | 'partner_unsub'
  source: text("source").notNull(),
  // 'theseerwithin' | 'gpbl' | 'resend' | 'aweber_import' | 'other'
  userId: varchar("user_id").references(() => users.id, { onDelete: "set null" }),
  suppressedAt: timestamp("suppressed_at").defaultNow().notNull(),
}, (table) => [
  index("idx_email_suppression_suppressed_at").on(table.suppressedAt),
]);

// ============================================================
// Insert Schemas (Zod validation)
// ============================================================

export const insertPersonaSchema = createInsertSchema(personas).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPersonaPromptSchema = createInsertSchema(personaPrompts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertChatSessionSchema = createInsertSchema(chatSessions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

export const insertUserMemorySchema = createInsertSchema(userMemory).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCreditPurchaseSchema = createInsertSchema(creditPurchases).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAdminUserSchema = createInsertSchema(adminUsers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSystemConfigSchema = createInsertSchema(systemConfig).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSafetyViolationSchema = createInsertSchema(safetyViolations).omit({
  id: true,
  createdAt: true,
});

export const insertPersonaReviewSchema = createInsertSchema(personaReviews).omit({
  id: true,
  createdAt: true,
});

export const insertPersonaIntentConfigSchema = createInsertSchema(personaIntentConfigs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertConversationStateSchema = createInsertSchema(conversationStates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertFollowUpEmailSchema = createInsertSchema(followUpEmails).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserFollowUpPreferenceSchema = createInsertSchema(userFollowUpPreferences).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSessionFeedbackSchema = createInsertSchema(sessionFeedback).omit({
  id: true,
  createdAt: true,
});

export const insertTopupEmailSchema = createInsertSchema(topupEmails).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// ============================================================
// Type Exports
// ============================================================

export type Persona = typeof personas.$inferSelect;
export type InsertPersona = z.infer<typeof insertPersonaSchema>;

export type PersonaPrompt = typeof personaPrompts.$inferSelect;
export type InsertPersonaPrompt = z.infer<typeof insertPersonaPromptSchema>;

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type ChatSession = typeof chatSessions.$inferSelect;
export type InsertChatSession = z.infer<typeof insertChatSessionSchema>;

export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;

export type UserMemory = typeof userMemory.$inferSelect;
export type InsertUserMemory = z.infer<typeof insertUserMemorySchema>;

export type CreditPurchase = typeof creditPurchases.$inferSelect;
export type InsertCreditPurchase = z.infer<typeof insertCreditPurchaseSchema>;

export type AdminUser = typeof adminUsers.$inferSelect;
export type InsertAdminUser = z.infer<typeof insertAdminUserSchema>;

export type SystemConfig = typeof systemConfig.$inferSelect;
export type InsertSystemConfig = z.infer<typeof insertSystemConfigSchema>;

export type SafetyViolation = typeof safetyViolations.$inferSelect;
export type InsertSafetyViolation = z.infer<typeof insertSafetyViolationSchema>;

export type PersonaIntentConfig = typeof personaIntentConfigs.$inferSelect;
export type InsertPersonaIntentConfig = z.infer<typeof insertPersonaIntentConfigSchema>;

export type ConversationState = typeof conversationStates.$inferSelect;
export type InsertConversationState = z.infer<typeof insertConversationStateSchema>;

export type FollowUpEmail = typeof followUpEmails.$inferSelect;
export type InsertFollowUpEmail = z.infer<typeof insertFollowUpEmailSchema>;

export type UserFollowUpPreference = typeof userFollowUpPreferences.$inferSelect;
export type InsertUserFollowUpPreference = z.infer<typeof insertUserFollowUpPreferenceSchema>;

export type SavedMessage = typeof savedMessages.$inferSelect;

export type PersonaReview = typeof personaReviews.$inferSelect;
export type InsertPersonaReview = z.infer<typeof insertPersonaReviewSchema>;

export type SessionFeedback = typeof sessionFeedback.$inferSelect;

export type TopupEmail = typeof topupEmails.$inferSelect;
export type InsertTopupEmail = z.infer<typeof insertTopupEmailSchema>;
export type InsertSessionFeedback = z.infer<typeof insertSessionFeedbackSchema>;

export type MagicLinkToken = typeof magicLinkTokens.$inferSelect;

// Checkout Views - Tracks when users open payment modals (for conversion reporting)
export const checkoutViews = pgTable("checkout_views", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  packageType: text("package_type").notNull(),
  personaId: varchar("persona_id").references(() => personas.id, { onDelete: "set null" }),
  source: text("source").notNull(), // "buy_credits_modal", "out_of_credits", "teaser", "credits_page"
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_checkout_views_user").on(table.userId),
  index("idx_checkout_views_created").on(table.createdAt),
]);

// Paywall A/B views — denominator for the Problem-4 paywall experiment.
// One row per paywall surface open, tagged with the assigned variant.
// See docs/posthog-evelyn-purchase-findings.md §3.14.
export const paywallViews = pgTable("paywall_views", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  experimentKey: text("experiment_key").notNull().default("paywall_copy_2026"),
  variant: text("variant").notNull(),                 // 'A' | 'B'
  surface: text("surface").notNull(),                 // 'buy_credits_modal' | 'credits_page' | 'payment_modal' | ...
  personaId: varchar("persona_id").references(() => personas.id, { onDelete: "set null" }),
  isOutOfCredits: boolean("is_out_of_credits").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_paywall_views_user_created").on(table.userId, table.createdAt),
  index("idx_paywall_views_exp_variant").on(table.experimentKey, table.variant),
]);
export type PaywallView = typeof paywallViews.$inferSelect;

// ============================================================
// Unified A/B Experiment Framework — Phase 1
// (PRD: docs/ab-testing-framework-prd.md §3.1). Dedicated tables — NOT
// system_config JSON — so experiments have real lifecycle/scoping and the
// dashboard (Phase 2) can query them directly. Generalizes the Problem-4
// paywall test. `experiment_exposures` supersedes `paywall_views`/`ab_events`.
// ============================================================

// One variant of an experiment. `weight` is a relative share (need not sum to
// 100); `payload` is arbitrary JSON the code reads (copy/price/threshold/...).
export interface ExperimentVariant {
  key: string;                          // 'A' (control, listed first) | 'B' | ...
  weight: number;                       // relative share; <=0 = never assigned
  payload?: Record<string, unknown>;    // values config-tests read; {} for structural tests
}

// Optional enrolment filter. null/absent field = no filter on that axis.
export interface ExperimentScope {
  personaId?: string | null;            // only enrol this persona (Phase-1 paywall = Evelyn)
  funnel?: string | string[] | null;    // only enrol these V1 funnel(s) (e.g. 'v1-fb', or
                                        // ['v1-palm','v1-tarot']) — V1 price/UI tests. A bare
                                        // string is one funnel; an array enrols any funnel in it,
                                        // for a UI test deliberately run across several funnels
  sign?: string | null;                 // only enrol this fb-palm sign (e.g. 'thumb-angle') — narrows
                                        // a funnel-scoped price test to ONE lander, so a per-lander
                                        // price test never touches the rest of v1-palm's traffic
  route?: string;                       // page/surface for visitor page-copy tests (e.g. 'soulmate_landing')
  element?: string;                     // which element the variant copy targets (e.g. 'headline')
  // Only enrol these /fb-tarot ad URLs, as (hook, deck) PAIRS. Pairs rather than bare
  // hooks because several hooks run on more than one live URL — `cards-return` runs
  // clean (default face-down deck) AND on `&deck=arcana-mfh` (face-UP) — so a hook
  // list cannot say which of them is in the test. Absent = no lander filter.
  // Matching lives in matchesLanderScope() (server/lib/experiments.ts).
  landers?: LanderScope[] | null;
  // Pin each subject to the variant on their FIRST logged exposure, instead of
  // re-deriving it from the CURRENT weights on every call.
  //
  // 🔴 This is what makes editing weights on a RUNNING test safe, and the admin PATCH
  // refuses a live weight edit unless it is set. Buckets are permanently sticky, but
  // the bucket→variant MAP moves with the weights, so re-weighting an unfrozen test
  // silently reassigns visitors who have already seen the other arm — their logged
  // exposure then disagrees with what they were subsequently shown.
  //
  // Safe to switch on at any time, including mid-flight: the exposure log is the
  // record of what a subject actually saw, so freezing to it can only ever stop
  // future drift, never introduce it. Absent/false = today's behaviour exactly.
  freezeAssignment?: boolean;
  [k: string]: unknown;
}

// One enrolled /fb-tarot lander: the question the headline asked × the cards shown.
export interface LanderScope {
  hook: string;
  deck: string;
}

// How a subject's outcome is scored when tallying.
export interface ExperimentConversion {
  // credit_purchase = join to credit_purchases (V2); upsell1_funnel = V1
  // conversations Upsell-1 take-rate; upsell2_funnel = V1 conversations Upsell-2
  // take-rate + revenue, full vs downsell, by path (tallyUpsell2);
  // v1_main_funnel = V1 main/downsell purchase;
  // event = generic visitor conversion.
  // gateway_split = the Stripe-vs-Payments.AI split (exposure at checkout → paid →
  // all revenue, + per-processor approval rates from payment_attempts).
  type: "credit_purchase" | "upsell1_funnel" | "upsell2_funnel" | "v1_main_funnel" | "event" | "gateway_split";
  windowDays?: number;                  // attribution window after first exposure (default 7)
  name?: string;                        // event name (type='event')
  targetN?: number;                     // pre-registered per-arm exposure target (fixed-horizon,
                                        // no peeking): the verdict + declare-winner are gated until
                                        // every arm reaches it. 0/absent = no gate.
}

// experiments — one row per test (the registry the dashboard manages).
export const experiments = pgTable("experiments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),                         // 'paywall_copy_2026', ...
  name: text("name").notNull(),
  description: text("description"),
  status: text("status").notNull().default("draft"),           // 'draft' | 'running' | 'paused' | 'done'
  subjectType: text("subject_type").notNull().default("user"), // 'user' | 'visitor' | 'email'
  variants: jsonb("variants").$type<ExperimentVariant[]>().notNull(),
  scope: jsonb("scope").$type<ExperimentScope | null>(),       // null = global
  conversion: jsonb("conversion").$type<ExperimentConversion | null>(),
  startedAt: timestamp("started_at"),
  endedAt: timestamp("ended_at"),
  // When a STARTED test's variant WEIGHTS were last changed (null = never changed,
  // which is every test today). Stamped by the admin PATCH. Only reachable on a test
  // with scope.freezeAssignment, since that is the only kind whose weights may be
  // edited live.
  //
  // Exists solely so the SRM check can tell the two eras apart: every exposure before
  // this instant was assigned under a DIFFERENT ratio, so grading it against today's
  // weights fails by construction and — because new traffic adds to both arms — can
  // never recover. See augmentSrm() in server/routes/admin/experiments.ts.
  weightsChangedAt: timestamp("weights_changed_at"),
  winnerVariant: text("winner_variant"),
  createdBy: varchar("created_by").references(() => adminUsers.id),
  updatedBy: varchar("updated_by").references(() => adminUsers.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
export type Experiment = typeof experiments.$inferSelect;

// experiment_exposures — one row per FIRST exposure per subject (the denominator).
// unique(experiment_key, subject_id) makes logging idempotent: later opens are
// no-ops, so exposures are only ever logged while a test is RUNNING (the first
// in-test exposure). `context` must stay PII-free (ids/flags only — emails are
// hashed before becoming a subject_id).
//
// subject_id is intentionally plain text with NO FK: it is polymorphic across
// subjectType (user.id | visitor cookie | hashed email), so it can't reference
// users.id the way paywall_views did. Trade-off: deleting a user does NOT cascade
// here, so user-deletion should also delete matching exposures (subject_id =
// user.id) — a follow-up for when exposures go live (the test ships OFF, so none
// are written yet). Orphaned UUID exposures carry no PII.
export const experimentExposures = pgTable("experiment_exposures", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  experimentKey: text("experiment_key").notNull(),
  subjectId: text("subject_id").notNull(),            // user.id | visitor cookie | hashed email
  variant: text("variant").notNull(),
  surface: text("surface").notNull(),                 // 'buy_credits_modal' | 'credits_page' | ...
  context: jsonb("context").$type<Record<string, unknown> | null>(), // { personaId, isOutOfCredits, ... }
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("uq_experiment_exposures_key_subject").on(table.experimentKey, table.subjectId),
  index("idx_experiment_exposures_key_variant").on(table.experimentKey, table.variant),
]);
export type ExperimentExposure = typeof experimentExposures.$inferSelect;

// experiment_conversions — generic outcome log for non-purchase ('event') tests
// (e.g. visitor page-copy lander conversions). Purchase tests join credit_purchases
// /conversations instead; this is the denominator-agnostic numerator for event
// metrics. value is optional (cents) for revenue-bearing events; 0 = a plain count.
export const experimentConversions = pgTable("experiment_conversions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  experimentKey: text("experiment_key").notNull(),
  subjectId: text("subject_id").notNull(),            // same subject id space as exposures
  variant: text("variant").notNull(),                 // the arm the subject was exposed to
  event: text("event"),                               // optional event name
  value: integer("value").default(0).notNull(),       // optional revenue in cents (0 = count-only)
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_experiment_conversions_key_subject").on(table.experimentKey, table.subjectId),
]);
export type ExperimentConversionRow = typeof experimentConversions.$inferSelect;

// Aiden Quiz Sessions - Analytics + abuse audit for the /aiden quiz funnel
export const aidenQuizSessions = pgTable("aiden_quiz_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionToken: text("session_token").notNull().unique(),
  personaSlug: text("persona_slug").notNull().default("aiden-powers"),

  // Quiz answers
  q1Topic: text("q1_topic"),
  q2Feeling: text("q2_feeling"),
  q3Outcome: text("q3_outcome"),

  // Funnel progress
  completedQuiz: boolean("completed_quiz").default(false).notNull(),
  completedSignup: boolean("completed_signup").default(false).notNull(),
  completedVerification: boolean("completed_verification").default(false).notNull(),

  // Linked user (set after registration)
  userId: varchar("user_id").references(() => users.id, { onDelete: "set null" }),
  email: text("email"),

  // Fraud/analytics signals
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),

  // Timestamps
  startedAt: timestamp("started_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
  signedUpAt: timestamp("signed_up_at"),
  verifiedAt: timestamp("verified_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_aiden_quiz_user").on(table.userId),
  index("idx_aiden_quiz_created").on(table.personaSlug, table.createdAt),
]);

export const insertAidenQuizSessionSchema = createInsertSchema(aidenQuizSessions);
export type AidenQuizSession = typeof aidenQuizSessions.$inferSelect;
export type InsertAidenQuizSession = z.infer<typeof insertAidenQuizSessionSchema>;

// Evelyn lander sessions: tracks each visit to /evelyn for analytics + segment routing.
// Mirrors aidenQuizSessions in shape but the lander is a chat, not a quiz.
export const evelynLanderSessions = pgTable("evelyn_lander_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionToken: text("session_token").notNull().unique(),

  // Resolved segment from URL params + DB lookup
  // 'v2_active' | 'v2_password' | 'v1_migrated' | 'brand_new' | 'token_magic'
  resolvedSegment: text("resolved_segment").notNull(),
  resolvedUserId: varchar("resolved_user_id").references(() => users.id, { onDelete: "set null" }),

  // Inputs (param-derived, sanitised, redacted where needed)
  emailParamHash: text("email_param_hash"),
  bucket: text("bucket"),
  src: text("src"),
  campaign: text("campaign"),
  pendingReply: text("pending_reply"),
  // When the parked reply was replayed into a real chat session. A SEPARATE marker
  // rather than nulling pending_reply: that text is also the durable evidence for
  // the 10-minute Live Thread welcome grant, which is re-derived at verification
  // time and on every /check-email resend — clearing it would silently drop those
  // readers back to 5 minutes. See server/lib/liveThreadEngagement.ts's header.
  pendingReplyConsumedAt: timestamp("pending_reply_consumed_at"),
  // The safety verdict POST /reply reached on pending_reply, at the moment it was
  // written and with that request's context. NULL means the text passed. A non-null
  // violation type means the normal chat path would have intercepted these words
  // with a canned response instead of generating against them (chatEngine.ts's
  // step-1 safety gate), so the replay must not smuggle them into the model later.
  // The text is still stored and the reader is still let through — that is the
  // operator's Task 6 ruling and this does not touch it.
  pendingReplyViolationType: text("pending_reply_violation_type"),
  // The persona's answer to pending_reply, generated ONCE before any billing session
  // exists (GET /api/chat-service/live-thread/:personaSlug — free, like /greeting) and
  // shown to the reader on their first /reading load. Persisted rather than kept in the
  // browser so replayPendingReply() can insert it alongside the reply when the session
  // finally starts: otherwise the screen would show an answer the database has never
  // seen, and the persona would answer the same disclosure a second time. Also makes a
  // reload free — a stored answer is returned as-is, never regenerated. See migration 023.
  pendingReplyResponse: text("pending_reply_response"),
  hadToken: boolean("had_token").default(false).notNull(),

  // Funnel progress (chat layer fills these later)
  turnCount: integer("turn_count").default(0).notNull(),
  ctaClicked: boolean("cta_clicked").default(false).notNull(),
  ctaAction: text("cta_action"),

  // Fraud/analytics signals
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),

  startedAt: timestamp("started_at").defaultNow().notNull(),
  ctaClickedAt: timestamp("cta_clicked_at"),
}, (table) => [
  index("idx_evelyn_lander_user").on(table.resolvedUserId),
  index("idx_evelyn_lander_segment").on(table.resolvedSegment, table.startedAt),
]);

export const insertEvelynLanderSessionSchema = createInsertSchema(evelynLanderSessions);
export type EvelynLanderSession = typeof evelynLanderSessions.$inferSelect;
export type InsertEvelynLanderSession = z.infer<typeof insertEvelynLanderSessionSchema>;

// Email link codes: the content snapshot behind an opaque short link (/e/:code)
// sent in a marketing email, so the lander can continue the specific reading
// the reader clicked from rather than greeting them as a stranger.
export const emailLinkCodes = pgTable("email_link_codes", {
  code: varchar("code").primaryKey(),
  personaSlug: text("persona_slug").notNull(),
  campaign: text("campaign").notNull(),
  readingRecap: text("reading_recap"),
  openLoop: text("open_loop"),
  continueSeed: text("continue_seed").notNull(),
  // The ONE thing this email is about, as a short noun phrase the persona can
  // say out loud: "the Devil card and its loose chains", "444", "the green
  // fence". Nullable so older rows and any persona whose pipeline does not emit
  // it yet keep working.
  //
  // WHY IT IS ITS OWN COLUMN and not inferred from the prose above it. Joel's
  // model (2026-08-19 call) is one email = one big idea, and the chat's job is
  // to stay on it: "if the previous conversation was 444, it should continue
  // talking about 444". Handing the chat a 3-5 sentence recap and asking it to
  // work out the topic is what produced the failure he reported — the reader
  // said "how can you help me?" and Evelyn answered with a generic description
  // of her services, dropping the Devil card she had just asked about. Naming
  // the subject explicitly is the difference between continuing a thread and
  // hoping a model infers one.
  bigIdea: text("big_idea"),
  // The ONE image this letter is about, shown as its own bubble in the lander
  // thread between the line that NAMES it and the line that asks the reader for
  // something. Joel's ask, 2026-08-20: the Devil letter should show the Devil.
  //
  // A URL, not an asset id, and nullable: most letters have no image (the fence,
  // the list, the song), and a letter that gains one later should need a value in
  // this column and nothing else. Same road as `big_idea` — the send draft
  // carries it, render-aweber.mjs lifts it, the upsert writes it — so a new card
  // in a future cycle needs no deploy. Self-hosted paths (/tarot/rws-devil.jpg)
  // are preferred over hotlinks: this renders on ad traffic, on phones.
  cardImageUrl: text("card_image_url"),
  // Lander context the legacy `?bucket=&src=` query string used to carry. The
  // short link has no room for it (and query params get stripped in transit),
  // so it rides on the row and /e/:code rebuilds the query string from here.
  // bucket is functionally load-bearing, not analytics: it selects Drip 1's
  // bucket-specific phrase (evelynVerifiedDripGenerator BUCKET_PHRASES).
  bucket: text("bucket"),
  src: text("src"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_email_link_codes_campaign").on(table.campaign),
  // One live code per (persona, campaign). The email-rendering pipeline
  // (render-aweber.mjs) is read-then-write on this pair so a re-render reuses
  // the code already sitting in a scheduled broadcast; this makes that
  // invariant something the database enforces rather than something the
  // pipeline merely assumes.
  uniqueIndex("uq_email_link_codes_persona_campaign").on(table.personaSlug, table.campaign),
]);

export const insertEmailLinkCodeSchema = createInsertSchema(emailLinkCodes);
export type EmailLinkCode = typeof emailLinkCodes.$inferSelect;
export type InsertEmailLinkCode = z.infer<typeof insertEmailLinkCodeSchema>;

// Generalized persona lander sessions: ONE shared table for every additional
// persona's chat lander (Marcus, Luna, Nova, Maren, ...). Same shape as
// evelyn_lander_sessions, plus a persona_slug discriminator so a single engine +
// route + admin view can serve all of them. Evelyn/Aiden keep their own tables.
export const personaLanderSessions = pgTable("persona_lander_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionToken: text("session_token").notNull().unique(),

  // Which persona's lander this visit belongs to (personas.slug).
  personaSlug: text("persona_slug").notNull(),

  // Resolved segment from URL params + DB lookup
  // 'v2_active' | 'v2_password' | 'v1_migrated' | 'brand_new' | 'token_magic'
  resolvedSegment: text("resolved_segment").notNull(),
  resolvedUserId: varchar("resolved_user_id").references(() => users.id, { onDelete: "set null" }),

  // Inputs (param-derived, sanitised, redacted where needed)
  emailParamHash: text("email_param_hash"),
  bucket: text("bucket"),
  src: text("src"),
  campaign: text("campaign"),
  hadToken: boolean("had_token").default(false).notNull(),

  // Funnel progress (chat layer fills these later)
  turnCount: integer("turn_count").default(0).notNull(),
  ctaClicked: boolean("cta_clicked").default(false).notNull(),
  ctaAction: text("cta_action"),

  // Fraud/analytics signals
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),

  startedAt: timestamp("started_at").defaultNow().notNull(),
  ctaClickedAt: timestamp("cta_clicked_at"),
}, (table) => [
  index("idx_persona_lander_user").on(table.resolvedUserId),
  index("idx_persona_lander_persona").on(table.personaSlug, table.startedAt),
  index("idx_persona_lander_segment").on(table.resolvedSegment, table.startedAt),
]);

export const insertPersonaLanderSessionSchema = createInsertSchema(personaLanderSessions);
export type PersonaLanderSession = typeof personaLanderSessions.$inferSelect;
export type InsertPersonaLanderSession = z.infer<typeof insertPersonaLanderSessionSchema>;

// Generalized persona follow-up emails: ONE shared table for the verified-not-purchased
// 10-email nurture drip of every additional persona (Marcus, Luna, Nova, Maren, ...),
// discriminated by persona_slug. Same shape as evelyn_followup_emails so the admin view
// and processor stay uniform. Evelyn/Aiden keep their own tables.
export const personaFollowupEmails = pgTable("persona_followup_emails", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),

  // Which persona this nurture row belongs to (personas.slug).
  personaSlug: text("persona_slug").notNull(),

  // Kept for parity with the evelyn/aiden tables + future drip tracks. Today only
  // 'verified_nopurchase' is produced here.
  sequenceType: text("sequence_type").default("verified_nopurchase").notNull(),

  sequenceNumber: integer("sequence_number").notNull(), // 1..10
  scheduledFor: timestamp("scheduled_for").notNull(),

  recipientEmail: text("recipient_email").notNull(),
  subject: text("subject").notNull(),
  bodyHtml: text("body_html").notNull(),
  bodyText: text("body_text").notNull(),

  status: text("status").default("pending").notNull(), // pending, sent, failed, skipped
  sentAt: timestamp("sent_at"),
  resendEmailId: text("resend_email_id"),

  attemptCount: integer("attempt_count").default(0).notNull(),
  errorMessage: text("error_message"),

  openedAt: timestamp("opened_at"),
  clickedAt: timestamp("clicked_at"),

  unsubscribeToken: text("unsubscribe_token").unique(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_persona_followup_user_seq").on(table.userId, table.sequenceNumber),
  index("idx_persona_followup_status_scheduled").on(table.status, table.scheduledFor),
  index("idx_persona_followup_persona_status_scheduled").on(table.personaSlug, table.status, table.scheduledFor),
]);

export const insertPersonaFollowupEmailSchema = createInsertSchema(personaFollowupEmails);
export type PersonaFollowupEmail = typeof personaFollowupEmails.$inferSelect;
export type InsertPersonaFollowupEmail = z.infer<typeof insertPersonaFollowupEmailSchema>;

// Soulmate lander sessions: linkage row between a /soulmate landing-form submit
// and the V2 user we passwordless-create at that moment. Used by isFromSoulmateLander()
// in auth.ts to decide eligibility for the 5-min (300-coin) onboarding grant and
// the post-verify Evelyn drip — mirrors the evelynLanderSessions role exactly.
export const soulmateLanderSessions = pgTable("soulmate_lander_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  resolvedUserId: varchar("resolved_user_id").references(() => users.id, { onDelete: "set null" }),
  landerPath: text("lander_path"),
  utmSource: text("utm_source"),
  utmCampaign: text("utm_campaign"),
  utmMedium: text("utm_medium"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  // Intake snapshot — captured at /api/soulmate/lead so the email-CTA hydration
  // path can rebuild the sales-page sessionStorage shape without re-asking the
  // user. AWeber custom_fields hold the same data; this is the local-of-record.
  birthMonth: text("birth_month"),
  birthDay: text("birth_day"),
  birthYear: text("birth_year"),
  preference: text("preference"),
  ageRange: text("age_range"),
  ethnicity: text("ethnicity"),
  // Single token per lead reused across the AWeber drip's CTAs. Resolves via
  // GET /api/soulmate/intake/:token. Revoked on sketch purchase + unsubscribe.
  intakeToken: text("intake_token"),
  intakeTokenExpiresAt: timestamp("intake_token_expires_at"),
  intakeTokenRevokedAt: timestamp("intake_token_revoked_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_soulmate_lander_user").on(table.resolvedUserId),
  index("idx_soulmate_lander_email").on(table.email),
  uniqueIndex("idx_soulmate_lander_intake_token").on(table.intakeToken),
]);

export const insertSoulmateLanderSessionSchema = createInsertSchema(soulmateLanderSessions);
export type SoulmateLanderSession = typeof soulmateLanderSessions.$inferSelect;
export type InsertSoulmateLanderSession = z.infer<typeof insertSoulmateLanderSessionSchema>;

// The legacy ab_tests / ab_events split-testing tables were retired in Phase 5 —
// all A/B tests now run on the unified `experiments` / `experiment_exposures` /
// `experiment_conversions` tables above. (Dropped via migrations/018_drop_legacy_ab.sql.)

// ============================================================
// Soulmate Sketch Funnel Orders
// One row per email. Shipping collected once on first physical-product upsell
// (bracelet or tuner) and reused thereafter.
// ============================================================

export const soulmateOrders = pgTable("soulmate_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  firstName: text("first_name"),

  sketchPiId: text("sketch_pi_id"),
  sketchCents: integer("sketch_cents"),
  sketchAt: timestamp("sketch_at"),

  braceletPiId: text("bracelet_pi_id"),
  braceletCents: integer("bracelet_cents"),
  braceletAt: timestamp("bracelet_at"),

  tunerPiId: text("tuner_pi_id"),
  tunerCents: integer("tuner_cents"),
  tunerAt: timestamp("tuner_at"),

  shippingName: text("shipping_name"),
  shippingLine1: text("shipping_line1"),
  shippingLine2: text("shipping_line2"),
  shippingCity: text("shipping_city"),
  shippingState: text("shipping_state"),
  shippingPostal: text("shipping_postal"),
  shippingCountry: text("shipping_country").default("US"),
  shippingPhone: text("shipping_phone"),

  billingSameAsShipping: boolean("billing_same_as_shipping").notNull().default(true),
  billingLine1: text("billing_line1"),
  billingLine2: text("billing_line2"),
  billingCity: text("billing_city"),
  billingState: text("billing_state"),
  billingPostal: text("billing_postal"),
  billingCountry: text("billing_country"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type SoulmateOrder = typeof soulmateOrders.$inferSelect;
export type InsertSoulmateOrder = typeof soulmateOrders.$inferInsert;

// ============================================================
// Bracelet Orders — the Facebook-compliance storefront (/products/:slug)
//
// A NEW, STANDALONE table. Nothing else references it and it references nothing.
// Facebook required an ACTIVE buy button with a price, so these are REAL orders for
// REAL physical goods — somebody has to be able to see what to ship, to whom.
//
// One row per Stripe Checkout session. `stripeSessionId` is UNIQUE so the webhook can
// upsert idempotently: Stripe retries checkout.session.completed, and the buyer may also
// land on the thank-you page, which reads the same session. Neither may create a duplicate.
//
// ⚠️ Create it with migrations/2026-07-14-bracelet-orders.sql (a plain CREATE TABLE IF NOT
// EXISTS). Do NOT `npm run db:push` — dev and prod share ONE database, and push diffs the
// WHOLE schema, so any unrelated drift would be applied to production at the same time.
// ============================================================

export const braceletOrders = pgTable("bracelet_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  // Stripe is the source of truth for money. UNIQUE => idempotent upsert.
  stripeSessionId: text("stripe_session_id").notNull().unique(),
  stripePaymentIntentId: text("stripe_payment_intent_id"),

  // What they bought.
  productSlug: text("product_slug").notNull(),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull().default(1),
  amountCents: integer("amount_cents").notNull(),
  currency: text("currency").notNull().default("usd"),

  // Who they are.
  email: text("email"),
  customerName: text("customer_name"),
  phone: text("phone"),

  // Where it ships.
  shippingName: text("shipping_name"),
  shippingLine1: text("shipping_line1"),
  shippingLine2: text("shipping_line2"),
  shippingCity: text("shipping_city"),
  shippingState: text("shipping_state"),
  shippingPostal: text("shipping_postal"),
  shippingCountry: text("shipping_country"),

  // Fulfilment state — an operator flips this once the parcel is posted.
  status: text("status").notNull().default("paid"), // paid | shipped | refunded | cancelled
  shippedAt: timestamp("shipped_at"),
  trackingNumber: text("tracking_number"),

  // Did the buyer + operator confirmation emails go out?
  confirmationEmailSentAt: timestamp("confirmation_email_sent_at"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_bracelet_orders_status").on(table.status, table.createdAt),
  index("idx_bracelet_orders_email").on(table.email),
]);

export type BraceletOrder = typeof braceletOrders.$inferSelect;
export type InsertBraceletOrder = typeof braceletOrders.$inferInsert;

// ============================================================
// BACKEND DECK ORDERS (be_orders)
// ============================================================
// Every purchase from the one-time backend offers — 02 Twin Flame, 03 Judgement Day,
// and the two that follow. ONE table for the whole deck, keyed by `offer`, for the same
// reason there is one AWeber customer list: a woman who buys 02 and then 03 is one
// customer with two orders, and every query about "backend revenue" wants one place.
//
// Workflow: improve-v1/v1-one-time-BEs/docs/0-WORKFLOW.md (asset S4).
//
// One row per Stripe Checkout session. `stripeSessionId` is UNIQUE so the webhook can
// upsert idempotently: Stripe retries checkout.session.completed, and the thank-you page
// reads the same session as a backstop. Neither may create a duplicate.
//
// 🔴 WHY THE ROW MATTERS EVEN THOUGH STRIPE HAS THE MONEY: `customer_list_written_at`.
// The AWeber write IS the thank-you send (workflow rule 8) — a Campaign triggered by the
// offer tag. A failed write is a woman who paid and got nothing, and without a column
// recording it, nobody can find her. This is the table you query to answer "who paid and
// was never emailed".
//
// ⚠️ Create it with migrations/2026-08-10-be-orders.sql (a plain CREATE TABLE IF NOT
// EXISTS). Do NOT `npm run db:push` — dev and prod share ONE database, and push diffs the
// WHOLE schema, so any unrelated drift would be applied to production at the same time.
// ============================================================

export const beOrders = pgTable("be_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  // Stripe is the source of truth for money. UNIQUE => idempotent upsert.
  stripeSessionId: text("stripe_session_id").notNull().unique(),
  stripePaymentIntentId: text("stripe_payment_intent_id"),

  // Which offer, in the deck's own vocabulary (shared/backendOffers.ts).
  offer: text("offer").notNull(),               // twin-flame | judgement-day
  offerNumber: text("offer_number").notNull(),  // 02 | 03
  // Which booking treatment sold it — the page or the chat. The two are an A/B on
  // mechanism, and without this column the test has no readout.
  treatment: text("treatment"),                 // page | chat

  // The money, split so a pay-what-you-want offer stays analysable: `reading_cents`
  // is what she chose to give (or the fixed price), `amount_cents` is what Stripe
  // actually took. They differ by the bump, and only by the bump.
  readingCents: integer("reading_cents").notNull(),
  bumpPurchased: boolean("bump_purchased").notNull().default(false),
  bumpCents: integer("bump_cents").notNull().default(0),
  // ⛔ n8n exact-matches this to decide what to fulfil. Never rename a key.
  bumpProductKey: text("bump_product_key"),
  amountCents: integer("amount_cents").notNull(),
  currency: text("currency").notNull().default("usd"),

  // Who she is. `first_name` comes down the chain from the AWeber letter's ?fn=,
  // through Stripe metadata — the difference between "Thank you, Sarah" and "Thank
  // you, Friend" on every screen after the money.
  email: text("email"),
  firstName: text("first_name"),

  status: text("status").notNull().default("paid"), // paid | refunded | cancelled

  // The AWeber write that fires her thank-you. See the header.
  customerListWrittenAt: timestamp("customer_list_written_at"),
  customerListError: text("customer_list_error"),

  // Fulfilment. `reading_body` stores what was ACTUALLY sent (asset S24), so a re-send
  // is identical and support can read what she got.
  readingBody: text("reading_body"),
  readingUrl: text("reading_url"),
  deliveredAt: timestamp("delivered_at"),

  // ── 07 · Marcus Daily Tarot only ──────────────────────────────────────────────
  // 07 is the deck's first RECURRING offer: what she bought is not "the offer", it is
  // one day's spread at one tier, against a question she typed. Nothing on this table
  // could say which. All seven are NULL on 02/03 orders and on every offer that follows
  // that sells one fixed thing.
  //
  // 🔴 Nothing writes these yet — see 07-server-spec.md §6.3. The fulfilment endpoint
  // refuses (409) rather than guessing, because a guessed tier is a reading she did not
  // buy and a guessed spread is the wrong cards.
  /** Joins to be_07_draws. The day's spread, e.g. 'the-two-doors'. */
  spreadKey: text("spread_key"),
  /** 'YYYY-MM-DD'. Text, not date — it is handed to n8n as a string. */
  drawDate: text("draw_date"),
  /** spread ($35) | pattern ($57) | table ($87). ⭐ 07-C5: the rung is HOW MANY OF HER
   *  QUESTIONS get answered — 1, 2, 3. The keys are unchanged; only the meaning is. */
  tier: text("tier"),
  /** love | money. Steers the prompt, not the price. */
  topic: text("topic"),
  /** ⛔ Her words, any length. This is why it is a column and not Stripe metadata,
   *  which caps values at 500 characters and would silently truncate a real question. */
  question: text("question"),
  /** ⭐ 07-C5. Box two, typed before Stripe, required at tier 'pattern' and 'table'. */
  question2: text("question_2"),
  /** ⭐ 07-C5. Box three, required at tier 'table'. ⛔ A paid box with no text is a refund,
   *  not a reading — n8n throws rather than inventing a question she did not ask. */
  question3: text("question_3"),

  // ── 08 · Marcus Stone's personal reading only ─────────────────────────────────
  // ONE fixed reading per order, of a named EDITION (spread) against her birth name and
  // date of birth. All five are NULL on every non-08 order. 🔴 Nothing writes these yet
  // (wave 2, T9). ⚠️ Add them with migrations/2026-09-13-be-08-marcus.sql, never db:push.
  /** The edition (spread) she booked from, e.g. 'what-are-my-blind-spots'. */
  editionId: text("edition_id"),
  /** Pinned with the id — a re-cut edition must not change a reading already paid for. */
  editionVersion: integer("edition_version"),
  /** paid_at + 24h, or + 12h with the 'marcus_speed' bump. The SLA clock, stamped by the webhook. */
  dueAt: timestamp("due_at", { withTimezone: true }),
  /** The one card her name + birth date resolve to. */
  lensCard: text("lens_card"),
  /** Which version of the lens rules cut it — a later rule change cannot re-read an old order. */
  lensMethodVersion: text("lens_method_version"),
  /** ⭐ 08 (T9). Why the paid webhook could NOT finish her fulfilment — a short reason code
   *  (`EDITION_NOT_FOUND`, `LENS_UNSUPPORTED_NAME`, `DOB_UNPARSEABLE(raw=…)`, …), joined by
   *  `; `. NULL = the draw was dealt and nothing needs a human. ⛔ Not `customer_list_error`
   *  (that column means "the thank-you email did not go") and not `be_send_attempts`
   *  (that table means a message). Support reads this; a retry that succeeds clears it.
   *  ⚠️ Add with migrations/2026-09-13-be-08-editions.sql, never db:push. */
  fulfilmentNote: text("fulfilment_note"),
  /** ⭐ 08 audio fulfilment. The STRUCTURED report (the `MarcusReport` shape from
   *  server/lib/marcus08Audio.ts) the PDF flow produced, saved so the LATER audio-upsell
   *  flow can build narration without re-generating the reading. jsonb, NULL until the PDF
   *  flow POSTs /save-report. ⛔ NOT reading_body — that holds the delivered PROSE written
   *  by /delivered; this holds the machine-readable report the audio narrator consumes.
   *  ⚠️ Add with migrations/2026-09-24-be-08-reading-report.sql, never db:push. */
  readingReport: jsonb("reading_report"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_be_orders_offer").on(table.offer, table.createdAt),
  index("idx_be_orders_email").on(table.email),
  // The "paid but never emailed" query, which is the one that finds a broken send.
  index("idx_be_orders_list_written").on(table.customerListWrittenAt),
]);

export type BeOrder = typeof beOrders.$inferSelect;
export type InsertBeOrder = typeof beOrders.$inferInsert;

// ============================================================================
// BACKEND DECK UPSELL ORDERS (be_upsell_orders)
// One row per upsell PaymentIntent (Protection Ritual / Bracelet). Unlike
// be_orders (one row per BOOKING checkout session), upsells are separate 1-click
// PaymentIntents, so they get their own table keyed on the PI id. The `offer`
// column is the whole point: it attributes the upsell to the lander it came from
// (twin-flame vs judgement-day), which the shared physical product cannot.
// ============================================================================
export const beUpsellOrders = pgTable("be_upsell_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  // Stripe is the source of truth for money. UNIQUE => idempotent on webhook retry.
  stripePaymentIntentId: text("stripe_payment_intent_id").notNull().unique(),
  // The booking checkout session this upsell was charged off (metadata.originalSession).
  bookingSessionId: text("booking_session_id"),

  // The originating offer, in the deck's vocabulary — the attribution key.
  offer: text("offer").notNull(),               // twin-flame | judgement-day
  offerNumber: text("offer_number").notNull(),  // 02 | 03

  // Which physical upsell, and whether it was the downsell price.
  product: text("product").notNull(),           // be_protection_ritual | be_bracelet
  tier: text("tier").notNull().default("full"), // full | downsell

  amountCents: integer("amount_cents").notNull(),
  currency: text("currency").notNull().default("usd"),

  email: text("email"),
  firstName: text("first_name"),

  /**
   * Where this upsell parcel goes — both upsells ship a physical object.
   *
   * Read off the upsell PaymentIntent (server/lib/beUpsellOrders.ts). For an offer that
   * collected the address at checkout (09, 06 — the catalog's `collectsShipping`) the
   * charge copies the BOOKING address onto the PI and the chat never asks for it again
   * (Joel, 2026-09-16: "skip"). Every other offer fills these from the shipping form.
   *
   * ⚠️ Added by migrations/2026-09-15-be-shipments.sql. Do NOT `npm run db:push`.
   */
  recipientName: text("recipient_name"),
  line1: text("line1"),
  line2: text("line2"),
  city: text("city"),
  state: text("state"),
  postalCode: text("postal_code"),
  country: text("country"),                     // ISO alpha-2

  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_be_upsell_orders_offer").on(table.offer, table.createdAt),
  index("idx_be_upsell_orders_product").on(table.product),
]);

export type BeUpsellOrder = typeof beUpsellOrders.$inferSelect;
export type InsertBeUpsellOrder = typeof beUpsellOrders.$inferInsert;

// ============================================================
// BACKEND DECK SHIPMENTS (be_shipments)
// ============================================================
// One parcel per paid PHYSICAL backend booking (06 Wishing Bracelet, 09 Heart Cleanser
// Love Charm) — the record someone packs from, marks shipped, or cancels.
//
// 🔴 DELIBERATELY NOT COLUMNS ON be_orders. Production may lack the 07/08 be_orders
// columns, so a be_orders insert can fail there; a parcel that was paid for must still be
// recorded and still reach the operator. `be_order_id` is a soft link, NULL when that
// write failed, and there is no foreign key on purpose.
//
// UNIQUE stripe_session_id ⇒ exactly one row per Checkout session: the webhook and the
// order-lookup retry both upsert, and a retry never rewrites the address, the status or
// the tracking (server/lib/beShipments.ts).
//
// The query this exists for — every paid parcel not yet posted:
//   SELECT id, offer, recipient_name, country, created_at, operator_alert_error
//   FROM be_shipments WHERE status = 'pending' ORDER BY created_at;
//
// ⚠️ Create it with migrations/2026-09-15-be-shipments.sql. Do NOT `npm run db:push` —
// dev and prod share ONE database, and push diffs the WHOLE schema.
// ============================================================

export type BeShipmentStatus = 'pending' | 'shipped' | 'cancelled';

export const beShipments = pgTable("be_shipments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  // The booking Checkout session = the order. UNIQUE => idempotent upsert.
  stripeSessionId: text("stripe_session_id").notNull().unique(),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  /** Soft link to be_orders.id. NULL when the be_orders write failed. No FK on purpose. */
  beOrderId: varchar("be_order_id"),

  offer: text("offer").notNull(),              // pixiu-bracelet | heart-cleanser
  offerNumber: text("offer_number").notNull(), // 06 | 09
  /** What is in the parcel — the offer's Stripe product key, e.g. be_heart_cleanser. */
  sku: text("sku").notNull(),
  quantity: integer("quantity").notNull().default(1),
  /**
   * She took the offer's order bump (checkout's `metadata.bump === '1'`). For 09 that is Reiki
   * charging BEFORE PACKING — a real service done by hand (09-C3), so the operator alert leads
   * with it. Written once from the session; a retry never rewrites it.
   */
  bumpPurchased: boolean("bump_purchased").notNull().default(false),
  /** The catalog bump key when she took it (09: `reiki_charge`), else NULL. */
  bumpProductKey: text("bump_product_key"),

  email: text("email"),
  // The SHIPPING address from Stripe Checkout. ⛔ Never the billing address.
  recipientName: text("recipient_name"),
  phone: text("phone"),
  line1: text("line1"),
  line2: text("line2"),
  city: text("city"),
  state: text("state"),
  postalCode: text("postal_code"),
  country: text("country"),                    // ISO alpha-2
  /** Paid, but Stripe carried no usable shipping address. The alert says so loudly. */
  addressMissing: boolean("address_missing").notNull().default(false),

  status: text("status").$type<BeShipmentStatus>().notNull().default("pending"),

  // Filled by POST /api/admin/shipments/:id/shipped.
  carrier: text("carrier"),
  trackingNumber: text("tracking_number"),
  trackingUrl: text("tracking_url"),           // https only
  shippedAt: timestamp("shipped_at", { withTimezone: true }),
  /** The AWeber shipped-tag write (the tracking email). NULL + error ⇒ re-POST retries it. */
  shippedListWrittenAt: timestamp("shipped_list_written_at", { withTimezone: true }),
  shippedListError: text("shipped_list_error"),

  /** The "post this parcel" email to ORDERS_NOTIFY_EMAIL. NULL + error ⇒ retried later. */
  operatorAlertedAt: timestamp("operator_alerted_at", { withTimezone: true }),
  operatorAlertError: text("operator_alert_error"),

  cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  cancelReason: text("cancel_reason"),         // e.g. 'refunded'

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index("idx_be_shipments_status").on(table.status, table.createdAt),
  index("idx_be_shipments_offer").on(table.offer, table.createdAt),
  // charge.refunded finds the parcel by its PaymentIntent.
  index("idx_be_shipments_payment_intent").on(table.stripePaymentIntentId),
  index("idx_be_shipments_email").on(table.email),
]);

export type BeShipment = typeof beShipments.$inferSelect;
export type InsertBeShipment = typeof beShipments.$inferInsert;

// ============================================================
// 07 · THE DAILY DRAW (be_07_draws)
// ============================================================
// One cut per spread per day — the record the daily email, the booking page and the
// paid reading ALL render from.
//
// 🔴 ONE ROW PER (spread_key, draw_date), enforced by a unique index. That constraint IS
// the product promise: the email names cards 1 and 2 to the whole list, so every buyer
// that day must be dealt the same cards. Storing the draw per-order would make two
// buyers of one email receiving different cards a representable state.
//
// ⛔ A row is written when the day's email is built and is NEVER updated after that email
// sends. An edited draw would rewrite a reading somebody has already read.
//
// `blocks` holds two keys: 'day' — the day's spread, every position — and 'open' — the six
// cards cut with NO position on them, which is what each question after the first is laid on.
// One JSONB rather than columns because the shape is the operator's to change and it should
// not cost a migration. ⛔ 'undertow' / 'other_chair' died with the 07-C2 block ladder.
//
// ⚠️ Create it with migrations/2026-09-03-be-07-daily.sql. Do NOT `npm run db:push` — dev
// and prod share ONE database, and push diffs the WHOLE schema.
// ============================================================

/** One position of a spread. ⛔ `job` goes VERBATIM into the model prompt. */
export interface Be07Position {
  number: number;
  name: string;
  job: string;
  card_name: string;
  reversed: boolean;
  /** Free = the email already read it. ⛔ The paid PDF must not re-explain it. */
  free: boolean;
}

/**
 * 'day' is always present. 'open' is the morning's six unplaced cards.
 * ⛔ An open card has NO `name` and NO `job` — those are written by n8n from the tier model,
 *    in the order the cards came off the cut. A writer picking which open card suits which
 *    position is not a draw, and one exception makes every reading a fake.
 */
export type Be07Blocks = {
  day: Be07Position[];
  open: Pick<Be07Position, 'number' | 'card_name' | 'reversed'>[];
};

export const be07Draws = pgTable("be_07_draws", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  /** e.g. 'the-two-doors'. Half the key of a draw, with draw_date. ⛔ n8n does NOT branch
   *  on it under 07-C5 — no rung adds a named spread, so nothing can be the day's own cut. */
  spreadKey: text("spread_key").notNull(),
  /** e.g. 'The Two Doors'. Printed on the PDF cover. */
  spreadName: text("spread_name").notNull(),
  /** 'YYYY-MM-DD'. Text — see 07-server-spec.md §2. */
  drawDate: text("draw_date").notNull(),

  blocks: jsonb("blocks").$type<Be07Blocks>().notNull(),

  /** ⭐ What the email ALREADY said about the free cards. She has read this prose;
   *  saying it back to her is the fastest way for the paid reading to look automated. */
  emailFreeRead: text("email_free_read"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("uq_be_07_draws_spread_date").on(table.spreadKey, table.drawDate),
  index("idx_be_07_draws_date").on(table.drawDate),
]);

export type Be07Draw = typeof be07Draws.$inferSelect;
export type InsertBe07Draw = typeof be07Draws.$inferInsert;

// ============================================================
// 07 · THE GRADE LOG (be_07_reading_grades)
// ============================================================
// 🔴 THIS TABLE IS A MITIGATION, NOT BOOKKEEPING. The workflow's rule is: on a failed
// grade, regenerate ONCE, then send anyway. So a reading that failed its rubric twice is
// delivered to a paying customer, and this row is the only place that fact exists.
// Nobody is alerted. It only works if somebody READS it — daily, for the first fortnight.
//
// The audit query, which is the entire point of the table:
//   SELECT g.created_at, g.attempt, g.failed, g.why, o.email, o.tier, o.delivered_at
//   FROM be_07_reading_grades g JOIN be_orders o ON o.id = g.order_id
//   WHERE g.pass = false ORDER BY g.created_at DESC;
//
// ONE ROW PER ATTEMPT, unique on (order_id, attempt), so a retried POST cannot double-log
// and a second attempt cannot overwrite the first.
//
// ⚠ `reading` stores the full prose that was graded — up to ~2,600 words. It is here so a
// bad send can be READ, not just counted. A verdict with no text is unauditable.
// ============================================================

export const be07ReadingGrades = pgTable("be_07_reading_grades", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id")
    .notNull()
    .references(() => beOrders.id, { onDelete: "cascade" }),

  /** 1 = first pass. 2 = the one regeneration. There is never a 3. */
  attempt: integer("attempt").notNull(),
  pass: boolean("pass").notNull(),
  /** Rubric line numbers that failed, e.g. [3,6,8]. */
  failed: jsonb("failed").$type<number[]>().notNull().default(sql`'[]'::jsonb`),
  /** The grader's own words. */
  why: text("why"),
  /** The graded prose itself. See the header. */
  reading: text("reading"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("uq_be_07_grades_order_attempt").on(table.orderId, table.attempt),
  // The only query that matters: find the bad sends.
  index("idx_be_07_grades_pass").on(table.pass, table.createdAt),
]);

export type Be07ReadingGrade = typeof be07ReadingGrades.$inferSelect;
export type InsertBe07ReadingGrade = typeof be07ReadingGrades.$inferInsert;

// ============================================================
// 07 · WHAT SHE TYPED BEFORE STRIPE (be_order_intake)
// ============================================================
// 🔴 WHY THIS TABLE EXISTS AT ALL, when be_orders already has the same seven columns.
//
// `be_orders` has one invariant that everything downstream leans on: **a row means she
// paid.** `getBeOrderBySession` and `/api/backend/order/:sessionId` do not filter on
// status, so a row written at checkout time would render a thank-you page — and start a
// fulfilment — for a woman who abandoned the payment. That is 07-server-spec.md §6.3
// option C, and it is the dangerous one.
//
// So her intake lands HERE, keyed on the Stripe Checkout session, and `recordBackendOrder`
// copies it onto the order on the PAID webhook. The invariant survives; the question does
// not have to ride Stripe metadata, which caps a value at 500 characters and would
// silently truncate a real one.
//
// ⛔ A row here is NOT a sale and must never be read as one. Most rows will be abandoned
//    checkouts. Nothing bills, emails or fulfils from this table.
//
// ⚠ It grows forever on its own. Abandoned rows are only useful for as long as she might
//    still come back and pay, so they want a sweep — nothing deletes them yet.
//
// ⚠️ Create it with migrations/2026-09-03-be-07-daily.sql, never `npm run db:push`.
// ============================================================

export const beOrderIntake = pgTable("be_order_intake", {
  /** The Stripe Checkout session. One intake per checkout, so it is the key. */
  stripeSessionId: text("stripe_session_id").primaryKey(),

  /** Which offer's checkout this was, so a stray row is attributable. */
  offer: text("offer").notNull(),

  // ── The five that 07 cannot fulfil without. Mirrors beOrders exactly. ──
  spreadKey: text("spread_key"),
  drawDate: text("draw_date"),
  tier: text("tier"),
  topic: text("topic"),
  /** ⛔ Her words, any length. The whole reason this is a column and not metadata. */
  question: text("question"),
  question2: text("question_2"),
  question3: text("question_3"),

  // ── 08 · what Marcus needs before he can read her. NULL on every non-08 row. ──
  // ⚠️ Add with migrations/2026-09-13-be-08-marcus.sql, never db:push. 🔴 Nothing writes
  // these yet (wave 2, T6). ⚠ PII — full_birth_name and date_of_birth never go in a log or a URL.
  /** The edition (spread) the booking page was opened on. Copied to be_orders when paid. */
  editionId: text("edition_id"),
  editionVersion: integer("edition_version"),
  /** What Marcus calls her on every screen and in every letter. */
  displayFirstName: text("display_first_name"),
  /** The name the numerology is cut from (D1, 2026-09-13). */
  fullBirthName: text("full_birth_name"),
  /** Nullable by design (D1): the column exists whichever way the booking form goes. */
  dateOfBirth: date("date_of_birth"),
  /** Took the '+ 12-hour delivery' bump at booking. Restores her choice on a Stripe cancel. */
  speedBump: boolean("speed_bump").notNull().default(false),

  // ── Evelyn VSL (soulmate-initials): written by POST /checkout before Stripe. Kept out of
  // Stripe metadata (spec §5); fulfilment (Job B) reads them from here. ──
  stone: text("stone"),
  firstName: text("first_name"),
  email: text("email"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  // The sweep's query: find abandoned intake older than N days.
  index("idx_be_order_intake_created").on(table.createdAt),
]);

export type BeOrderIntake = typeof beOrderIntake.$inferSelect;
export type InsertBeOrderIntake = typeof beOrderIntake.$inferInsert;

// ============================================================
// 08 · THE PER-ORDER DRAW (be_08_draws)
// ============================================================
// 07 draws once per (spread, day) for the whole list — be_07_draws. 08 draws once per
// ORDER, for one woman, from the edition she booked and the lens her name resolves to.
//
// 🔴 ONE ROW PER ORDER, enforced by a unique index on order_id. That constraint is the
// product promise: a webhook retry, a re-run of fulfilment or a second n8n pass must find
// the cards already dealt, never deal again. ⛔ A row is NEVER updated after it is written.
//
// `draw_json` is one JSONB rather than columns because its shape belongs to
// local/08-marcus/contracts.ts and a change there should not cost a migration.
//
// ⚠️ Create it with migrations/2026-09-13-be-08-marcus.sql. Do NOT `npm run db:push`.
// ============================================================

export const be08Draws = pgTable("be_08_draws", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  /** The paid order it was dealt for. Same reference shape as be07ReadingGrades.orderId. */
  orderId: varchar("order_id")
    .notNull()
    .references(() => beOrders.id, { onDelete: "cascade" }),

  /** The full dealt spread — positions, cards, reversals, free/paid flags. Shape: contracts.ts. */
  drawJson: jsonb("draw_json").notNull(),
  /** Which version of draw.ts dealt it. A reading is only reproducible against its method. */
  drawMethodVersion: text("draw_method_version"),
  /** Hash of the inputs the draw was seeded from, so fulfilment can prove the stored draw
   *  matches the order without re-reading her PII. */
  contextHash: text("context_hash"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("uq_be_08_draws_order").on(table.orderId),
]);

export type Be08Draw = typeof be08Draws.$inferSelect;
export type InsertBe08Draw = typeof be08Draws.$inferInsert;

// ============================================================
// 08 · THE EDITIONS (be_08_editions)
// ============================================================
// An edition is one named spread Marcus reads against — its question, theme, positions and
// the two-or-three face-up cards the daily email already showed her. She books an EDITION,
// and the paid webhook (server/lib/beOrders.ts → be08Draw.ts) deals her paid positions
// from it. Everything is per-edition (Joel, 2026-09-13): blind spots today, soulmate in
// two days, each its own row.
//
// 🔴 PRIMARY KEY (id, version). A re-cut edition is a NEW version, never an UPDATE of the
//    old one — be_orders pins (edition_id, edition_version), so an order already paid for
//    keeps reading the exact positions she was sold.
//
// `record` is the whole edition object from local/08-marcus/editions.json, verbatim, so a
// field added there costs no migration. The four typed columns beside it exist only so the
// lookup and the admin eye need no JSON path.
//
// Written by scripts/publish-08-editions.ts (guarded by BE_08_ALLOW_PUBLISH=1).
// ⚠️ Create it with migrations/2026-09-13-be-08-editions.sql. Do NOT `npm run db:push`.
// ============================================================

export const be08Editions = pgTable("be_08_editions", {
  /** e.g. 'blind-spots-v1'. */
  id: text("id").notNull(),
  version: integer("version").notNull(),
  /** URL-safe question slug, e.g. 'what-are-my-blind-spots'. */
  slug: text("slug").notNull(),
  question: text("question").notNull(),
  /** published | draft | retired. Only 'published' can be booked or drawn. */
  status: text("status").notNull(),
  /** The full edition object, verbatim. Shape: server/lib/be08Editions.ts `Be08Edition`. */
  record: jsonb("record").notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  primaryKey({ columns: [table.id, table.version] }),
  index("idx_be_08_editions_status").on(table.status),
]);

export type Be08EditionRow = typeof be08Editions.$inferSelect;
export type InsertBe08EditionRow = typeof be08Editions.$inferInsert;

// ============================================================
// BACKEND DECK SEND LOG (be_send_attempts)
// ============================================================
// No BE offer has ever recorded a transactional send: the AWeber tag write IS the
// thank-you, and a failed write is a woman who paid and got nothing. 08 sends four
// messages per order through a provider that returns a message id, and this is the
// record. Offer-generic on purpose — 02/03/06 can log here later.
//
// 🔴 UNIQUE (stripe_session_id, message_type): one row per message per order. A retry
//    UPDATES that row; it never inserts a second. That is what stops a webhook replay
//    sending her the same confirmation twice.
//
// ⚠️ Create it with migrations/2026-09-13-be-08-marcus.sql. Do NOT `npm run db:push`.
// ============================================================

/** The four 08 messages. Text in the column; the union is documentation for callers. */
export type BeSendMessageType =
  | 'order_confirmation'
  | 'audio_confirmation'
  | 'written_delivery'
  | 'audio_delivery';

export const beSendAttempts = pgTable("be_send_attempts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  /** The offer key (shared/backendOffers.ts), e.g. 'marcus-reading'. */
  offer: text("offer").notNull(),
  /** The booking Checkout session — the order, in the key every BE table shares. */
  stripeSessionId: text("stripe_session_id").notNull(),
  messageType: text("message_type").$type<BeSendMessageType>().notNull(),
  /** 'resend' | 'aweber' | … */
  provider: text("provider").notNull(),
  /** What the provider returned. NULL on failure. */
  providerMessageId: text("provider_message_id"),
  /** 'sent' | 'failed' | 'skipped' */
  status: text("status").notNull(),
  /** The provider's own words on failure. */
  error: text("error"),
  attemptedAt: timestamp("attempted_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("uq_be_send_attempts_session_type").on(table.stripeSessionId, table.messageType),
  // The "who paid and was never emailed" query, by offer and outcome.
  index("idx_be_send_attempts_offer_status").on(table.offer, table.status, table.attemptedAt),
]);

export type BeSendAttempt = typeof beSendAttempts.$inferSelect;
export type InsertBeSendAttempt = typeof beSendAttempts.$inferInsert;

// ── SMS consent records (Joel's consent table) ─────────────────────────────────
// One row per paid V1 order whose checkout SHOWED the optional "Can we text you?"
// question (server/lib/smsConsent.ts) — whether she said yes, no, or skipped it.
// Written by the Stripe checkout.session.completed webhook. Only `consented = true`
// rows may ever be texted, and never once `opted_out_at` is set (STOP).
//
// 🔴 Created by improve-v1/add-sms-consents-table-2026-10-01.sql. A separate table,
// NOT new conversations columns, on purpose: Drizzle names every schema column in
// its SELECTs, so a new conversations column breaks every conversations read on a
// database that hasn't had the migration. This table is only touched by the
// consent insert, which is non-blocking.
//
// 🔴 UNIQUE stripe_session_id: Stripe retries the webhook; a retry is a no-op.
export const smsConsents = pgTable("sms_consents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  stripeSessionId: text("stripe_session_id").notNull(),
  conversationId: varchar("conversation_id"),
  email: text("email"),
  /** E.164 as Stripe Checkout collected it. */
  phone: text("phone").notNull(),
  /** true only when she actively chose "Yes". Skipped or "No" = false. */
  consented: boolean("consented").notNull(),
  /** The exact wording she was shown (label + options + disclosure). */
  consentText: text("consent_text").notNull(),
  consentVersion: text("consent_version").notNull(),
  /** Her IP at /api/checkout, when the question was put to her. */
  ip: text("ip"),
  funnel: text("funnel"),
  source: text("source").notNull().default("stripe_checkout"),
  /** When she paid (= when the answer was submitted). */
  consentedAt: timestamp("consented_at", { withTimezone: true }).notNull(),
  /** Set on STOP. Reserved for the sending side; nothing writes it yet. */
  optedOutAt: timestamp("opted_out_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("uq_sms_consents_stripe_session").on(table.stripeSessionId),
  index("idx_sms_consents_phone").on(table.phone),
]);

export type SmsConsent = typeof smsConsents.$inferSelect;
export type InsertSmsConsent = typeof smsConsents.$inferInsert;

// ── payment_attempts — every charge attempt, approved OR declined (2026-10-12) ──
//
// WHY THIS EXISTS. The Stripe-vs-Payments.AI split (shared/paymentGateway.ts) is
// about ONE question: which processor approves more of our charges, above all the
// 1-click upsells (24% of Stripe's off-session upsell charges decline). Until now a
// DECLINED charge left nothing in our database — only successful sales are written to
// `conversations` — so approval rate could only be read off two dashboards in two
// formats. One row per attempt, written by both processors the same way, makes it a
// single GROUP BY.
//
// Written fire-and-forget: a failed insert here never fails or delays a charge.
// Brand-new table — no existing row or query is touched by its arrival.
export const paymentAttempts = pgTable("payment_attempts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  /** 'stripe' | 'paymentsai' */
  gateway: text("gateway").notNull(),
  /** 'main' | 'upsell1' | 'upsell2' (main includes the bump — it is one charge). */
  step: text("step").notNull(),
  /** 'cit' = she entered/confirmed the card · 'mit' = 1-click on the saved card. */
  initiator: text("initiator").notNull(),
  /** 'approved' | 'declined' | 'error' | 'needs_action' (3DS / authentication). */
  result: text("result").notNull(),
  amountCents: integer("amount_cents").notNull(),
  /** The processor's id for THIS attempt (txn_… / pi_…), when it gave one. */
  processorRef: text("processor_ref"),
  /** The main order this attempt belongs to (txn_… / cs_…) — the join to conversations. */
  orderRef: text("order_ref"),
  /** The processor's reason on a decline/error, verbatim, capped. */
  declineReason: text("decline_reason"),
  email: text("email"),
  /** FunnelParam ('v1-fb', 'v1-tarot', …) or null for root. */
  funnel: text("funnel"),
  /** /fb-tarot hook, when there is one. */
  hook: text("hook"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index("idx_payment_attempts_created").on(table.createdAt),
  index("idx_payment_attempts_order").on(table.orderRef),
]);

export type PaymentAttempt = typeof paymentAttempts.$inferSelect;
export type InsertPaymentAttempt = typeof paymentAttempts.$inferInsert;
// One row per text the SMS sender (server/lib/smsSender.ts) has sent, or tried to.
// The row is written BEFORE the Twilio call, and (phone, step) is unique — so a
// number can never get the same step twice, even across two purchases, a crash
// mid-send, or two servers ticking at once.
export const smsSends = pgTable("sms_sends", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  consentId: varchar("consent_id").notNull(),
  phone: text("phone").notNull(),
  /** 1 = thank-you right after purchase, 2 = day 4, 3 = day 7. */
  step: integer("step").notNull(),
  /** sending → sent | failed | skipped. */
  status: text("status").notNull(),
  body: text("body"),
  twilioSid: text("twilio_sid"),
  errorCode: text("error_code"),
  /** Why a step was skipped (late, has a V2 account, opted out ...). */
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("uq_sms_sends_phone_step").on(table.phone, table.step),
  index("idx_sms_sends_consent").on(table.consentId),
]);

export type SmsSend = typeof smsSends.$inferSelect;
