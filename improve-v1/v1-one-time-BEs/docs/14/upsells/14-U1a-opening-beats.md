# 14-U1a — U1 beats *(The Twelve Words → Protection Ritual)*

| | |
|---|---|
| **Product sold** | the engine's **Protection Ritual + charged lava stone** (`be_protection_ritual`), unchanged. Price from `{upsellPrice}`, never typed |
| **Sells** | "Keep the old words out while the new ones settle." |
| **How** | A ritual Evelyn performs for her. The stone carries it |
| **Runs** | right after payment, before she has read anything. Every line is true of every buyer |
| **Personal details** | none beyond `{firstName}`, which falls back to "dear" |

**What the reading does, so what the upsell must never say**

| The reading | So never |
|---|---|
| gives her the words, the why and the replacement, whole | that it's incomplete, or won't work without the stone |
| never says who said it | anything about who |
| settles protect or keep small in cards 4–6 | which way it goes |
| gives her the replacement on the last page | any hint of the old words or the new ones |

---

## Opening beats

**`CONFIRMATION`**

> It's done, {firstName}. I'll lay your twelve and write the words out myself, and your reading will be with you in about 24 hours.
>
> You've nothing to do for that. Don't call around the family, and don't sit up trying to guess it.
>
> Before I let you go, there's one thing I'd like to do for you myself, dear.

**`GAP`**

> Your reading does its own job. You'll have what was said, why it was said, and the twelve words that replace it. It needs nothing added to it.
>
> But think how long you've had the old words, {firstName}. You've had them for years. The new ones will be a day old.
>
> When you put a young plant out, you put a bit of netting around it for the first few weeks. There's nothing wrong with the plant.

**`RISK`**

> I told you it's about to be said again. Somebody new will say it, somebody fond of you, with a smile.
>
> You'll know it when you hear it, because you'll have it written down.
>
> But people who've known you for years have their little sayings about you, and they won't stop because you've had a reading.
>
> On a good day you'll hear one and think nothing of it.
>
> Then you'll hear one when you're worn out, {firstName}, and you'll start to go along with it out of habit.
>
> That's what I'd like to keep off you for the first few weeks.

**`QUESTION_1`**

> Tell me honestly, {firstName}. Has somebody ever said a small thing about you, with a smile, and it was still going around your head days later?

**`QUESTION_1_REPLIES`:** `Yes, that's happened to me` · `I think so, yes` · `I'm not sure`

**`AFTER_Q1` · `yes`**

> Then you know how it goes.
>
> It didn't sound like much when it was said. It was afterwards you found you were still carrying it about.
>
> I'd rather the next one didn't get that far.

**`AFTER_Q1` · `maybe`**

> Most women only notice afterwards.
>
> You're doing the dishes, or driving home, and there it is again.
>
> I'd rather the next one didn't get that far.

**`AFTER_Q1` · `unsure`**

> That's all right. They're easy to miss, because they're usually said kindly.
>
> You'll hear them sooner once you've got your twelve words in front of you.
>
> I'd still like something standing guard while you get used to it.

**`AFTER_Q1` · `default`**

> You know the kind of thing I mean. It's small, and it's said with a smile.
>
> Let me keep those off you for a while.

**`SOLUTION`**

> So there's one more piece of work I do alongside a reading like yours. A Protection Ritual.
>
> I do it for you, {firstName}. It keeps the old words out while the new ones settle. It starts the night I do the work, so your stone doesn't have to reach you first.
>
> And I put it into something you can wear, so it's on you when you're out among people.

---

## The rest of the flow, so nothing old leaks

**Replace** = new line. **V1** = kept by reference, never retyped.

### Route

| Edge | V1 | 14 | Why |
|---|---|---|---|
| `LAVA_INTRO` → | `QUESTION_2` | `RITUAL` | V1's answers say "Your energy recognized it" |
| `FEEL` → | `QUESTION_3` | `BUCKET` | Same problem |

**`pauses`:** `RITUAL`: *I'm listening* · `BUCKET`: *Tell me*

