# 14-U2a — U2 beats *(PATH_A and PATH_B → the Manifestation Bracelet)*

| | |
|---|---|
| **Product sold** | the engine's **Manifestation Bracelet** (`be_bracelet`), unchanged. $47, downsell $30 |
| **Sells** | "Keep the old words out while the new ones settle." |
| **How** | Evelyn reads her twelve new words over the eight stones, out loud. The bracelet carries them |
| **The angle** | The stone minds what other people say about her. The bracelet is for what she says about herself |
| **Personal details** | none beyond `{firstName}` |

**The trap.** V1 sells "calling it in", which promises somebody or something arriving. Here the bracelet works on her side only and says so. It also never says what the new words are, and never says the reading needs it.

**Path A** follows a yes to the stone. **Path B** follows a no: it doesn't argue, and starts from a card she already has.

---

## Opening beats

**`PATH_A_OPEN`** *(took the stone)*

> {firstName}... both are booked. Your reading and your stone.
>
> Your stone goes on my altar tonight. Your reading will be with you in about 24 hours.
>
> One more thing while I've got you. The stone minds what other people say about you.
>
> This is about what you say, {firstName}.
>
> "Oh, don't mind me." "That's just me." You've said things like that for so long you don't hear them any more.
>
> That's the other way the old words get in. You let them in yourself, to be polite.

**`PATH_B_OPEN`** *(declined the stone)*

> {firstName}... the stone's your call, and I'll leave it there. Your reading will be with you in about 24 hours either way.
>
> But before I lay your twelve, there's one card I want to say a bit more about.
>
> The Sun. Look at the child on that horse, arms flung out wide. Nobody's told that child what she's like yet, so she isn't saying sorry for any of it.
>
> Now listen to yourself for a day, {firstName}. "Oh, don't mind me." "That's just me." You've said things like that for so long you don't hear them any more.
>
> That's one way the old words get in. You let them in yourself, to be polite.

---

## The rest of the flow, so nothing old leaks

### Route

| Edge | V1 | 14 | Why |
|---|---|---|---|
| `PATH_A_OPEN`, `PATH_B_OPEN` → | `MANIFEST_REVEAL` | `GAP` | The AI reveal needs a bucket 14 doesn't have |
| `GAP` → | `QUESTION_1` | `INTRODUCE` | Q1's text is about "calling something in" |
| `STONES` → | `QUESTION_2` | `RITUAL_INSTRUCTION` | Same, and it skips `MANIFEST_PERSONALIZE` |
| `WHAT_RECEIVE` → | `QUESTION_3` | `PRICE` | Q3 is "start calling it in". Social proof is skipped, as on 12: no testimonials |

**`pauses`:** `GAP`: *Go on* · `STONES`: *I'm listening* · `WHAT_RECEIVE`: *Tell me*

### Lines

