-- ============================================================================
-- CREATE the /fb THANK-YOU PAGE DECK experiment: today's page vs a free deck, $9.99 postage
-- 2026-12-08 · Spec: docs/superpowers/specs/2026-12-07-v1-ty-deck-2026.md
--
--   key            v1_ty_deck_2026
--   variants       A w50 (CONTROL, {}) / B w50 ({"deck": true})
--   subject_type   email   ← the normalised email, same as v1_fb_u1_copy_2026
--   scope          funnel ["v1-fb"]
--   conversion     event 'ty_deck_purchased' (tallyEvent: exposures → deck buyers →
--                  deck dollars per arm; written by the charge, value 999)
--   status         DRAFT  ← inert. Nobody is enrolled; every buyer sees today's page.
--
-- WHAT B CHANGES (the /fb thank-you page only):
--   · a box between the order list and the Evelyn 15-minute voucher: "One more thing, a
--     gift from me." — a free Classic Rider-Waite deck, she covers $9.99 postage, charged
--     with one tap (off-session) to the card she just used. Product `ty_tarot_deck`.
--   · small print by what she bought: Upsell 1 → "same box as your stone"; Upsell 2 only
--     → "same box as your bracelet"; front end only → a US address form, "Ships within
--     48 hours".
--   · the voucher is untouched in both arms.
--
-- WHO IS IN — read off the ORDER ROW and the order's STRIPE SESSION by the server:
--   · /fb (price_variant carries `_fb`) — the buyers who get the Evelyn voucher
--     (EVELYN_TY_FUNNEL). Luna-card buyers (every other funnel) see today's page.
--     NOTE: /fb-tarot RETARGET buyers also get the Evelyn card but are NOT in this test.
--   · English and USD (session metadata.locale absent/'en', currency 'usd') — French and
--     Spanish /fb buyers see today's page.
--   · a Stripe order (`cs_…`); Payments.AI orders (`txn_…`) see today's page.
--   · lanes are NOT excluded (a /fb?lane= buyer still gets the Evelyn voucher).
--
-- WHEN. Assigned + logged in ONE call when the thank-you page loads
-- (GET /api/ty-deck, surface 'thankyou_page_load'), only for eligible buyers. Context:
-- conversationId, funnel 'v1-fb', ship ('u1' / 'u2' / 'fe'). Every failure shows A.
-- A reload after buying shows the confirmed state and logs nothing new.
--
-- WHAT WE COMPARE, per 1,000 buyers who reach the thank-you page (section 3 below):
--   1. deck sales and dollars (B only)                    — the admin dashboard (tallyEvent)
--   2. clicks on the Evelyn voucher (both arms)           — GUARDRAIL, 3b
--   3. Evelyn (V2) spend within 30 days (both arms)        — THE REAL QUESTION, 3c
--
-- targetN: 500 per arm is a PLACEHOLDER — the operator's number to set. Every eligible
-- /fb English buyer reaches the thank-you page, so the exposure rate is the /fb English
-- Stripe sales rate (0b below).
--
-- 🔴 ORDER OF OPERATIONS:
--      1. improve-v1/add-conversations-ty-deck-columns-2026-12-08.sql on the database
--         (BEFORE the code: without the columns every conversations read fails)
--      2. merge + deploy the code (inert without this row: /api/ty-deck answers "no box")
--      3. Mike's n8n: confirm a 1-click PaymentIntent with metadata.product =
--         'ty_tarot_deck' is ignored (or handled) by his Stripe flows — it is a NEW product
--      4. walk B on the live site with the preview links (never logged, never charged):
--         /fb/success?demo=true&tydeck=b&tyship=u1
--         /fb/success?demo=true&tydeck=b&tyship=u2
--         /fb/success?demo=true&tydeck=b&tyship=fe
--         /fb/success?demo=true&tydeck=a          (today's /fb page)
--      5. this file (creates the DRAFT, still inert)
--      6. press Start in /admin/experiments
--
-- WHY A IS variants[0]: pickVariant walks the list in order, so ramping B up only ever
-- moves buyers A→B. WHY A NEW KEY: exposures are unique(experiment_key, subject_id).
-- KNOWN EDGE: conversations are reused per email; a returning buyer who already bought
-- the deck on this same row sees the confirmed state. Exposure is per email, so she is
-- counted once.
-- ============================================================================

-- ── 0. PRE-FLIGHT (read-only) ───────────────────────────────────────────────
-- 0a. Expect 0 rows. If a row exists, STOP: the key is taken.
SELECT key, status FROM experiments WHERE key = 'v1_ty_deck_2026';

-- 0b. /fb buyers in the last 7 days who would be eligible on the row (English/USD is
--     on the Stripe session, not the row; FR/ES /fb orders are a small share).
SELECT payment_gateway, upsell_purchased, upsell2_purchased, count(*) AS buyers
FROM conversations
WHERE main_paid_at > now() - interval '7 days'
  AND price_variant LIKE '%\_fb%' ESCAPE '\'
  AND price_variant NOT LIKE '%\_fb2%' ESCAPE '\'
  AND stripe_session_id LIKE 'cs\_%' ESCAPE '\'
GROUP BY 1, 2, 3
ORDER BY buyers DESC;

-- 0c. The deck columns exist (expect 12). If 0, STOP: run the migration first.
SELECT count(*) AS ty_deck_columns
FROM information_schema.columns
WHERE table_name = 'conversations' AND column_name LIKE 'ty\_deck\_%' ESCAPE '\';

-- ── 1. CREATE THE DRAFT ─────────────────────────────────────────────────────
BEGIN;
INSERT INTO experiments (key, name, description, status, subject_type, variants, scope, conversion)
VALUES (
  'v1_ty_deck_2026',
  '/fb thank-you deck: today (A) vs free Rider-Waite deck, $9.99 postage (B)',
  'Does a free Classic Rider-Waite deck ($9.99 postage, 1-tap) on the /fb thank-you '
  'page bring buyers back to Evelyn? A (control) is today''s page. B adds the deck box '
  'between the order list and the Evelyn 15-minute voucher. English USD Stripe /fb '
  'buyers only. Assigned on the normalised email when the thank-you page loads. '
  'Dashboard = deck sales; guardrail = Evelyn voucher clicks; real question = Evelyn '
  'V2 spend within 30 days (SQL in improve-v1/create-ty-deck-experiment-2026-12-08.sql).',
  'draft',
  'email',
  -- 🔴 A FIRST. variants[0] is the control arm.
  '[
     {"key": "A", "weight": 50, "payload": {}},
     {"key": "B", "weight": 50, "payload": {"deck": true}}
   ]'::jsonb,
  '{"funnel": ["v1-fb"]}'::jsonb,
  '{"type": "event", "name": "ty_deck_purchased", "targetN": 500}'::jsonb
);
COMMIT;

