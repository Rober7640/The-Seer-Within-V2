# 14-U2a: Upsell 2, the full script *(Path A and Path B → the citrine bracelet)*

| | |
|---|---|
| **Product sold** | the **citrine bracelet**, set to her by Evelyn (`be_citrine_asking`). $47, downsell $30 |
| **The chain** *(Joel, 2026-12-26)* | the reading takes the old words out · the quartz keeps them out · **the citrine calls in what they were keeping from her** |
| **Who does what** | Evelyn sets it tonight, by the buyer's birth name. The buyer only puts it on, right wrist |
| **Path A** | she took the quartz |
| **Path B** | she said no to the quartz, or paid for it on Stripe's own page. ⛔ Never mentions the quartz, and never argues |
| **Personal details** | `{firstName}`. Her birth name is mentioned, never shown |

Joel, 2026-12-26: the eight-stone Manifestation Bracelet is gone from 14. The stone, the wrist and the chain (clear, protect, manifest) are his.

**What this script must never say:** everything on 14-U1a's list, and also what her own thing is (her reading tells her; only Lorraine's is shown), or anything about money, luck or winning. No deadline for when it comes.

**The one everyday picture** is the door, with the thing she wants on the other side of it.

---

## The script

**`PATH_A_OPEN`**

> {firstName}... both are booked. Your reading clears the old words out. Your quartz keeps them out.
>
> Clearing is about the past. Protection is about the present. But what about what comes next?
>
> Those words were standing in front of something. When they go, it's still on the other side of the door.

**`PATH_B_OPEN`**

> {firstName}... your reading takes the old words out, and it's whole on its own.
>
> But those words were standing in front of something. When they go, it's still on the other side of the door.

**`GAP`**

> For Lorraine it was singing. A man with a dance band had asked her, and she'd said she'd think about it.
>
> Yours is in your birth name. It'll be in your reading.

**`QUESTION_1`**

> Is there something you've wanted for a long time and don't mention any more?

**`QUESTION_1_REPLIES`:** `Yes, there is` · `Maybe there is` · `I'm not sure`

**`AFTER_Q1` · `yes`**

> Then you know the thing I mean. You don't have to tell me what it is.

**`AFTER_Q1` · `maybe`**

> Whatever came to mind just now, that's likely the one. You don't have to tell me.

**`AFTER_Q1` · `unsure`**

> That's all right, dear. You don't need to know it tonight. Your reading will tell you.

**`AFTER_Q1` · `default`**

> You don't have to tell me what it is, dear. Your reading will say.

**`INTRODUCE`** *(the citrine photo shows after it)*

> But knowing what it is won't bring it to you, {firstName}. Somebody has to call it in.
>
> That's what citrine is for. It's the stone for asking.
>
> Traders have carried it for centuries, and asking is what a trader does all day.

**`STONES`** *(then the pause tap: `I'm listening`)*

> Tonight I'll say your birth name over it, and set it to that one thing.
>
> You've already given me that name, so there's nothing else I need.

**`RITUAL_INSTRUCTION`**

> You wear it on your right wrist, the hand you reach out with.

**`RITUAL_PATH_A_EXTRA`** *(Path A only)*

> Quartz on the left, to keep the old words out. Citrine on the right, to bring in what they were keeping from you.

**`WHAT_RECEIVE`**

> I do the work tonight, and it ships to you within 48 hours. You only put it on.

**`PRICE`**

> Your citrine bracelet, set to you tonight, is $47, {firstName}. Shipped straight to you.
>
> There's a 30-day guarantee. *(the rest is V1 `UPSELL2_PRICE[1]`: If you don't feel the shift... if nothing starts moving toward you... every penny back.)*

**`URGENCY`**

> Tonight's the night to do it, because I'll have your birth name in front of me.
>
> Your reading does its job either way, and it's whole without this.
>
> Shall I set your citrine tonight, dear?

**Buy card**

