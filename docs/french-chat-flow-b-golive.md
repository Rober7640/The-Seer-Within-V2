# French /fb Chat-Flow B — go-live steps

What ships in code (branch `merge/l10n-to-development`, French work only — nothing on
Joel's `translations-dev` or Lewis's Spanish branch):

- Flow B's scripted candle/number/topic lines are locale-aware (English until French copy lands).
- French `/fb` visitors enrol in the chat-flow A/B; every other locale + the home funnel are unchanged.
- French enrols in its **own** experiment `v1_fb_chat_flow_fr_2026`; the live English `v1_fb_chat_flow_2026` is never read or re-weighted.
- **French is Stripe-only** (Joel, 2026-12-02): it never rides the Stripe-vs-Payments.AI split and is never enrolled in `v1_gateway_split_2026`. So the Payments.AI / FramePay checkout form never shows for a French buyer — the earlier FramePay EUR-wallet fix and the FramePay card-field language question are **moot for France**.

## 1. Create the French experiment (deploy-dark)

In `/admin/experiments`, **clone** the English `v1_fb_chat_flow_2026` (cloning copies the exact
variant keys + payloads, so arm B keeps `payload: { flow: "b" }` and arm A stays control). Then:

| Field | Value |
|---|---|
| key | `v1_fb_chat_flow_fr_2026` |
| variant A (control) | weight **20**, payload `{}` |
| variant B | weight **80**, payload `{ "flow": "b" }` |
| scope.funnel | `["v1-fb"]` |
| status | start as **draft** |

The code already routes French `/fb` traffic to this key. While it's draft (or absent), French
gets flow A and nothing is logged — safe to deploy before starting.

## 2. Land the French copy (gates a clean launch)

Flow B's candle opener + 9 numerology lines + topic lines are wired through `t()` and ship with
**English fallback** until French twins exist. Produce the French copy via the **funnel-localize
pipeline** (so it clears the glossary/banned-word/France-compliance checks) and get Joel's sign-off
— the English lines were operator-approved on 2026-11-21, the French ones need the same. Until the
twins land, a French buyer in arm B sees English candle lines.

**Decision for Joel:** start the experiment before the French copy lands (80% of French buyers see
English candle lines), or hold the start until the copy is in? Recommend: hold.

## 3. Verify on the dev preview host

- `?chatflow=b` on the French `/fb` → flow B renders (French once copy lands; English fallback until then).
- A French buyer always goes to **Stripe** checkout (never the Payments.AI card form); Stripe's own page renders in French (`locale: "fr"`) with EUR.
- The English `/fb` chat-flow test and the gateway split are untouched (French is in neither).

## 4. Start + hand to Rubie

Set `v1_fb_chat_flow_fr_2026` status = **running** (A=20 / B=80). Then Rubie's $100/day French
campaigns can begin.
