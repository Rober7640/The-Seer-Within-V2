#!/usr/bin/env python3
"""Trackdesk affiliate payouts — what's REALLY still owed per affiliate.

Payouts are made OUTSIDE Trackdesk (PayPal / bank — funding Stripe is Singapore,
Stripe affiliate transfers are USA-to-USA only), so Trackdesk's `openBalance` is
a GROSS all-time accrual that overstates what's owed. We compute:
    OWED = Trackdesk gross openBalance  -  what we've actually paid
with actual payouts kept per-affiliate in ../payments.json.

Usage:
  pending.py                                  # real owed per affiliate + in-scope total
  pending.py --gross                          # raw Trackdesk gross (unreduced)
  pending.py --verify                         # cross-check conversions vs our own DB
  pending.py --add-payment SPL 5936 2026-10-21   # record a payout (code/publicId, amount, date)
  pending.py --reconcile '{"SPL":3645.40}'       # cross-check OWED vs reported figures
"""
import json, os, sys, urllib.request, urllib.error, urllib.parse
from datetime import datetime, timedelta, timezone
from collections import defaultdict

BASE = "https://the-seer-within.trackdesk.com"
# Browser UA REQUIRED — Trackdesk is behind Cloudflare (1010-bans urllib otherwise).
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")

HERE = os.path.dirname(os.path.abspath(__file__))
LEDGER = os.path.join(HERE, "..", "payments.json")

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
OUT_OF_SCOPE = {"arcanavox01"}


def env(name):
    for p in (os.path.join(os.getcwd(), ".env"),
              os.path.join(HERE, "..", "..", "..", "..", ".env")):
        try:
            for line in open(p):
                if line.strip().startswith(name + "="):
                    return line.split("=", 1)[1].strip().strip('"').strip("'")
        except FileNotFoundError:
            continue
    return None


KEY = env("TRACKDESK_API_KEY") or sys.exit("TRACKDESK_API_KEY not found in .env")


