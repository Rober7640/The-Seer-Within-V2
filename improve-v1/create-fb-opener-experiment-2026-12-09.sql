-- ============================================================================
-- CREATE the /fb CHAT OPENER experiment: chat B's candle smoke vs two new openers
-- 2026-12-09 · branch fe-chat-test · copy: client/src/content/fbChatFlowB.ts
--
--   key            v1_fb_opener_2026
--   variants       A w50 (CONTROL, {})  = today's chat B: the candle bends and smokes
--                  B w25 {"opener":"name"}     = a second name came with hers
--                  C w25 {"opener":"candles"}  = red and green candles, the red one
--                                                jumps and leans toward the door
--   subject_type   visitor   ← the ab_vid cookie, assigned at CHAT START
--   scope          funnel ["v1-fb"]   (English /fb, chat B, no belief lane: the route
--                  only asks for those; French and Spanish keep today's B)
--   conversion     v1_main_funnel, windowDays 7, targetN 1100
--   status         DRAFT  ← inert. Nobody is enrolled; every woman gets today's B.
--
-- WHAT B AND C CHANGE (chat only, never a price, line item or CTA):
--   · the lines after her name (the number lines stay)
--   · the topic lines, and the reply after a "Someone specific" name
--   · the open loop the three reading steps carry, and the diagnosis that closes it
--   · the reading steps, the pitch, the downsell and the upsells are unchanged
--
-- WHY VISITOR-KEYED. Same as v1_fb_chat_flow_2026: the opener comes right after her
-- NAME, before any email exists. The denominator is chats started; the tally reaches
-- the purchase through conversations.ab_visitor_id (tallyV1MainByVisitor).
--
-- WHY targetN 1100. targetN is read against the SMALLEST arm, so it is per new arm.
-- English /fb starts ~150 chat-B chats a day, so ~37 a day per 25% arm: ~30 days.
-- 1,100 per new arm against a 2,200 control detects a lift in buyers as big as chat
-- B's own (~40%, 5.7% → 8.0%) at 80% power. A smaller win (+25%) needs ~2,500 per
-- arm, ~2 months. Decide on revenue per 1,000 chats (main + bump + both upsells):
--   LIVE_AUDIT_CONFIRM=1 node ~/tsw-convo-flow/scripts/fb-flow-stats.mjs v1_fb_opener_2026
--
-- 🔴 ORDER OF OPERATIONS:
--      1. merge + deploy the code (inert without this row: no opener is ever answered)
--      2. walk both arms on the live site with the preview links (never logged, never
--         counted): /fb/chat?opener=name and /fb/chat?opener=candles
--      3. this file (creates the DRAFT, still inert)
--      4. press Start in /admin/experiments
--
-- WHY A IS variants[0]. The control arm must be first: pickVariant walks the list in
-- listed order. Never edit the weights of a started test.
-- WHY A NEW KEY: exposures are unique(experiment_key, subject_id), so a key can only
-- ever host ONE run. v1_fb_chat_flow_2026 is concluded (winner B) and keeps rolling B
-- out; this test sits on top of it.
-- ============================================================================

-- ── 0. PRE-FLIGHT ───────────────────────────────────────────────────────────
-- Expect 0 rows. If a row exists, STOP: the key is taken.
SELECT key, status FROM experiments WHERE key = 'v1_fb_opener_2026';

-- Chat B must be what English /fb gets: expect status 'done', winner_variant 'B'.
SELECT key, status, winner_variant FROM experiments WHERE key = 'v1_fb_chat_flow_2026';

-- What else is running on /fb.
SELECT key, status, subject_type, scope->>'funnel' AS funnel
FROM experiments WHERE status = 'running' ORDER BY key;

-- ── 1. CREATE THE DRAFT ─────────────────────────────────────────────────────
BEGIN;
INSERT INTO experiments (key, name, description, status, subject_type, variants, scope, conversion)
VALUES (
  'v1_fb_opener_2026',
  '/fb chat B opener: smoke (A) vs second name (B) vs two candles (C)',
  'Which opener after her name sells more in /fb chat B. A (control) is today''s: the '
  'candle bends and gives off black smoke. B: the flame leans toward Evelyn and a second '
  'name comes with hers. C: two candles, red for the heart and green for the path; the '
  'red one jumps and leans toward the door. Each arm has its own topic lines and its own '
  'diagnosis payoff; the reading steps, pitch, downsell and upsells are unchanged. English '
  '/fb only, no belief lanes. Assigned at chat start on the ab_vid cookie, so the '
  'denominator is chats started.',
  'draft',
  'visitor',
  -- 🔴 A FIRST. variants[0] is the control arm.
  '[
     {"key": "A", "weight": 50, "payload": {}},
     {"key": "B", "weight": 25, "payload": {"opener": "name"}},
     {"key": "C", "weight": 25, "payload": {"opener": "candles"}}
   ]'::jsonb,
  '{"funnel": ["v1-fb"]}'::jsonb,
  '{"type": "v1_main_funnel", "windowDays": 7, "targetN": 1100}'::jsonb
);
COMMIT;

-- ── 2. VERIFY ───────────────────────────────────────────────────────────────
SELECT key, status, subject_type, variants, scope, conversion
FROM experiments WHERE key = 'v1_fb_opener_2026';
