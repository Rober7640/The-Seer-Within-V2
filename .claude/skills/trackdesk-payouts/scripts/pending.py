#!/usr/bin/env python3
"""Trackdesk affiliate payouts — what's REALLY still owed per affiliate.

Payouts are made OUTSIDE Trackdesk (PayPal / bank — the funding Stripe is
Singapore, and Stripe affiliate transfers are USA-to-USA only). Trackdesk never
learns about a payment, so its `openBalance` is a GROSS all-time accrual that
overstates what's owed.

So the real amount owed is computed as:
    OWED  =  Trackdesk gross openBalance  -  what we've actually paid
with the actual payouts kept per-affiliate in ../payments.json. Each payout was
a specific amount on a specific date (NOT a uniform sweep), so a ledger — not a
single anchor date — is the correct model.

Usage:
  pending.py                                  # real owed per affiliate + in-scope total
  pending.py --gross                          # raw Trackdesk gross (unreduced)
  pending.py --add-payment SPL 5936 2026-10-21   # record a payout (code/publicId, amount, date)
  pending.py --reconcile '{"SPL":3645.40}'       # cross-check owed vs reported figures
"""
import json, os, sys, urllib.request, urllib.error
from datetime import datetime

BASE = "https://the-seer-within.trackdesk.com"
# Browser UA REQUIRED — Trackdesk is behind Cloudflare (1010-bans urllib otherwise).
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")

HERE = os.path.dirname(os.path.abspath(__file__))
LEDGER = os.path.join(HERE, "..", "payments.json")

# Ray's affiliate accounts, by (stable) Trackdesk account email -> short code.
RAY = {
    "affiliates@numerologist.com": "NUM",
    "affiliates@astrology.tv": "ATV",
    "affiliates@spellsology.com": "SPL",
    "affiliates@cosmicupdates.com": "Brain Trust",
    "affiliate@ignitevisionmedia.com": "IGT",
    "affiliates@arcana-vox.org": "Arcana Vox",
}
CODE2PID = {
    "NUM": "numerologist-aff-1", "ATV": "astrologytv-1", "SPL": "spellsology-1",
    "BRAIN TRUST": "brain-trust-1", "BT": "brain-trust-1", "IGT": "ignitevisionmedia-1",
    "ARCANA VOX": "arcanavox01", "AV": "arcanavox01",
}
# Ray's confirmed payable set is the 4 he gave PayPal emails for. Arcana Vox was
# NOT paid and is outside his scope — shown but flagged, never auto-totaled.
OUT_OF_SCOPE = {"arcanavox01"}


def load_key():
    for p in (os.path.join(os.getcwd(), ".env"),
              os.path.join(HERE, "..", "..", "..", "..", ".env")):
        try:
            for line in open(p):
                if line.strip().startswith("TRACKDESK_API_KEY"):
                    return line.split("=", 1)[1].strip().strip('"').strip("'")
        except FileNotFoundError:
            continue
    sys.exit("TRACKDESK_API_KEY not found in .env")


KEY = load_key()


