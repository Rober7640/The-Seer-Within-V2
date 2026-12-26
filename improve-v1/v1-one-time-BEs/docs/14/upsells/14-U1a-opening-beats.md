# 14-U1a: Upsell 1, the full script *(The Twelve Words → New Words Ritual + clear crackle quartz bracelet)*

| | |
|---|---|
| **Product sold** | Evelyn's **New Words Ritual** and the **clear crackle quartz bracelet** she does it over (`be_quartz_words_ritual`). $47, downsell $30, both from tokens, never typed |
| **The hook** | "I say your twelve new words over the quartz, so you're wearing them." |
| **Who does what** | Evelyn does the ritual tonight. The bracelet carries it. The buyer only puts it on, left wrist |
| **Runs** | right after payment, before she has read anything. Every line is true of every buyer |
| **Personal details** | none beyond `{firstName}`, which falls back to "dear" |

Joel, 2026-12-26: the lava stone is gone from 14. The hook, the stone and the wrist are his.

**What this script must never say**

| Never | Because |
|---|---|
| a slip, writing, engraving, or anything personal in or on the bracelet. No mention of the capsule | the packers can't do it (Joel) |
| that the reading is incomplete, or works better with the bracelet | the reading is whole |
| who said the words, or anything about them | the words and the why, never the person |
| any hint of the old words or the new ones | she reads them first in her reading |
| numbers, sums or numerology | hidden in 14's upsells |
| a pouch, a card, a guide, a bead count | nothing we hold says the quartz ships with them |

**The one everyday picture** is the open door, and it's the letter's own.

---

## The script

**`CONFIRMATION`**

> It's done, {firstName}. I'll lay your twelve cards tonight. Your reading will be with you in about 24 hours.
>
> You've nothing to do for that. Don't call around the family, and don't sit up trying to guess it.
>
> Before I let you go, there's one thing I'd like to do for you myself, dear.

**`GAP`**

> Your reading is whole as it is. You'll have what was said, why it was said, and the twelve words that replace it. It needs nothing added to it.
>
> But think how long you've had the old words, {firstName}. They've had years.
>
> They go everywhere you go. Your new ones will be a day old.

**`RISK`**

> You know that open door I wrote to you about. The old words have been on the step with you every time.
>
> The new ones haven't been there once.
>
> So the next time a door opens, {firstName}, I'd like you to have the new ones on you.

**`QUESTION_1`**

> Have you ever wanted to say yes to something, and heard yourself say "let me think about it"?

**`QUESTION_1_REPLIES`:** `Yes, often` · `Sometimes` · `I'm not sure`

**`AFTER_Q1` · `yes`**

> I thought so. That's the old words, getting in first.
>
> Next time, I'd like the new ones to be right there with you.

**`AFTER_Q1` · `maybe`**

> That's how it goes. It isn't every time. It's mostly when it's something you want.
>
> That's when I'd like the new ones right there with you.

**`AFTER_Q1` · `unsure`**

> That's all right, dear. It's over so fast that hardly anybody catches it.
>
> You don't have to catch it. Let me do my part.

**`AFTER_Q1` · `default`**

> It's a small thing when it happens, and it's over in a second.
>
> Let me do my part, dear.

**`SOLUTION`**

> So here's what I'd like to do for you tonight. I call it the New Words Ritual.
>
> I say your twelve new words over a clear quartz bracelet, out loud. Then I send it to you, so you're wearing them.
>
> I do all the work. You only put it on.

