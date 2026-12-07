# Writer brief: /fb Upsell 2 stone test scripts

One writer per stone, each writing ONE full Upsell 2 chat script. No code, no git. Repo root = the OneDrive project folder.

## Context
- **The funnel:** a /fb buyer chats with Evelyn Cross, a warm, maternal seer in her late 50s, and pays about $35 for an **Energy Clearing**. Evelyn does it TONIGHT and emails the reading within 24 hours.
- **Upsell 1:** the Protection Ritual plus a lava stone on her **left** wrist.
  - Path A = she bought it and gave an address.
  - Path B = she declined it.
- **Upsell 2:** the scripted chat being written here, selling a bracelet at $47 with a $30 downsell.
- **The test:** 50% today's script, 25% Clear Crackle Quartz, 25% Rose Quartz.

## Read
1. `improve-v1/fb-u2-copy-test-transcripts-2026-12-07.md`, section **"Arm A: today's Upsell 2"**. This is THE ORIGINAL: follow its stages, order, questions, beats and length. (Arm B there is format reference only.)
2. `docs/superpowers/specs/2026-11-27-v1-fb-u2-copy-2026-hook-M-magnet.md`. Copy its FILE FORMAT:
   - `## STAGE` headings, with the same names and order;
   - one `- ` bullet per bubble;
   - `[AI: …]` lines for the two AI beats;
   - `## OTHER TOPICS` (### money / purpose / someone) and `## NOTES FOR BUILD`.
3. `improve-v1/fb-u2-stone-test-pitches-2026-12-07.md`: the stone facts and the chosen hooks, with their approved sample lines and Q1.

## The stones
- **Crackle, hook C2 "clear sight"** → `docs/superpowers/specs/2026-12-07-v1-fb-u2-stone-2026-crackle-C2-clear-sight.md`
  - **Trap:** the bracelet looks cracked. Tie the cracks to the one job with one picture: the cracks catch the light, so nothing stays hidden. Do NOT write the "you've been through fire" story; that was the rejected C1.
  - **Wrist:** right ("Always the right").
- **Rose, hook R2 "fill the space"** → `docs/superpowers/specs/2026-12-07-v1-fb-u2-stone-2026-rose-R2-fill-the-space.md`
  - **Trap:** never say or imply the hurt can come back or move back in, because that undercuts the U1 lava stone.
  - **Wrist:** left, her receiving side. The Path A extra line puts both stones on her left, each with its own job.
  - Money and purpose stay IN with swap lines: the space fills with love for herself, so she stops settling and backs herself.

## Rules (operator's)
1. **Every stage of the original, in order.** The STONES beat becomes the one stone's story. AFTER branches are 2 bubbles each; the default branch is 1. Keep bubble counts close to the original's.
2. **One picture at most.** Never explain one picture with another. No bubble that needs a second read.
3. **Questions are easy yes/no about her.**
   - Buttons look like "Yes, I would" / "I think so" / "I'm not sure".
   - Banned: why-questions, predicting others, herself through others' eyes, recalling quotes, poetic set-ups.
4. **About her.** A man appears only as what reaches her, never as the subject or what he'll do.
5. **Ritual + object.** Evelyn sets the stone TONIGHT during the clearing, and all she does is put it on. Nothing happens as she pays.
6. **Show it from outside.** Never "you've felt / you know / you've noticed". Signs come from what a friend says to her.
7. **Never say the block or hurt can return, or that the clearing can fail.** Describe the lava stone neutrally: it keeps out what isn't hers.
8. **Word for word from the original** (never flag them):
   - the two SOCIAL_PROOF lines;
   - PRICE lines 2–3 (the 30-day guarantee, and "I've never had anyone return one.");
   - the DOWNSELL lines "{firstName}... I hear you.", "Let me do something I don't normally do." and "This is the lowest I can offer, dear. The stones alone cost me nearly that.";
   - the URGENCY line "Your clearing will be powerful either way. I promise you that.";
   - the WHAT_RECEIVE line "Most of them start noticing shifts within the first week. Small things at first... a feeling, a coincidence, a conversation that seems too perfectly timed. Then bigger."
   - No new testimonials or statistics.
9. **No guide, ever.** $47 full. The $30 downsell is a bracelet already cleansed and prepared but not yet set to anyone, "on the same card". Never "eight stones".
10. **Style:** no em or en dashes, no CAPS for emphasis; plain, warm, mostly contractions; bubbles under ~30 words; "dear" now and then; predictions stated flat.
11. **Topics:** write love in full. OTHER TOPICS lists only the changed lines (stage, bubble number, new text). Someone = love lines with {personName}.
12. **AI beats (MANIFEST_REVEAL, MANIFEST_PERSONALIZE).** Write `[AI: …]` lines in the magnet spec's style:
    - 2 messages, 3 at most, each under 25 words, built from her main-chat answer;
    - never quote it back whole; never say what anyone else will do; add no new people, events or dates;
    - no "Say something like" samples; no field / frequency / signal / broadcast / vibration / universe; no dashes;
    - one fixed fallback line for each beat.
13. **NOTES FOR BUILD:**
    - the proposed product name;
    - the $47 card: header, button label (it also posts as her reply bubble) and small print ("$47 includes … + free shipping");
    - the $30 card: its line above the button and its small print;
    - which typed words go to which branch, for each question.

## Self-check
- `grep -n '[–—]' <file>` prints nothing.
- Every `?` line is an easy yes/no about her.
- The rule-8 lines are there word for word.
- No "guide", "eight stones", "you've felt", "you know" or "you've noticed". For rose, also no "come back", "return", "move back" or "creep".
- Read the love script once as the buyer, on a phone.

**Report:** the file path, the product name, bubble counts against the original's, the three questions with their buttons, judgment calls, and the self-check results.
