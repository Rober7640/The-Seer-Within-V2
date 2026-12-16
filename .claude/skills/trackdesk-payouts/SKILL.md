---
name: trackdesk-payouts
description: "Pull how much affiliate commission is PENDING (open / unpaid) in Trackdesk, per affiliate account, with a grand total — straight from the Trackdesk Public API. Use when asked how much is owed/pending/unpaid to an affiliate (especially Ray / his accounts NUM, ATV, SPL, Brain Trust, IGT, Arcana Vox), to prep an affiliate payout, to reconcile against what an affiliate's own dashboard shows, or 'how much do we owe Ray'. Reports from Trackdesk (billing open-balances), NOT Stripe/Wise — those are where the money is actually sent."
---

# trackdesk-payouts — how much is pending per affiliate

Answers "how much do we owe Ray (or any affiliate) right now?" by reading the **open (unpaid) balance** per affiliate account from the Trackdesk Public API. Pending accrues per affiliate account; the figure here is what's owed before the next Wise payout run.

## Access (one-time)
- Needs **`TRACKDESK_API_KEY`** in `.env` (a Trackdesk personal access token — Settings → Developers/API). Already present if this skill was set up.
- Program (tenant): **`the-seer-within`** → base URL `https://the-seer-within.trackdesk.com`.
- Auth header: **`X-Api-Key: <token>`**.
- ⚠️ **Cloudflare gotcha:** Trackdesk is behind Cloudflare, which returns **403 error 1010 "browser_signature_banned"** to the default python/curl user-agent. You MUST send a real browser `User-Agent` header or every call fails. The script already does this.

## Run it
```bash
python3 .claude/skills/trackdesk-payouts/scripts/pending.py
```
Prints a per-account table (Pending / On-hold / Settled / pay method) + grand total. Options:
- `--all` — every affiliate in the program, not just Ray's six.
- `--reconcile '{"NUM":7450,"SPL":9581.40}'` — paste the per-account figures the affiliate reported (from his own dashboard) and it flags MATCH / MISMATCH, the way we hand-reconciled the $343.10 last time.

## What the numbers mean
- **Pending (open)** = `usdBalances.openBalance` — approved, unsettled commission = **what's owed now**. This is the number for Joel.
- **On-hold** = not yet payable (still in the hold window). Don't include it in "owed now".
- **Settled** = already paid out via a settlement. 
- All of Ray's accounts pay via **Wise** (Joel's decision; manual biweekly: Trackdesk settlement → export CSV → send in the Cosmo Pte Ltd Wise account). This skill only READS balances — it never settles or moves money.

## Ray's accounts (matched by account email, stable)
NUM `numerologist-aff-1` · ATV `astrologytv-1` · SPL `spellsology-1` · Brain Trust `brain-trust-1` · IGT `ignitevisionmedia-1` · Arcana Vox `arcanavox01`. (There is also a separate `numerologist` account under `outsourcejoel+numerologist@gmail.com` — that is NOT Ray's; the email match excludes it.)

## Caveat to carry to Joel
These are whatever Trackdesk currently computes from each account's **tier/commission rate**. Only **IGT**'s rate was confirmed (Sale 90% / Upsell 40%); the others' rates were still awaiting Joel. So before paying, sanity-check that the big balances (e.g. SPL, NUM) reflect the intended rate — a wrong tier would make the open balance wrong. See memory `trackdesk-affiliate-payouts`.

## Endpoints used (read-only)
- `POST /api/node/affiliates/v1` — list affiliates (paginated) → map email → accountId.
- `GET /api/node/billing/v1/account-balances/{accountId}` — per-account open/on-hold/settled balance.
- (Not used, but available: `GET /api/node/billing/v1/open-balances` needs `pagination` + `filter`; `.../settlements` for payout history.)

## Status
**LOCAL / untracked** — keep it local until Joel okays the numbers, same as `campaign-stats` / `recovery-stats`. Don't commit/push to dev or prod without a nod.
