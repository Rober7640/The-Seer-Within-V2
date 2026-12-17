---
name: trackdesk-payouts
description: "Show how much affiliate commission is REALLY still OWED per affiliate (especially Ray / his accounts NUM, ATV, SPL, Brain Trust, IGT, Arcana Vox) = Trackdesk gross minus what we've actually paid. Use when asked how much we owe an affiliate, to prep a payout, or to cross-check against an affiliate's own figures. Payouts go out via PayPal/bank OUTSIDE Trackdesk, so its balance is a gross all-time accrual that overstates what's owed."
---

# trackdesk-payouts — real amount still owed per affiliate

Answers "how much do we actually still owe Ray (per affiliate)?" — the **real remaining**, not Trackdesk's gross.

## The core fact (why gross ≠ owed)
Payouts are made **OUTSIDE Trackdesk** — PayPal / bank transfer (the funding Stripe is Singapore, and Stripe affiliate transfers are USA-to-USA only, so Trackdesk's auto-pay/settlements can't be used; the settlements API is "inactive"). Trackdesk therefore **never learns about a payment** and its `openBalance` keeps the whole all-time accrual. So:

```
OWED = Trackdesk gross openBalance  -  what we've actually paid
```

Payouts aren't a uniform sweep (different amounts, different dates, some accounts not paid), so the actual payouts are kept **per-affiliate in `../payments.json`** — a ledger, not a single anchor date.

## Access (one-time)
- `TRACKDESK_API_KEY` in `.env`. Tenant `the-seer-within` → base `https://the-seer-within.trackdesk.com`, header **`X-Api-Key`**.
- 🔴 **Cloudflare gotcha:** must send a real browser `User-Agent` or every call 403s (error 1010). The script does.

## Run it
```bash
python3 .claude/skills/trackdesk-payouts/scripts/pending.py
```
Shows **gross · paid · OWED · last-paid** per affiliate + the in-scope total. Options:
- `--add-payment SPL 5936 2026-10-21` — **record a payout** (code/publicId, amount, date); appends to `payments.json` so it's netted out from then on.
- `--gross` — raw Trackdesk gross (unreduced all-time).
- `--reconcile '{"SPL":3645.40,"NUM":4265.50}'` — cross-check **OWED** vs an affiliate's reported figures (keys: NUM/ATV/SPL/Brain Trust/IGT, or the name/publicId).
- `--verify` — **cross-check each affiliate's commissionable conversions against our OWN sales DB.** For the owed-period conversions it confirms the buyer is a real purchaser in `conversations` OR `be_orders` (Trackdesk conversions carry the customer email + Stripe session), and reports matched/unmatched per affiliate. This is a *stronger* check than the affiliate's own stats (their dashboard reads the same Trackdesk data; our DB is independent). Needs `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` in `.env`. **Limitation:** our DB stores no affiliate tag, so it proves the sales are real but can't re-derive which affiliate they belong to. Unmatched (~5%, usually an email mismatch between the affiliate click and the purchase) = investigate; durable fix = persist the Trackdesk `sourceId` per sale.

## Confirmed state (as of 2026-12-17)
On **21 Oct 2026** these PayPal payouts went out (from Joel's PayPal activity + the Joel/Ray/Mike chat):
- Numerologist (Blackstone Interactive) **$3,216.00** · Spellsology LLC **$5,936.00** · Brain Trust LLC **$169.70** · Ignitist Pte Ltd (IGT) **$1,434.10** → total **$10,755.80**.
These exactly matched our computed accrued-through-that-date for IGT & Brain Trust (to the cent) and Spellsology within ~$32 — which validated the whole method.

**Real still-owed (Ray's 4 in-scope): ≈ $9,910.29** — NUM $4,265.50 · SPL $3,645.40 · IGT $1,999.39 · Brain Trust $0. It grows as new commission accrues; re-run anytime.

## Scope
Ray's **payable set = the 4** he gave PayPal emails for: Numerologist, Spellsology, Brain Trust, IgniteVisionMedia. **Astrology.tv** = $0 owed (not in his set). **Arcana Vox** = NOT paid and **OUT OF SCOPE** — the skill shows it but flags it and excludes it from the in-scope total; don't pay without asking Joel/Ray. (A separate `numerologist` account under `outsourcejoel+numerologist@gmail.com` is NOT Ray's; excluded by email match.)

## Cross-checking the affiliate's own stats
Ray's dashboard shows the **gross** too (his side also isn't reduced for external payouts), so it matches "gross", NOT "OWED". To reconcile with Ray, compare **OWED** against what each client reports as still-outstanding, or `--add-payment` each confirmed payout so both sides converge over time.

## Durable fix (recommend to Joel)
Record each payout as a **settlement in Trackdesk** so `openBalance` becomes the real remaining for everyone (and Ray's dashboard reconciles). Blocked today — settlements feature is "inactive" (needs enabling / may be plan-gated). Until then this ledger skill is the self-service answer.

## Status
**LOCAL / untracked until approved** (base skill is on `development`; this ledger rework is local).
