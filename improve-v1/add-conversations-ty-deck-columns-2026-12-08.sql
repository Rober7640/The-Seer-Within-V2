-- ============================================================================
-- conversations: the thank-you page deck (v1_ty_deck_2026) — 2026-12-08
-- Spec: docs/superpowers/specs/2026-12-07-v1-ty-deck-2026.md
--
-- A free Classic Rider-Waite deck, $9.99 postage, charged 1-tap on the /fb thank-you
-- page. Its own columns. shipping_* belongs to Upsell 1 and shipping2_* to Upsell 2;
-- neither is ever written by the deck.
--
--   ty_deck_purchased      true once the $9.99 charge succeeded (NULL = never bought)
--   ty_deck_payment_id     the Stripe PaymentIntent (pi_…) — the charge-once guard reads it
--   ty_deck_amount         cents actually charged (999)
--   ty_deck_ships_with     'u1' = in the stone's box (address: shipping_*)
--                          'u2' = in the bracelet's box (address: shipping2_*)
--                          'fe' = on its own (address: ty_deck_ship_* below)
--   ty_deck_purchased_at   when the charge succeeded
--   ty_deck_ship_*         the deck's OWN address, filled only for 'fe' buyers (US only)
--
-- All nullable, no default, no backfill: every existing row reads exactly as before,
-- and ADD COLUMN without a default is a catalog-only change (no table rewrite).
--
-- 🔴 ORDER OF OPERATIONS: run this on a database BEFORE deploying the code to it.
--    Drizzle names every schema column in its SELECTs, so code without these columns
--    fails EVERY conversations read (the whole V1 funnel), not just the deck.
--    Never `npm run db:push`.
-- Idempotent (IF NOT EXISTS): safe to run twice.
-- ============================================================================

BEGIN;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS ty_deck_purchased     boolean;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS ty_deck_payment_id    text;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS ty_deck_amount        integer;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS ty_deck_ships_with    text;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS ty_deck_purchased_at  timestamp;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS ty_deck_ship_name     text;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS ty_deck_ship_line1    text;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS ty_deck_ship_line2    text;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS ty_deck_ship_city     text;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS ty_deck_ship_state    text;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS ty_deck_ship_postal   text;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS ty_deck_ship_country  text;
COMMIT;

-- ── VERIFY: expect 12 rows ──────────────────────────────────────────────────
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'conversations' AND column_name LIKE 'ty\_deck\_%' ESCAPE '\'
ORDER BY column_name;

-- ── FOR THE SHIPPER: deck orders to pack ────────────────────────────────────
-- 'u1' / 'u2' rows go IN the stone / bracelet box already being packed for that order;
-- 'fe' rows are their own shipment, to the ty_deck_ship_* address.
-- SELECT ty_deck_purchased_at, email, first_name, ty_deck_ships_with, ty_deck_payment_id,
--        CASE ty_deck_ships_with
--          WHEN 'u1' THEN concat_ws(', ', shipping_name, shipping_line1, shipping_line2, shipping_city, shipping_state, shipping_postal, shipping_country)
--          WHEN 'u2' THEN concat_ws(', ', shipping2_name, shipping2_line1, shipping2_line2, shipping2_city, shipping2_state, shipping2_postal, shipping2_country)
--          ELSE concat_ws(', ', ty_deck_ship_name, ty_deck_ship_line1, ty_deck_ship_line2, ty_deck_ship_city, ty_deck_ship_state, ty_deck_ship_postal, ty_deck_ship_country)
--        END AS ship_to
-- FROM conversations
-- WHERE ty_deck_purchased
-- ORDER BY ty_deck_purchased_at DESC;

-- ── ROLLBACK (only if the code is NOT deployed, or has been reverted) ────────
-- ALTER TABLE conversations
--   DROP COLUMN IF EXISTS ty_deck_purchased,   DROP COLUMN IF EXISTS ty_deck_payment_id,
--   DROP COLUMN IF EXISTS ty_deck_amount,      DROP COLUMN IF EXISTS ty_deck_ships_with,
--   DROP COLUMN IF EXISTS ty_deck_purchased_at,
--   DROP COLUMN IF EXISTS ty_deck_ship_name,   DROP COLUMN IF EXISTS ty_deck_ship_line1,
--   DROP COLUMN IF EXISTS ty_deck_ship_line2,  DROP COLUMN IF EXISTS ty_deck_ship_city,
--   DROP COLUMN IF EXISTS ty_deck_ship_state,  DROP COLUMN IF EXISTS ty_deck_ship_postal,
--   DROP COLUMN IF EXISTS ty_deck_ship_country;
