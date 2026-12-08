-- ============================================================================
-- CREATE the /fb UPSELL 2 STONE experiment: today's bracelet vs crackle vs rose
-- 2026-12-07 · Brief: docs/dev-brief-2026-12-07-u2-stone-test.md
-- Scripts: docs/superpowers/specs/2026-12-07-v1-fb-u2-stone-2026-crackle-C2-clear-sight.md
--          docs/superpowers/specs/2026-12-07-v1-fb-u2-stone-2026-rose-R2-fill-the-space.md
--
--   key            v1_fb_u2_stone_2026
--   variants       A w50 (CONTROL, {}) / B w25 ({"bracelet":"crackle"}) /
--                  C w25 ({"bracelet":"rose"})
--   subject_type   email   ← the normalised email, same as v1_fb_u2_copy_2026
--   scope          funnel ["v1-fb"]
--   conversion     upsell2_funnel (tallyUpsell2: reached Upsell 2 → bought → revenue,
--                  $47 vs $30, split by path A / B; A vs B as the standard result, A vs C
--                  as an extra result, and a per-arm count of buyers charged a different
--                  bracelet from their arm's)
--   status         DRAFT  ← inert. Nobody is enrolled; every buyer gets today's bracelet.
--
-- WHAT B AND C CHANGE. Not just copy: each sells a DIFFERENT bracelet.
--   · A: today's Upsell 2 script and the eight-stone Manifestation Bracelet, untouched.
--   · B: the Clear Sight Bracelet (clear crackle quartz), its own script ("clear sight",
--     stop second-guessing), photo, buy cards and shipping-form label.
--   · C: the Rose Quartz Bracelet, its own script ("fill the space"), photo, buy cards
--     and label. RITUAL_INSTRUCTION bubble 1 names the candle only for a buyer who saw
--     it bend at her name in /fb chat B, else "on my altar".
--   · Same $47 / $30, same stage order, same 1-click charge and fallbacks.
--   · The page sends `bracelet` with the charge, so she is charged for and shipped the
--     bracelet she SAW: the Stripe description, metadata.bracelet (metadata.product stays
--     manifestation_bracelet on every arm), conversations.upsell2_bracelet, the AWeber
--     tag u2-bracelet-crackle / u2-bracelet-rose and custom field `bracelet`, and the
--     /success line all name it.
--
-- WHO IS IN: the same buyers as v1_fb_u2_copy_2026, read off the ORDER ROW by the server
-- (server/lib/fbU2Stone.ts reuses fbU2CopyIneligible): plain /fb (`_fb` price variant),
-- no belief lane, a known topic (love / money / purpose / someone), BOTH paths. English
-- only: /fb/welcome2 is the one page that asks.
--
-- WHEN. Assigned + logged in ONE call when the Upsell 2 chat starts, before the first
-- bubble (GET /api/fb/u2-stone, surface 'upsell2_chat_start'). The exposure context
-- carries conversationId, path, topic, candle and bracelet. Any failure, or the client not
-- hearing back within 2s, shows A and charges manifestation.
--
-- targetN: 300, read against the SMALLEST arm, so 300 per stone arm (A gets ~600).
-- That is ~1,200 exposures; at ~16 /fb buyers a day, roughly 75 days.
--
-- 🔴 THIS FOLLOWS v1_fb_u2_copy_2026, IT DOES NOT RUN NEXT TO IT. The deployed page asks
--    /api/fb/u2-stone only, so once this code is live the copy test gets no new exposures.
--    Joel ends the copy test (with A: NEVER conclude it with B, a concluded winner is
--    rolled out to every buyer) before this one starts. Check 0b.
--
-- 🔴 ORDER OF OPERATIONS:
--      1. add-conversations-upsell2-bracelet-column-2026-12-07.sql on the database
--         (BEFORE the deploy: Drizzle names every column)
--      2. AWeber: create the custom field `bracelet` on list 6939683 (until it exists a
--         stone buyer is still added, without the field; the server retries once)
--      3. merge + deploy the code (inert without this row: /api/fb/u2-stone answers
--         manifestation for everyone)
--      4. walk the arms on the live site with the preview links (never logged, never
--         counted; the AI beats are written live):
--         /fb/welcome2?demo=true&u2stone=crackle
--         /fb/welcome2?demo=true&u2stone=rose                (altar line)
--         /fb/welcome2?demo=true&u2stone=rose&chatflow=b     (candle line)
--         /fb/welcome2?demo=true&u2stone=original            (today, arm A)
--      5. this file (creates the DRAFT, still inert)
--      6. press Start in /admin/experiments
--
-- WHY A IS variants[0]. The control arm must be first: pickVariant walks the list in
-- listed order. Once running, NEVER edit the weights and never reuse the key.
-- KNOWN EDGE (same as the copy test): conversations are reused per email and the
-- upsell2 flags are never reset, so a returning buyer who bought a bracelet on an
-- EARLIER order reads as a buyer.
-- ============================================================================

-- ── 0. PRE-FLIGHT (read-only) ───────────────────────────────────────────────
-- 0a. Expect 0 rows. If a row exists, STOP: the key is taken.
SELECT key, status FROM experiments WHERE key = 'v1_fb_u2_stone_2026';

-- 0b. What else is running. v1_fb_u2_copy_2026 must NOT be running (see above).
SELECT key, status, subject_type, scope->>'funnel' AS funnel, conversion->>'type' AS conversion
FROM experiments WHERE status = 'running' ORDER BY key;

-- 0c. The column is there (step 1). Expect 1 row.
SELECT column_name FROM information_schema.columns
WHERE table_name = 'conversations' AND column_name = 'upsell2_bracelet';

-- ── 1. CREATE THE DRAFT ─────────────────────────────────────────────────────
BEGIN;
INSERT INTO experiments (key, name, description, status, subject_type, variants, scope, conversion)
VALUES (
  'v1_fb_u2_stone_2026',
  '/fb Upsell 2 stone: today (A) vs crackle quartz (B) vs rose quartz (C)',
  'Which bracelet sells more on /fb Upsell 2. A (control) is today''s script and '
  'eight-stone Manifestation Bracelet. B sells the Clear Sight Bracelet (clear crackle '
  'quartz), C the Rose Quartz Bracelet, each with its own script, photo and buy cards. '
  'Same $47 / $30, charge and stages; the charge carries the bracelet she saw. Plain /fb '
  '(no lane) buyers with a known topic, both paths, both chat-flow arms. Assigned on the '
  'normalised email when the Upsell 2 chat starts; scored by tallyUpsell2.',
  'draft',
  'email',
  -- 🔴 A FIRST. variants[0] is the control arm.
  '[
     {"key": "A", "weight": 50, "payload": {}},
     {"key": "B", "weight": 25, "payload": {"bracelet": "crackle"}},
     {"key": "C", "weight": 25, "payload": {"bracelet": "rose"}}
   ]'::jsonb,
  '{"funnel": ["v1-fb"]}'::jsonb,
  '{"type": "upsell2_funnel", "targetN": 300}'::jsonb
);
COMMIT;

-- ── 2. VERIFY ───────────────────────────────────────────────────────────────
SELECT key, status, subject_type, variants, scope, conversion
FROM experiments WHERE key = 'v1_fb_u2_stone_2026';

-- ── 3. ONCE RUNNING: exposures by arm and path, buyers, and bracelet mismatches ─
-- SELECT e.variant, e.context->>'path' AS path, e.context->>'bracelet' AS shown,
--        count(*) AS exposed,
--        count(*) FILTER (WHERE c.upsell2_purchased) AS bought,
--        count(*) FILTER (WHERE c.upsell2_purchased
--                           AND COALESCE(c.upsell2_bracelet, 'manifestation') <> e.context->>'bracelet')
--                                                   AS charged_other_bracelet,
--        COALESCE(sum(c.upsell2_amount) FILTER (WHERE c.upsell2_purchased), 0) / 100.0 AS revenue_usd
-- FROM experiment_exposures e
-- LEFT JOIN conversations c ON c.id = e.context->>'conversationId'
-- WHERE e.experiment_key = 'v1_fb_u2_stone_2026'
-- GROUP BY 1, 2, 3 ORDER BY 1, 2, 3;