def api(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    h = {"X-Api-Key": KEY, "Accept": "application/json", "User-Agent": UA}
    if data is not None:
        h["Content-Type"] = "application/json"
    req = urllib.request.Request(BASE + path, data=data, headers=h, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        sys.exit(f"API {method} {path} -> {e.code}: {e.read().decode()[:300]}")


def mon(x):
    if isinstance(x, dict):
        x = x.get("value")
    try:
        return float(x)
    except (TypeError, ValueError):
        return 0.0


def read_ledger():
    try:
        return {k: v for k, v in json.load(open(LEDGER)).items() if not k.startswith("_")}
    except FileNotFoundError:
        return {}


def ray_accounts():
    out, off = [], 0
    while True:
        d = api("POST", "/api/node/affiliates/v1", {"pagination": {"limit": 100, "offset": off}})
        batch = d.get("affiliates", [])
        for a in batch:
            email = (a.get("email") or "").lower()
            if email in RAY:
                pid = a.get("publicId")
                nm = a.get("name") or ""
                if not nm or nm == pid:
                    nm = RAY[email]
                out.append({"code": RAY[email], "name": nm, "pid": pid,
                            "accountId": a.get("accountId")})
        if len(batch) < 100:
            return out
        off += 100


def gross(account_id):
    d = api("GET", f"/api/node/billing/v1/account-balances/{account_id}")
    return mon(d.get("usdBalances", {}).get("openBalance") or d.get("openBalance"))


def add_payment(code_or_pid, amount, date):
    datetime.strptime(date, "%Y-%m-%d")
    pid = CODE2PID.get(code_or_pid.upper(), code_or_pid)
    led = {}
    try:
        led = json.load(open(LEDGER))
    except FileNotFoundError:
        pass
    led.setdefault(pid, []).append({"date": date, "amount": float(amount), "method": "", "note": ""})
    json.dump(led, open(LEDGER, "w"), indent=2)
    print(f"Recorded payout: {pid} ${float(amount):.2f} on {date}. Future runs net it out.")


def main():
    argv = sys.argv[1:]
    if "--add-payment" in argv:
        i = argv.index("--add-payment")
        add_payment(argv[i + 1], argv[i + 2], argv[i + 3])
        return
    reconcile = json.loads(argv[argv.index("--reconcile") + 1]) if "--reconcile" in argv else {}
    gross_only = "--gross" in argv

    led = read_ledger()
    accts = ray_accounts()
    for x in accts:
        x["gross"] = gross(x["accountId"])
        pays = led.get(x["pid"], [])
        x["paid"] = sum(p["amount"] for p in pays)
        x["last_paid"] = max((p["date"] for p in pays), default="—")
        x["owed"] = x["gross"] - x["paid"]

    if gross_only:
        accts.sort(key=lambda x: x["gross"], reverse=True)
        print("TRACKDESK GROSS OPEN BALANCE (unreduced — ignores payouts made outside Trackdesk)\n")
        for x in accts:
            print("  %-22s $%.2f" % (x["name"], x["gross"]))
        print("  %-22s $%.2f" % ("TOTAL", sum(x["gross"] for x in accts)))
        return

    accts.sort(key=lambda x: (x["pid"] not in OUT_OF_SCOPE, x["owed"]), reverse=True)
    print("TRACKDESK — REAL amount still owed per affiliate (gross - what we've paid)\n")
    cols = "{:15}{:>11}{:>11}{:>11}  {:<12}"
    print(cols.format("Affiliate", "gross", "paid", "OWED", "last paid"))
    print("-" * 64)
    inscope = 0.0
    recon = []
    for x in accts:
        flag = "  (OUT OF SCOPE)" if x["pid"] in OUT_OF_SCOPE else ""
        print(cols.format(x["name"][:14], "$%.2f" % x["gross"], "$%.2f" % x["paid"],
                          "$%.2f" % x["owed"], x["last_paid"]) + flag)
        if x["pid"] not in OUT_OF_SCOPE:
            inscope += x["owed"]
        key = next((k for k in (x["code"], x["name"], x["pid"]) if k in reconcile), None)
        if key is not None:
            diff = x["owed"] - float(reconcile[key])
            tag = "MATCH" if abs(diff) < 0.01 else "MISMATCH (%s%.2f)" % ("+" if diff > 0 else "", diff)
            recon.append("  %-22s ours $%.2f vs reported $%.2f -> %s"
                         % (x["name"], x["owed"], float(reconcile[key]), tag))
    print("-" * 64)
    print("IN-SCOPE still owed (Ray's 4 — excludes OUT OF SCOPE): $%.2f" % inscope)
    print("\nOWED = Trackdesk gross openBalance - payouts in payments.json. After a new")
    print("payout run `--add-payment <code> <amount> <YYYY-MM-DD>`. Payouts are made via")
    print("PayPal/bank OUTSIDE Trackdesk, so the gross never drops on its own.")
    if recon:
        print("\nReconcile vs reported:")
        print("\n".join(recon))


if __name__ == "__main__":
    main()
