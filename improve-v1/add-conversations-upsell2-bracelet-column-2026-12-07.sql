-- ============================================================================
-- ADD `upsell2_bracelet` to `conversations`
-- 2026-12-07 · prerequisite for the /fb Upsell 2 stone test (v1_fb_u2_stone_2026).
-- Brief: docs/dev-brief-2026-12-07-u2-stone-test.md (item 14).
--
-- WHAT IT IS FOR. Upsell 2 now sells three different bracelets on /fb: today's
-- eight-stone Manifestation Bracelet (arm A), the Clear Sight Bracelet (crackle quartz,
-- arm B) and the Rose Quartz Bracelet (arm C). upsell2_type only says full or downsell,
-- so nothing on the row said WHICH bracelet to ship. This column does:
--   'manifestation' | 'crackle' | 'rose'      NULL ⇒ manifestation
-- Every order before this test stays NULL, which reads as manifestation everywhere
-- (/api/order/details, tallyUpsell2's mismatch count, improve-v1/u2-ship-list.sql).
--
-- Written by markUpsell2Purchased (server/lib/db.ts) on every V1 Upsell 2 charge that
-- knows its bracelet: the Stripe 1-click, the hosted-fallback confirm, and the
-- Payments.AI 1-click and card page. Backend-offer charges never write it.
--
-- 🔴 RUN THIS RATHER THAN `npm run db:push`. Drizzle push diffs the WHOLE schema
--    against the database and this schema has known drift. Explicit DDL touches
--    exactly what is named here.
--
-- 🔴 RUN IT ON EVERY DATABASE THE CODE WILL REACH: dev and prod are separate
--    databases (since 2026-08-05); applying it to one has not applied it to the other.
--
-- 🔴 ORDER OF OPERATIONS: run this BEFORE deploying the server that has
--    `upsell2Bracelet` in shared/schema.ts. Drizzle names every schema column in its
--    SELECTs and INSERTs, so that code against a database without this column fails
--    EVERY conversations read and write (chat, lead, checkout, upsells), not just
--    the bracelet write.
--      1. run this SQL
--      2. deploy the server
--
-- SAFETY. ADD COLUMN of a NULLABLE text column with no DEFAULT is a catalogue-only
-- change in Postgres: no table rewrite, no backfill, no long lock. Existing code that
-- does not know about the column is unaffected by it. IF NOT EXISTS makes it
-- re-runnable.
--
-- NOT APPLIED to dev or prod as of 2026-12-07 (built in the seer-wt-u2-stone worktree;
-- applied only to the local sandbox database for testing).
-- ============================================================================

-- ── 0. PRE-FLIGHT: expect 0 rows (the column does not exist yet). ───────────
SELECT column_name FROM information_schema.columns
WHERE table_name = 'conversations' AND column_name = 'upsell2_bracelet';

SELECT count(*) AS rows_before FROM conversations;


-- ── 1. THE CHANGE ───────────────────────────────────────────────────────────
BEGIN;

ALTER TABLE conversations ADD COLUMN IF NOT EXISTS upsell2_bracelet text;

-- Expect exactly 1 row: upsell2_bracelet | text | YES | (null default).
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'conversations' AND column_name = 'upsell2_bracelet';

-- Existing data untouched: with_bracelet MUST be 0 and total_rows MUST equal
-- rows_before from step 0.
SELECT count(*) AS total_rows,
       count(*) FILTER (WHERE upsell2_bracelet IS NOT NULL) AS with_bracelet
FROM conversations;

COMMIT;
-- (ROLLBACK; instead if ANY check above disagrees.)

-- No index: the ship list and the tally read a few hundred rows a month.


-- ── 2. A FIRST READ, once stone orders exist ────────────────────────────────
-- SELECT COALESCE(upsell2_bracelet, 'manifestation') AS bracelet, upsell2_type,
--        count(*) AS orders, sum(upsell2_amount) / 100.0 AS revenue_usd
--   FROM conversations
--  WHERE upsell2_purchased AND main_paid_at >= '<test start date>'
--  GROUP BY 1, 2 ORDER BY 1, 2;


-- ============================================================================
-- 🔙 ROLLBACK: roll the CODE back first (Drizzle selects every schema column, so
--    dropping the column under running code breaks every conversations read), then:
--
-- BEGIN;
-- ALTER TABLE conversations DROP COLUMN IF EXISTS upsell2_bracelet;
-- COMMIT;
-- ============================================================================