| Export · index | 14 |
|---|---|
| `GAP[0]` | Your reading gives you twelve new words. That part's settled, and it doesn't need this or anything else. |
| `GAP[1]` | But new words settle by being used, {firstName}. The more you say them, the less room there is for the old ones. |
| `GAP[2]` | So I'd like them on you, where you'll see them. |
| `INTRODUCE[0]` | V1 |
| `INTRODUCE[1]` | It isn't to guard you, and it isn't to pull anybody to you. It's for what goes out from you. |
| `INTRODUCE[2]` | Eight stones on one bracelet, and each one has its own job. |
| `INTRODUCE[3]` | I call it a Manifestation Bracelet, and I only offer it to women who've got new words coming. |
| `INTRODUCE[4]` | You have, {firstName}. I'm writing yours. |
| `STONES[0]` | Eight stones, {firstName}. Each one helps the new words along in its own way. |
| `STONES[1]` | Green Aventurine — the luck stone. This one opens doors. New connections. Unexpected opportunities. The good things you talked yourself out of before anybody else could. |
| `STONES[2]` | Citrine — the merchant's stone. Traders have carried it for centuries. It's for the feeling that you deserve what's coming to you. |
| `STONES[3]` | Amethyst — your intuition amplifier. It helps you catch the old words while they're still on the tip of your tongue. |
| `STONES[4]` | Tiger's Eye — the stone of bold action. It goes to work on the moments when you'd normally hang back, and it gets you to say yes. |
| `STONES[5]` | And four more working together. Clear Quartz, Hematite, Pyrite and Malachite. They hold the rest steady while something new takes. |
| `STONES[6]` | Eight stones, all charged while your twelve are on my table. |
| `RITUAL_INSTRUCTION[0]` | V1 |
| `RITUAL_INSTRUCTION[1]` | Your right side is the side that reaches out. Every hand you shake, every door you knock on, every time you say what you'd like. |
| `RITUAL_INSTRUCTION[2]` | When your twelve new words are written, I read them over the stones, out loud, once for each stone. |
| `RITUAL_INSTRUCTION[3]` | So when you catch sight of it on your wrist, you'll know what it's carrying. |
| `RITUAL_INSTRUCTION[4]` | It won't change what other people say, {firstName}. I'm not going to pretend it does. It keeps your own words going out, so the old ones don't get back in that way. |
| `RITUAL_PATH_A_EXTRA` | And with your lava stone on your left for what comes IN, and the bracelet on your right for what goes OUT, the old words haven't got a way back. |
| `WHAT_RECEIVE[0]` | I do the charging while your twelve are on my table. By the time the bracelet reaches you, it's done. |
| `WHAT_RECEIVE[1]` | You'll also get a short guide. It's a 3-minute ritual for the mornings, and it's simple. |
| `WHAT_RECEIVE[2]` | What you'll likely notice first is small. You'll start to say "don't mind me", and you'll stop halfway. |
| `PRICE[0]` | V1 |
| `PRICE[1]` | There's a 30-day guarantee. If you don't feel the difference in yourself, every penny back. |
| `URGENCY[0]` | I can only charge the stones while your twelve are on my table, {firstName}. Once your reading's sent, that's done. |
| `URGENCY[1]` | You get your twelve new words either way, bracelet or no bracelet. |
| `URGENCY[2]` | But if you'd like them on your right wrist as well... this is the moment. |
| `DOWNSELL[0, 1, 5]` | V1 |
| `DOWNSELL[2]` | I have a bracelet that's already been cleansed and prepared. It just hasn't been charged to anyone yet. It won't carry your words the way a fresh one would... |
| `DOWNSELL[3]` | But I can still read them over it once before it goes in the mail. The stones do their work on their own. |
| `DOWNSELL[4]` | I can send it to you for $30 instead. Same eight stones. Just prepared differently. |
| `SUCCESS[0, 3]` | V1 |
| `SUCCESS[1]` | I'll do your Manifestation Bracelet while your twelve are on my table. |
| `SUCCESS[2]` | Eight stones, with your new words read over them. |
| `SUCCESS_HAS_SHIPPING[0, 3]` | V1. `[1, 2]` as `SUCCESS[1, 2]` |
| `SUCCESS_NEEDS_SHIPPING[0, 3, 4]` | V1. `[1, 2]` as `SUCCESS[1, 2]` |
| `SHIPPING_CONFIRMED[0–2]` | V1 |
| `SHIPPING_CONFIRMED[3]` | Watch your inbox. Your reading arrives in about 24 hours. |
| `SHIPPING_CONFIRMED[4]` | Thank you for letting me do this, {firstName}. |
| `SHIPPING_CONFIRMED[5]` | Read it the day it comes, dear. Don't wait for the bracelet. |
| `SOFT_DECLINE[0]` | I understand, {firstName}. Your reading does its job with or without it. |
| `SOFT_DECLINE[1]` | When your new words come, read them out loud. I ask everyone to. |
| `SOFT_DECLINE[2]` | Watch your inbox. Your reading arrives in about 24 hours. |
| `SOFT_DECLINE[3]` | Take care, dear. I'll get back to your cards. |

**`downsellDeclineLabel`:** No thanks, just my reading

**`downsellReassurance`:** empty, because the bubble above already says it

**`placeholderNames`:** `["Friend"]`

---

## Build notes

- **How this stays one idea with U1.** U1 keeps the old words out when other people say them. U2 keeps them out when she says them. Neither touches what the reading does.
- **"I only offer it to women who've got new words coming"** is true of every buyer.
- **Path A's circuit line is rewritten.** V1's says "manifestation" and "broadcasting in perfect harmony", which is a different idea.
- **`PRICE[2]`** ("I've never had anyone return one") is left out: nothing backs it.
- **`DOWNSELL[4]` types $30.** It must match the engine's downsell price.
- ⚠ **`URGENCY` is a story deadline, not a coded one.** The page shows only once, straight after payment.
- ⚠ **Many of these buyers already have the bracelet**, as on 11.