def api(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    h = {"X-Api-Key": KEY, "Accept": "application/json", "User-Agent": UA}
    if data is not None:
        h["Content-Type"] = "application/json"
    req = urllib.request.Request(BASE + path, data=data, headers=h, method=method)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        sys.exit(f"API {method} {path} -> {e.code}: {e.read().decode()[:300]}")


def sb_get(path):
    url = env("SUPABASE_URL")
    key = env("SUPABASE_SERVICE_ROLE_KEY")
    if not url or not key:
        sys.exit("--verify needs SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env")
    req = urllib.request.Request(url.rstrip("/") + "/rest/v1/" + path,
                                 headers={"apikey": key, "Authorization": f"Bearer {key}", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode())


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


def conversions_since(date_str):
    """Approved, commissionable (payout>0) conversions since date → per-affiliate rows."""
    frm = (datetime.strptime(date_str, "%Y-%m-%d") + timedelta(days=1)).strftime("%Y-%m-%dT00:00:00Z")
    to = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    tr = {"from": frm, "to": to}
    out, off = [], 0
    while True:
        d = api("POST", "/api/reports/conversion-report/v1",
                {"pagination": {"limit": 500, "offset": off}, "filters": {"timeRange": tr}})
        rows = d.get("rows", [])
        for r in rows:
            if r.get("conversionStatus") != "CONVERSION_STATUS_APPROVED":
                continue
            payout = mon(r.get("cost"))
            if payout <= 0:
                continue
            s = r.get("source")
            pid = (s.get("publicId") or s.get("sourceId") or s.get("id")) if isinstance(s, dict) else s
            out.append({"pid": pid, "email": (r.get("customerId") or "").lower().strip(),
                        "ext": r.get("externalId") or "", "payout": payout, "date": r["createdAt"][:10]})
        if len(rows) < 500:
            return out
        off += 500


def db_confirm(exts, emails):
    """Confirm Trackdesk conversions against our own DB, two ways (robust to both upsell
    sessions we don't store AND email-case differences):
      1. Stripe id: externalId in conversations/be_orders (exact, case-proof).
      2. Buyer: the customer email is a real buyer in conversations (purchased/main_paid_at)
         or be_orders — matched CASE-INSENSITIVELY (Trackdesk lowercases; our DB stores mixed case).
    Returns (ids_found, buyer_emails_lowercased)."""
    ids, buyers = set(), set()
    exts = [x for x in exts if x]
    fields = [("conversations", "stripe_session_id"), ("conversations", "upsell_payment_id"),
              ("conversations", "upsell2_payment_id"), ("be_orders", "stripe_session_id"),
              ("be_orders", "stripe_payment_intent_id")]
    for i in range(0, len(exts), 50):
        enc = urllib.parse.quote("(" + ",".join('"%s"' % x.replace('"', '') for x in exts[i:i + 50]) + ")")
        for tbl, f in fields:
            try:
                for r in sb_get(f"{tbl}?{f}=in.{enc}&select=email,{f}"):
                    if r.get(f):
                        ids.add(r[f])
                    if r.get("email"):
                        buyers.add(r["email"].lower())
            except Exception:
                pass
    emails = [e for e in emails if e]
    for i in range(0, len(emails), 50):
        clause = ",".join("email.ilike." + urllib.parse.quote(e, safe="") for e in emails[i:i + 50])
        try:
            for r in sb_get(f"conversations?or=({clause})&select=email,purchased,main_paid_at"):
                if r.get("purchased") or r.get("main_paid_at"):
                    buyers.add((r.get("email") or "").lower())
        except Exception:
            pass
        try:
            for r in sb_get(f"be_orders?or=({clause})&select=email"):
                buyers.add((r.get("email") or "").lower())
        except Exception:
            pass
    return ids, buyers


def verify(accts, led):
    dates = [p["date"] for v in led.values() for p in v]
    frm = min(dates) if dates else "2026-01-01"
    print(f"Cross-checking commissionable conversions since {frm} against our DB (conversations)…\n")
    conv = conversions_since(frm)
    lastpaid = {pid: max((p["date"] for p in v), default=None) for pid, v in led.items()}
    by_aff = defaultdict(list)
    for c in conv:
        lp = lastpaid.get(c["pid"])
        if lp and c["date"] <= lp:   # before/at this affiliate's last payout → already covered
            continue
        by_aff[c["pid"]].append(c)
    ids_found, buyers = db_confirm({c["ext"] for cs in by_aff.values() for c in cs},
                                   {c["email"] for cs in by_aff.values() for c in cs})

    cols = "{:15}{:>7}{:>9}{:>11}  {}"
    print(cols.format("Affiliate", "conv", "matched", "unmatched", "verdict"))
    print("-" * 60)
    sample = []
    for x in sorted(accts, key=lambda a: a["pid"] in OUT_OF_SCOPE):
        cs = by_aff.get(x["pid"], [])
        if not cs:
            print(cols.format(x["name"][:14], 0, 0, 0, "— none owed"))
            continue
        matched = unmatched = 0
        for c in cs:
            # real if its Stripe id is in our DB, or its buyer transacted (main sale found)
            if c["ext"] in ids_found or c["email"] in buyers:
                matched += 1
            else:
                unmatched += 1
                if len(sample) < 8:
                    sample.append(f"{x['name']}: {c['email'] or c['ext']} ({c['date']})")
        verdict = "✓ all real sales" if unmatched == 0 else f"⚠ {unmatched} not found in our DB"
        print(cols.format(x["name"][:14], len(cs), matched, unmatched, verdict))
    print("-" * 60)
    print("Matched = the conversion's Stripe id is in our DB (conversations/be_orders), or its")
    print("buyer's main sale is. Unmatched = commission on a transaction we have NO record of →")
    print("investigate (genuine phantom / manual conversion). Our DB has no affiliate tag, so this")
    print("proves the SALES are real; it can't re-derive which affiliate each belongs to.")
    if sample:
        print("\nUnmatched examples:")
        for s in sample:
            print("  " + s)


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

    accts = ray_accounts()
    led = read_ledger()

    if "--verify" in argv:
        verify(accts, led)
        return

    reconcile = json.loads(argv[argv.index("--reconcile") + 1]) if "--reconcile" in argv else {}
    gross_only = "--gross" in argv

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
    print("\nOWED = Trackdesk gross openBalance - payouts in payments.json. After a new payout run")
    print("`--add-payment <code> <amount> <YYYY-MM-DD>`. Run `--verify` to cross-check conversions")
    print("against our own sales DB. Payouts are made OUTSIDE Trackdesk, so gross never drops on its own.")
    if recon:
        print("\nReconcile vs reported:")
        print("\n".join(recon))


if __name__ == "__main__":
    main()