**`LAVA_INTRO`** *(the engine's name for the stone; the quartz photo shows after it)*

> For this I use clear quartz.
>
> *(V1 `UPSELL_LAVA_INTRO[1]`: It's not a random choice, {firstName}.)*
>
> Clear quartz is the stone that holds what's said to it. That's all I need it to do.
>
> You'll see fine cracks inside every bead. They're how this quartz is made, and they catch the light.

**`RITUAL`** *(then the pause tap: `I'm listening`)*

> *(V1 `UPSELL_RITUAL[0]`: Here's exactly what I'll do for you, {firstName}...)*
>
> Tonight, when the house is quiet, I'll lay your twelve cards and write out your new words.
>
> *(V1 `UPSELL_RITUAL[2]`: I'll place your stone on my altar, beside a white candle and a vessel of blessed water.)*
>
> I'll pass the quartz through sage smoke, so there's nothing on it from before you.
>
> Then I'll call you forward by your name, and I'll say your twelve new words over it. Out loud, and slowly, from the first to the last.
>
> *(V1 `UPSELL_RITUAL[7]`: When I'm done, I'll place your stone under moonlight until dawn to lock the charge.)*

**`FEEL`**

> Some women feel it the night I work, {firstName}.
>
> Warmth in the chest. Dreams that stay with them after they wake.
>
> Others feel nothing at all, and the work's done just the same.

**`BUCKET`** *(one block for everyone; then the pause tap: `Tell me`)*

> Wear it on your left wrist, {firstName}. Always the left.
>
> The left is the side that takes things in. The old words came in on that side.
>
> So that's where I'd like your new ones.

**`DELIVERY`**

> *(V1 `UPSELL_DELIVERY[0]`: Once the ritual is complete, I'll ship your charged stone directly to you.)*
>
> When it comes, put it on. That's your whole part.

**`OFFER`**

> The New Words Ritual is {upsellPrice}, {firstName}.
>
> That includes your clear quartz bracelet, shipped straight to your door.
>
> You'll have your twelve new words in your reading either way. This is so you're wearing them as well.
>
> Shall I say them over your quartz tonight?

**Buy card**

| Field | Text |
|---|---|
| `ctaReassurance` | Take your time. |
| `acceptLabel` | Yes, say them over my quartz |
| `priceNoteItem` | your clear quartz bracelet |

**`DOWNSELL`** *(after the first no)*

> *(V1 `UPSELL2_DOWNSELL[0]`: {firstName}... I hear you.)*
>
> I don't want the price to be what stops you.
>
> It's the same ritual tonight and the same quartz bracelet, sent to you the same way. Nothing's left out.
>
> I'll do it for {downsellPrice} instead.

| Field | Text |
|---|---|
| `downsellAcceptLabel` | Yes, do it for {downsellPrice} |
| `downsellDeclineLabel` | No thanks, just my reading |
| `downsellReassurance` | empty: the bubble above already says it's the same |

**`SUCCESS`** *(either price)*

> *(V1 `UPSELL_SUCCESS[0]`: Beautiful choice, {firstName}.)*
>
> I'll say your new words over your quartz tonight.
>
> Your clear quartz bracelet will ship within 48 hours.
>
> *(V1 `UPSELL_SUCCESS[4]`: I just need to know where to send it.)*

**`shippingLabel`** *(the address form, and the photo's alt text)*: Clear Quartz Bracelet

**`SHIPPING_CONFIRMED`**

> Perfect. Your quartz goes in the mail once the ritual's done, {firstName}.
>
> When it comes, put it on your left wrist. That's all you do.
>
> Watch your inbox. Your reading arrives in about 24 hours.
>
> Read it when it comes, dear. Don't wait for the bracelet.

**`SOFT_DECLINE`** *(after the second no)*

> I understand, {firstName}. That's your call.
>
> Your reading's whole without the bracelet. You'll have everything I promised you.
>
> For now, watch your inbox. Your reading arrives in about 24 hours.
>
> Take care of yourself, dear. And no calling around the family.

**`placeholderNames`:** `["Friend"]`

---

## Route

| Edge | V1 | 14 | Why |
|---|---|---|---|
| `LAVA_INTRO` → | `QUESTION_2` | `RITUAL` | one question is enough here |
| `FEEL` → | `QUESTION_3` | `BUCKET` | same |

## Build notes

- **Tonight, and about 24 hours.** She lays the cards and writes the words tonight, so she can say them over the quartz tonight. The reading still reaches the buyer in about 24 hours, and no line says it comes sooner.
- **Kept from V1 by reference:** the opening of the ritual, the altar, the moonlight, the shipping line and the address line. V1's "between 2 and 4am", "it's necessary work", the 30-day protection and the phrase on the lava stone's card are left out: they belong to the lava stone, or say she needs it.
- **V1 has no guarantee line on Upsell 1**, so there isn't one here. Upsell 2 carries it.
- **"Fine cracks inside every bead"** comes from the /fb crackle quartz script (`fbU2Crackle.ts`) and the photo.