| Field | Text |
|---|---|
| `ctaHeadline` | Citrine, the stone for asking. |
| `acceptLabel` | Yes, set my citrine tonight |
| `ctaPriceNote` | $47 includes your citrine bracelet + free shipping |

**`DOWNSELL`** *(after the first no)*

> *(V1 `UPSELL2_DOWNSELL[0]`: {firstName}... I hear you.)*
>
> I'd still like you to have it, so let me make it easier.
>
> It's the same citrine bracelet, set to you tonight and sent the same way. Nothing's left out.
>
> I'll do it for $30 instead.

| Field | Text |
|---|---|
| the button | the engine's own: "Yes, send it to me for $30" |
| `downsellPriceNote` | $30 includes your citrine bracelet + free shipping |
| `downsellDeclineLabel` | No thanks, not this one |
| `downsellReassurance` | empty: the bubble above already says it's the same |

**`SUCCESS_NEEDS_SHIPPING`** *(Path B; `SUCCESS` is the same without the last line)*

> *(V1 `UPSELL2_SUCCESS[0]`: Beautiful choice, {firstName}.)*
>
> I'll set your citrine tonight.
>
> *(V1 `UPSELL2_SUCCESS[3]`: It will ship within 48 hours.)*
>
> *(V1 `UPSELL2_SUCCESS_NEEDS_SHIPPING[4]`: I just need to know where to send it.)*

**`SUCCESS_HAS_SHIPPING`** *(Path A)*

> *(V1 `UPSELL2_SUCCESS[0]`)*
>
> I'll set your citrine tonight.
>
> It will ship within 48 hours, to the same address as your quartz.

**`shippingLabel`** *(the address form, and the photo's alt text)*: Citrine Bracelet

**`SHIPPING_CONFIRMED`**

> Perfect. Your citrine goes in the mail once it's set, {firstName}.
>
> When it comes, put it on your right wrist. That's all you do.
>
> Watch your inbox. Your reading arrives in about 24 hours.
>
> Read it the day it comes, dear. Don't wait for the bracelet.

**`SOFT_DECLINE`** *(after the second no)*

> I understand, {firstName}. That's your call.
>
> Your reading does its job either way. It takes the old words out, and it's whole without this.
>
> Watch your inbox. Your reading arrives in about 24 hours.
>
> Take care, dear. I'll go and get your cards.

**`placeholderNames`:** `["Friend"]`

---

## Route

| Edge | V1 | 14 | Why |
|---|---|---|---|
| `PATH_A_OPEN`, `PATH_B_OPEN` → | `MANIFEST_REVEAL` | `GAP` | the AI reveal needs a topic 14 doesn't have |
| `STONES` → | `QUESTION_2` | `RITUAL_INSTRUCTION` | one question is enough, and it skips the AI stage |
| `WHAT_RECEIVE` → | `QUESTION_3` | `PRICE` | same, and it skips the social proof: those stories are about the Manifestation Bracelet |

## Build notes

- **The bracelet she sees is the one she's charged for and sent.** The catalog's `upsell2Product` names it, the server returns it, and the chat charges that key.
- **$47 and $30 are typed**, as the engine has no price token on Upsell 2. A test holds both to the server's prices.
- **The one question** sits between "yours is in your birth name" and "knowing what it is won't bring it to you", so her own answer sets up the citrine.
- **"The citrine won't do the asking for you" is gone.** It argued with "somebody has to call it in".
- **Lorraine and the dance band** are the letter's, and the test checks them against it.
- **"It'll be in your reading"** holds because the reading says what she has wanted all along (`product/14-P2-shape.md`).
- **The guarantee** is V1's, with "Same" changed to "There's a", because 14 hasn't mentioned one before this.
- **Left out from V1:** "I've never had anyone return one", "The stones alone cost me nearly that", the 3-minute morning guide and the social proof. All four are about the eight-stone bracelet.
- **Path B's opening doesn't say she declined.** Somebody whose card needed Stripe's own page paid for the quartz and still lands on Path B.
