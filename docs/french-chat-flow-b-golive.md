# French /fb Chat-Flow B — go-live steps

What ships in code (branch `merge/l10n-to-development`, French work only — nothing on
Joel's `translations-dev` or Lewis's Spanish branch):

- Flow B's scripted candle/number/topic lines are locale-aware (English until French copy lands).
- French `/fb` visitors enrol in the chat-flow A/B; every other locale + the home funnel are unchanged.
- French enrols in its **own** experiment `v1_fb_chat_flow_fr_2026`; the live English `v1_fb_chat_flow_2026` is never read or re-weighted.
- **French is Stripe-only** (Joel, 2026-12-02): it never rides the Stripe-vs-Payments.AI split and is never enrolled in `v1_gateway_split_2026`. So the Payments.AI / FramePay checkout form never shows for a French buyer — the earlier FramePay EUR-wallet fix and the FramePay card-field language question are **moot for France**.

## 1. Create the French experiment (deploy-dark)

In `/admin/experiments`, **clone** the live English `v1_fb_chat_flow_2026` and change only the
key. The English one is **already A=20 / B=80**, so the clone needs no weight change — it is an
exact mirror:

| Field | Value (same as English unless noted) |
|---|---|
| key | **`v1_fb_chat_flow_fr_2026`** ← the only required change |
| name | e.g. "/fb chat FR: interview (A) vs reading (B)" |
| subject_type | `visitor` |
| variant A | weight **20**, payload `{}` |
| variant B | weight **80**, payload `{ "flow": "b" }` |
| scope | `{ "funnel": "v1-fb", "freezeAssignment": true }` |
| conversion | `{ "type": "v1_main_funnel", "windowDays": 7, "targetN": <set for French volume> }` — English uses 9600; France will be far lower, so pick a target Joel's happy with |
| status | start as **draft** → flip to **running** at go-live |

The code already routes French `/fb` traffic to this key (`fbChatFlowKeyForLocale`). While it's
draft or absent, French gets flow A (in French) and nothing is logged — safe to deploy first.
I did NOT create this on prod: it belongs in the admin UI (createdBy audit), the code isn't on
prod yet so it'd be inert, and starting it is the deliberate go-live trigger.

## 2. French copy — DONE ✅

Flow B's candle opener + 9 name-number lines + topic lines are translated and wired
(`client/src/l10n/fr-FR/flowBCopy.ts`, merged into the catalog in `index.ts`). A French arm-B
visitor now sees French candle lines — no English fallback. Copy written to the fr-FR pack rules
(vous, no promise/healing per France law, feminine, « ma chère » once) and approved by Joel
(relayed 2026-12-02); side-by-side artifact kept for the record. The lines are also `t()`-wrapped
and extractable, so the next full funnel-localize run folds them into the generated catalog and the
supplement file can be retired.

## 3. Verify on the dev preview host

- `?chatflow=b` on the French `/fb` → flow B renders (French once copy lands; English fallback until then).
- A French buyer always goes to **Stripe** checkout (never the Payments.AI card form); Stripe's own page renders in French (`locale: "fr"`) with EUR.
- The English `/fb` chat-flow test and the gateway split are untouched (French is in neither).

## 4. Start + hand to Rubie

Set `v1_fb_chat_flow_fr_2026` status = **running** (A=20 / B=80). Then Rubie's $100/day French
campaigns can begin.
