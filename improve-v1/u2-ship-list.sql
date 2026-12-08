-- ============================================================================
-- READ-ONLY: the V1 Upsell 2 ship list (which bracelet goes where)
-- 2026-12-07 · /fb Upsell 2 stone test (v1_fb_u2_stone_2026), brief item 21.
--
-- Every paid Upsell 2 order since a date, with the bracelet to ship, the price paid
-- ($47 attuned / $30 standard), the payment id and the address. Nothing in the repo
-- built this before: be_shipments covers backend offers only.
--
--   bracelet   conversations.upsell2_bracelet; NULL ⇒ manifestation (every order before
--              the stone test, and every non-/fb order)
--   address    Path B (declined Upsell 1) filled the Upsell 2 shipping form ⇒ shipping2_*.
--              Path A (bought Upsell 1) reuses the lava stone's address ⇒ shipping_*.
--
-- ⚠ Needs add-conversations-upsell2-bracelet-column-2026-12-07.sql applied first.
-- ⚠ Not in this list: a hosted-fallback buyer who paid but closed the tab before
--   /success (confirm-fallback never ran, so the row was never marked). Only Stripe knows
--   about her: search Stripe for metadata.product = manifestation_bracelet and read
--   metadata.bracelet (absent on orders before the stone test ⇒ manifestation).
-- ⚠ Rows are per conversation, and a conversation is reused per email: a returning
--   buyer shows once, with her latest Upsell 2.
-- ⚠ "Since" is main_paid_at: the row has no Upsell 2 timestamp. Upsell 2 is bought
--   minutes after the main purchase, so this is the same day in practice.
--
-- SELECT only. Safe on any database. Change the date on the marked line.
-- ============================================================================

SELECT
  c.main_paid_at                                              AS main_paid_at,
  COALESCE(c.upsell2_bracelet, 'manifestation')               AS bracelet,
  CASE WHEN c.upsell2_type = 'downsell' OR c.upsell2_amount = 3000
       THEN '$30 standard' ELSE '$47 attuned' END             AS version,
  c.upsell2_amount / 100.0                                    AS paid_usd,
  c.upsell2_payment_id                                        AS payment_id,
  c.payment_gateway                                           AS gateway,
  c.email                                                     AS email,
  CASE WHEN c.shipping2_line1 IS NOT NULL THEN 'B' ELSE 'A' END AS address_from_path,
  CASE WHEN c.shipping2_line1 IS NOT NULL THEN c.shipping2_name    ELSE c.shipping_name    END AS ship_name,
  CASE WHEN c.shipping2_line1 IS NOT NULL THEN c.shipping2_line1   ELSE c.shipping_line1   END AS ship_line1,
  CASE WHEN c.shipping2_line1 IS NOT NULL THEN c.shipping2_line2   ELSE c.shipping_line2   END AS ship_line2,
  CASE WHEN c.shipping2_line1 IS NOT NULL THEN c.shipping2_city    ELSE c.shipping_city    END AS ship_city,
  CASE WHEN c.shipping2_line1 IS NOT NULL THEN c.shipping2_state   ELSE c.shipping_state   END AS ship_state,
  CASE WHEN c.shipping2_line1 IS NOT NULL THEN c.shipping2_postal  ELSE c.shipping_postal  END AS ship_postal,
  CASE WHEN c.shipping2_line1 IS NOT NULL THEN c.shipping2_country ELSE c.shipping_country END AS ship_country,
  (c.shipping2_line1 IS NULL AND c.shipping_line1 IS NULL)    AS missing_address
FROM conversations c
WHERE c.upsell2_purchased
  AND c.main_paid_at >= '2026-12-07'          -- ← change: orders since this date
ORDER BY c.main_paid_at;