### Lines

| Export · index | 14 |
|---|---|
| `LAVA_INTRO[0–2]` | V1 |
| `LAVA_INTRO[3]` | When a volcano erupts, the old ground goes and new ground is left behind. New ground wants a little while before you walk on it. |
| `LAVA_INTRO[4]` | The stone is porous, full of tiny holes. What's said at you goes into the stone before it gets to you. |
| `RITUAL[0, 2, 4, 6, 7]` | V1 |
| `RITUAL[1]` | Tonight, between 2 and 4am, when the house is quiet, I'll begin. |
| `RITUAL[3]` | I'll call you forward by your three cards. The Sun, Strength and Justice are more than enough to find you by. |
| `RITUAL[5]` | I'll circle your stone with sage smoke seven times. Each time around I tell it out loud what it's for: to keep out what was said behind your back. |
| `FEEL[0]` | Some women feel it the night I work, {firstName}. |
| `FEEL[1]` | Warmth in the chest. Dreams that stay with them after they wake. |
| `FEEL[2]` | Others feel nothing at all, and the work's done just the same. |
| `DELIVERY[0–3]` | V1 |
| `DELIVERY[4]` | The protection holds strong for at least 30 days, longer for most people. That's time enough for twelve new words to feel like yours. |
| `OFFER[0–1]` | V1 |
| `OFFER[2]` | If you were at my table I'd tell you to have both. The reading gives you the new words. The stone keeps the old ones out while they settle. |
| `OFFER[3]` | Shall I do your stone tonight? |
| `SUCCESS[0, 3, 4]` | V1 |
| `SUCCESS[1]` | Your reading and your stone are both booked now. |
| `SUCCESS[2]` | I'll do your stone tonight. Your reading still comes in about 24 hours. |
| `SHIPPING_CONFIRMED[0–2]` | V1 |
| `SHIPPING_CONFIRMED[3]` | If you feel warmth tonight, or your dreams run vivid, that's me. |
| `SHIPPING_CONFIRMED[4]` | Watch your inbox. Your reading arrives in about 24 hours. |
| `SHIPPING_CONFIRMED[5]` | Thank you for letting me do this, {firstName}. |
| `SHIPPING_CONFIRMED[6]` | Read it when it comes, dear. Don't wait for the stone. |
| `SOFT_DECLINE[0]` | I understand, {firstName}. That's your call. |
| `SOFT_DECLINE[1]` | Your reading's whole without the stone. You'll have everything I promised you. |
| `SOFT_DECLINE[2]` | If somebody says a little something about you this week, don't agree with it. That's all you need to remember. |
| `SOFT_DECLINE[3]` | For now, watch your inbox. Your reading arrives in about 24 hours. |
| `SOFT_DECLINE[4]` | Take care of yourself, dear. And no calling around the family. |

### The stone block (`bucketMessages`, one for every buyer)

> Once your stone is charged, it keeps watch over what's said to you.
>
> `UPSELL_BUCKET_MESSAGES.love[1]` — V1's left-wrist line, kept because `DELIVERY` and U2 lean on it
>
> The left side takes things in. Every "that's just how she is", every little joke at the table, comes in on that side first.
>
> The stone takes the weight of it before it gets to you. You'll still hear every word, {firstName}. It won't settle, that's all.
>
> It doesn't do your reading's job. Your reading gives you the new words. The stone stands on your left while they settle.

**`acceptLabel`:** Yes, keep the old words out

**`ctaReassurance`:** Take your time.

**`placeholderNames`:** `["Friend"]`

---

## Build notes

- **"It needs nothing added to it"** comes before the pitch on purpose, so nobody reads the stone as the missing half.
- **The hook is about her:** a small thing said with a smile that she carried about for days. She can answer it in a second.
- **The one picture** is the netting around a young plant.
- **"Tonight" is only ever about the stone.** The reading is always "about 24 hours".
- ⚠ **Many of these buyers already have a lava stone** from the front end, as on 11.
