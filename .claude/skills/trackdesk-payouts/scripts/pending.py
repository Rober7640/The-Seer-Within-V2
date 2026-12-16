#!/usr/bin/env python3
"""Pull Trackdesk pending (open / unpaid) commission for Ray's affiliate accounts.

Read-only. Hits the Trackdesk Public API with TRACKDESK_API_KEY from .env.
Usage:
  python3 pending.py              # table of pending per Ray account + grand total
  python3 pending.py --all        # every affiliate in the program, not just Ray's
  python3 pending.py --reconcile '{"NUM":7450,"SPL":9581.40}'  # flag match/mismatch vs Ray's figures
"""
import json, os, sys, urllib.request, urllib.error

BASE = "https://the-seer-within.trackdesk.com"
# A browser UA is REQUIRED — Trackdesk sits behind Cloudflare, which 1010-bans
# the default python-urllib signature. Without this every call is a 403.
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")

# Ray's affiliate accounts, keyed by their (stable) Trackdesk account email.
RAY = {
    "affiliates@numerologist.com": "NUM",
    "affiliates@astrology.tv": "ATV",
    "affiliates@spellsology.com": "SPL",
    "affiliates@cosmicupdates.com": "Brain Trust",
    "affiliate@ignitevisionmedia.com": "IGT",          # note: no 's' on 'affiliate'
    "affiliates@arcana-vox.org": "Arcana Vox",
}


def load_key():
    here = os.path.dirname(os.path.abspath(__file__))
    for p in (os.path.join(os.getcwd(), ".env"),
              os.path.join(here, "..", "..", "..", "..", ".env")):
        try:
            for line in open(p):
                if line.strip().startswith("TRACKDESK_API_KEY"):
                    return line.split("=", 1)[1].strip().strip('"').strip("'")
        except FileNotFoundError:
            continue
    sys.exit("TRACKDESK_API_KEY not found in .env")


KEY = load_key()


def call(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    h = {"X-Api-Key": KEY, "Accept": "application/json", "User-Agent": UA}
    if data is not None:
        h["Content-Type"] = "application/json"
    req = urllib.request.Request(BASE + path, data=data, headers=h, method=method)
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        sys.exit(f"API {method} {path} -> {e.code}: {e.read().decode()[:300]}")


def affiliates():
    out, off = [], 0
    while True:
        d = call("POST", "/api/node/affiliates/v1", {"pagination": {"limit": 100, "offset": off}})
        batch = d.get("affiliates", [])
        out += batch
        if len(batch) < 100:
            return out
        off += 100


def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return 0.0


def balance(account_id):
    d = call("GET", f"/api/node/billing/v1/account-balances/{account_id}")
    usd = d.get("usdBalances", {})
    return {
        "open": num(usd.get("openBalance", {}).get("value") or d.get("openBalance", {}).get("value")),
        "hold": num(d.get("onHoldBalance", {}).get("value")),
        "settled": num(usd.get("settledBalance", {}).get("value")),
        "method": (d.get("defaultPaymentMethod", {}) or {}).get("paymentMethodType", "").replace("PAYMENT_METHOD_TYPE_", ""),
    }


def main():
    want_all = "--all" in sys.argv
    reconcile = {}
    if "--reconcile" in sys.argv:
        reconcile = json.loads(sys.argv[sys.argv.index("--reconcile") + 1])

    rows = []
    for a in affiliates():
        email = (a.get("email") or "").lower()
        if want_all or email in RAY:
            label = RAY.get(email, a.get("publicId") or email)
            rows.append((label, a.get("publicId"), a.get("accountId"), email))

    cols = "{:14}{:22}{:>14}{:>10}{:>10}{:>8}"
    print(cols.format("Account", "publicId", "Pending(open)", "On-hold", "Settled", "Via"))
    print("-" * 78)
    tot_open = tot_hold = 0.0
    recon_lines = []
    for label, pid, acc, email in sorted(rows):
        b = balance(acc)
        tot_open += b["open"]; tot_hold += b["hold"]
        print(cols.format(label, pid or "", "$%.2f" % b["open"], "$%.2f" % b["hold"],
                          "$%.2f" % b["settled"], b["method"]))
        if label in reconcile:
            diff = b["open"] - float(reconcile[label])
            tag = "MATCH" if abs(diff) < 0.01 else f"MISMATCH ({'+' if diff>0 else ''}{diff:.2f})"
            recon_lines.append(f"  {label}: ours $%.2f vs Ray $%.2f -> {tag}" % (b["open"], float(reconcile[label])))
    print("-" * 78)
    print(cols.format("TOTAL", "", "$%.2f" % tot_open, "$%.2f" % tot_hold, "", ""))
    if recon_lines:
        print("\nReconcile vs Ray's figures:")
        print("\n".join(recon_lines))


if __name__ == "__main__":
    main()
