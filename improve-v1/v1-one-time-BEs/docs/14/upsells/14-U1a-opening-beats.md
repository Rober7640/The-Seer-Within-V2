# 14-U1a: Upsell 1, the full script *(The Twelve Words → New Words Ritual + clear crackle quartz bracelet)*

| | |
|---|---|
| **Product sold** | Evelyn's **protection ritual** and the **clear crackle quartz bracelet** she does it over (`be_quartz_words_ritual`, "New Words Ritual" in the back office only). $47, downsell $30, both from tokens, never typed |
| **The chain** *(Joel, 2026-12-26)* | the reading takes the old words out · **the quartz keeps them out while the new ones take hold** · the citrine calls in what they were keeping from her |
| **Who does what** | Evelyn does the ritual tonight. The bracelet carries it. The buyer only puts it on, left wrist |
| **Runs** | right after payment, before she has read anything. Every line is true of every buyer |
| **Personal details** | none beyond `{firstName}`, which falls back to "dear" |

Joel, 2026-12-26: the lava stone is gone from 14; the stone and the wrist are his. Then, same day: "first we cleared, then we protect, and upsell 2 is manifest", and "what are the 12 new words? lacking specifics." So the script says the chain out loud, and shows Lorraine's two sentences, exactly as the letter has them (`sales-emails/14-E1-esl-v1.txt`).

**What this script must never say**

| Never | Because |
|---|---|
| a slip, writing, engraving, or anything personal in or on the bracelet. No mention of the capsule | the packers can't do it (Joel) |
| that the reading is incomplete, or won't work without the bracelet | the reading does its job either way. "Something has to keep them out" is about afterwards, and the price step and the goodbye both say so plainly |
| who said the words, or anything about them | the words and the why, never the person |
| any hint of **her** old words or her new ones | she reads them first in her reading. Only Lorraine's are shown |
| numbers, sums or numerology | hidden in 14's upsells |
| a pouch, a card, a guide, a bead count | nothing we hold says the quartz ships with them |

**The proof is Lorraine**, whom she met in the letter. There's no everyday picture on top of her.

---

## The script

**`CONFIRMATION`**

> It's done, {firstName}. I'll lay your twelve cards tonight. Your reading will be with you in about 24 hours.
>
> Here's what it does. It takes the old words out, one card at a time, one word on each. By the twelfth, they're out.
>
> Then I give you twelve new ones to go in their place.

**`GAP`**

> You remember my private client, Lorraine (not her real name). Her old ones were "She's a bit much, isn't she, somebody really ought to tell her."
>
> Her new ones were "She's staying till the end, so save her a chair near us."
>
> Yours will be a sentence like that. It's what should have been said about you.

**`RISK`**

> But here's what worries me, {firstName}. The old ones have had years. The new ones will be a day old.
>
> And I told you the old ones are about to be said again, inside five to seven days.
>
> Lorraine heard hers the very same week.

**`QUESTION_1`**

> Has one small remark ever spoiled a good day for you?

**`QUESTION_1_REPLIES`:** `Yes, it has` · `Sometimes` · `I'm not sure`

**`AFTER_Q1` · `yes`**

> Then you know how quick it is. One remark, and there they are again.

**`AFTER_Q1` · `maybe`**

> It only takes the one. Somebody says it with a smile, and there they are again.

**`AFTER_Q1` · `unsure`**

> That's all right, dear. It's usually something so small that nobody else in the room would notice.

**`AFTER_Q1` · `default`**

> It's usually something small, dear, and it's over in a second.

**`SOLUTION`**

> So the reading clears the old words out. Something has to keep them out while the new ones take hold.
>
> That's what I'd like to do for you tonight. It's a protection ritual, and I do it with clear quartz.

**`LAVA_INTRO`** *(the engine's name for the stone; the quartz photo shows after it)*

> Clear quartz holds what's said to it. So I'll say your twelve new words over it, out loud, from the first to the last.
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
> Then I'll call you forward by your name, and say your new words over it, slowly.
>
> *(V1 `UPSELL_RITUAL[7]`: When I'm done, I'll place your stone under moonlight until dawn to lock the charge.)*

**`FEEL`**

> Some women feel it the night I work, {firstName}. Warmth in the chest. Dreams that stay with them after they wake.
>
> Others feel nothing at all, and the work's done just the same.

**`BUCKET`** *(one block for everyone; then the pause tap: `Tell me`)*

> You wear it on your left wrist. That's the side things come in on.
>
> When the old words come back, your new ones are already there.

**`DELIVERY`**

> *(V1 `UPSELL_DELIVERY[0]`: Once the ritual is complete, I'll ship your charged stone directly to you.)*
>
> It starts tonight, when I say them. So you're looked after before the bracelet even reaches you.
>
> When it comes, put it on. That's your whole part.

**`OFFER`**

> The protection ritual is {upsellPrice}, {firstName}.
>
> That includes your clear quartz bracelet, shipped straight to your door.
>
> Your reading does its job either way, and your new words are in it. This is to keep the old ones out while the new ones take hold.
>
> Shall I say your new words over your quartz tonight?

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
> Your reading does its job either way. It takes the old words out, and your twelve new ones are in it.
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
- **The chain, one line each:** `CONFIRMATION` says the reading takes them out, `SOLUTION` says something keeps them out. The citrine's part waits for Upsell 2.
- **The question** is the moment the quartz is for: a remark that brings the old words back.
- **Lorraine's two sentences** are checked against the letter by the test. Who said the first one is never mentioned.
- **Kept from V1 by reference:** the opening of the ritual, the altar, the moonlight, the shipping line and the address line. V1's "between 2 and 4am", "it's necessary work", the 30-day protection and the phrase on the lava stone's card are left out: they belong to the lava stone, or say she needs it.
- **V1 has no guarantee line on Upsell 1**, so there isn't one here. Upsell 2 carries it.
- **"Fine cracks inside every bead"** comes from the /fb crackle quartz script (`fbU2Crackle.ts`) and the photo.