-- ── 2. VERIFY ───────────────────────────────────────────────────────────────
SELECT key, status, subject_type, variants, scope, conversion
FROM experiments WHERE key = 'v1_ty_deck_2026';

-- ── 3. ONCE RUNNING ─────────────────────────────────────────────────────────
-- 3a. Exposures and deck sales per arm, by ship (u1 / u2 / fe).
-- SELECT e.variant, e.context->>'ship' AS ship,
--        count(*) AS exposed,
--        count(*) FILTER (WHERE c.ty_deck_purchased) AS decks,
--        COALESCE(sum(c.ty_deck_amount) FILTER (WHERE c.ty_deck_purchased), 0) / 100.0 AS deck_usd,
--        round(1000.0 * count(*) FILTER (WHERE c.ty_deck_purchased) / NULLIF(count(*), 0), 1) AS decks_per_1000
-- FROM experiment_exposures e
-- LEFT JOIN conversations c ON c.id = e.context->>'conversationId'
-- WHERE e.experiment_key = 'v1_ty_deck_2026'
-- GROUP BY 1, 2 ORDER BY 1, 2;

-- 3b. GUARDRAIL: Evelyn voucher clicks per arm. A click = an /evelyn arrival tagged
--     campaign=v1-ty-evelyn at/after her exposure, tied to her by the magic-link user
--     (login mode) or by the email param hash (signup mode: last 8 of the same sha256
--     the exposure's subject_id is). A proxy: a click whose /start never landed is missed
--     (equally in both arms).
-- SELECT e.variant,
--        count(*) AS exposed,
--        count(*) FILTER (WHERE EXISTS (
--          SELECT 1 FROM evelyn_lander_sessions s
--          LEFT JOIN users u ON u.id = s.resolved_user_id
--          WHERE s.campaign = 'v1-ty-evelyn'
--            AND s.started_at >= e.created_at
--            AND (s.email_param_hash = right(e.subject_id, 8)
--                 OR encode(sha256(convert_to(lower(trim(u.email)), 'UTF8')), 'hex') = e.subject_id)
--        )) AS clicked_voucher,
--        round(1000.0 * count(*) FILTER (WHERE EXISTS (
--          SELECT 1 FROM evelyn_lander_sessions s
--          LEFT JOIN users u ON u.id = s.resolved_user_id
--          WHERE s.campaign = 'v1-ty-evelyn'
--            AND s.started_at >= e.created_at
--            AND (s.email_param_hash = right(e.subject_id, 8)
--                 OR encode(sha256(convert_to(lower(trim(u.email)), 'UTF8')), 'hex') = e.subject_id)
--        )) / NULLIF(count(*), 0), 1) AS clicks_per_1000
-- FROM experiment_exposures e
-- WHERE e.experiment_key = 'v1_ty_deck_2026'
-- GROUP BY 1 ORDER BY 1;

-- 3c. THE REAL QUESTION: V2 spend (completed coin purchases) within 30 days of exposure,
--     per arm, per 1,000 exposed. Only exposures at least 30 days old are counted, so
--     every buyer has had the same 30 days.
-- SELECT e.variant,
--        count(DISTINCT e.subject_id) AS exposed_30d_ago,
--        count(DISTINCT e.subject_id) FILTER (WHERE cp.id IS NOT NULL) AS v2_buyers,
--        COALESCE(sum(cp.price_usd), 0) / 100.0 AS v2_usd,
--        round(COALESCE(sum(cp.price_usd), 0) / 100.0 * 1000 / NULLIF(count(DISTINCT e.subject_id), 0), 2) AS v2_usd_per_1000
-- FROM experiment_exposures e
-- LEFT JOIN users u
--   ON encode(sha256(convert_to(lower(trim(u.email)), 'UTF8')), 'hex') = e.subject_id
-- LEFT JOIN credit_purchases cp
--   ON cp.user_id = u.id
--  AND cp.status = 'completed'
--  AND cp.created_at >= e.created_at
--  AND cp.created_at <  e.created_at + interval '30 days'
-- WHERE e.experiment_key = 'v1_ty_deck_2026'
--   AND e.created_at < now() - interval '30 days'
-- GROUP BY 1 ORDER BY 1;
--     (All V2 coin spend, not only Evelyn's: coins are one global balance. To restrict to
--      purchases made from Evelyn's page add: AND cp.persona_id = (SELECT id FROM personas
--      WHERE slug = 'evelyn-cross').)
