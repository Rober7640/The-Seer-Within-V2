-- ============================================================================
-- CREATE the MEXICAN SPANISH /fb CHAT FLOW experiment: interview (A) vs reading (B)
-- 2026-12-02 · Joel (Teams, 2 Dec): "France and Mexican Spanish funnels — implement the
-- v1_fb_chat_flow_2026 variant B onto them. Once done, set the test at 20/80 (A/B)."
-- Lewis (2 Dec): a SEPARATE test for Spanish, no belief lanes, 80% B from day one.
--
--   key            v1_fb_chat_flow_es_2026
--   variants       A w20 (CONTROL, {}) / B w80 ({"flow":"b"})
--   subject_type   visitor   ← the ab_vid cookie, assigned at CHAT START
--   scope          funnel ["v1-fb"]   (/fb?lang=es only: the server picks this key for an
--                  es-US session, server/lib/experiments.ts fbChatFlowKeyForLocale)
--   conversion     v1_main_funnel, windowDays 7, targetN 9600
--   status         DRAFT  ← inert. Nobody is enrolled; every Spanish visitor gets chat A.
--
-- WHAT B CHANGES: exactly the English /fb arm B (candle + name number after her name,
-- three reading steps, one yes, a diagnosis), in Spanish. Pitch, price, downsell and
-- upsells unchanged. Stripe only (no Payments.AI), no SMS, no upsell copy tests.
--
-- WHY A SEPARATE KEY. Exposures are unique(experiment_key, subject_id). Spanish traffic
-- must not mix into the English read (v1_fb_chat_flow_2026), and the English test's
-- 20/80 must not decide who sees untested Spanish copy. Never reuse a concluded key.
--
-- targetN 9600 is the English /fb number, a placeholder. 🔴 RE-CHECK after the first week
-- of Spanish traffic (Rubie, $100/day) with the real Spanish chat→email rate.
--
-- 🔴 ORDER OF OPERATIONS (each step needs Lewis's OK):
--      1. merge + deploy the code (inert without this row: Spanish /api/fb/chat-flow
--         answers 'a' for everyone)
--      2. Joel walks B in Spanish with /fb?lang=es&chatflow=b (forces B, never logged)
--      3. this file (creates the DRAFT, still inert)
--      4. press Start in /admin/experiments, together with flipping es-US live
--
-- WHY A IS variants[0]. The control arm must be first: pickVariant walks the list in
-- listed order, so ramping B up only ever moves visitors A→B.
-- ============================================================================

-- ── 0. PRE-FLIGHT ───────────────────────────────────────────────────────────
-- Expect 0 rows. If a row exists, STOP: the key is taken.
SELECT key, status FROM experiments WHERE key = 'v1_fb_chat_flow_es_2026';

-- ── 1. CREATE THE DRAFT ─────────────────────────────────────────────────────
BEGIN;
INSERT INTO experiments (key, name, description, status, subject_type, variants, scope, conversion)
VALUES (
  'v1_fb_chat_flow_es_2026',
  '/fb Mexican Spanish chat: interview (A) vs reading (B)',
  'The /fb chat-flow test (v1_fb_chat_flow_2026) run on the Mexican Spanish /fb '
  '(/fb?lang=es) as its own test, 20/80. A (control) is the Spanish interview chat; B is '
  'the Spanish reading flow (candle and name number, three reading steps, one yes, a '
  'diagnosis). Pitch, price, downsell and upsells unchanged. Assigned at chat start on '
  'the ab_vid cookie, so the denominator is chats started.',
  'draft',
  'visitor',
  -- 🔴 A FIRST. variants[0] is the control arm.
  '[
     {"key": "A", "weight": 20, "payload": {}},
     {"key": "B", "weight": 80, "payload": {"flow": "b"}}
   ]'::jsonb,
  '{"funnel": ["v1-fb"]}'::jsonb,
  '{"type": "v1_main_funnel", "windowDays": 7, "targetN": 9600}'::jsonb
);
COMMIT;

-- ── 2. VERIFY ───────────────────────────────────────────────────────────────
SELECT key, status, subject_type, variants, scope, conversion
FROM experiments WHERE key = 'v1_fb_chat_flow_es_2026';
