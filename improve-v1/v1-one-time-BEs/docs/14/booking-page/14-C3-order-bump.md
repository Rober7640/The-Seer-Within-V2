# 14-C3 — Order bump *(The Answer)*

| | |
|---|---|
| **Offer** | 14 The Twelve Words |
| **Price** | $12.77, added to the $35 at checkout |
| **Renders** | on [`14-C1`](14-C1-booking-page.md), directly above the total, from the start. ⛔ **Never pre-checked** |
| **Voice** | Hers, first person |
| **Product code** | `the_answer` (in `shared/backendOffers.ts`). Its own code: the fulfilment robot matches on exact text |
| **Stripe line item** | The Answer |
| **Deliverable** | One page, [`14-C4`](14-C4-the-answer.md), the last page of a bump buyer's PDF |

---

## The copy

**☐ Yes, I want my answer ready · +$12.77**

**The Answer** is one page for the next time I hear it said: four words I say in my head. Nobody else will know.

---

## Build notes

- **What it adds.** The reading says what the words are and gives her the twelve that replace them. The Answer covers the ten seconds when somebody says it to her face.
- **It never says the reading falls short.**
- **"Four words" is a promise.** Change it here, change it in `14-C4`.
- **"Nobody else will know"** is the no-confrontation line.
