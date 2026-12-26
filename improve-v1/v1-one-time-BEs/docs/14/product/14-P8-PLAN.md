# 14-P8: where the rewrite stands (2026-12-26)

**Joel approved the direction ("yes")** on `14-P8-reading-05.md`: Evelyn writes the name on a real object on her table, the opening says plainly what it means, and the object pays off in "The words that replace it" and the last scene. No imagined "I found you in a..." scene anywhere. P7's twelve cards, sections, passages, "What was said" and "Why it was said" stay word for word unless they mention the old scene.

**Done:** 05 (approved). 01, 02, 03, 04 first drafts: written, NOT yet checked or reread.
**To write:** 06, 07, 08, 09, 11, 22, 33. Same method: `p8-build/lib.py` (helpers) and `p8-build/a.py` (how 01-04 were made from P7).

| # | Object, and what the opening says it means | The act | The last scene |
|---|---|---|---|
| 06 | Flap of a moving box, printed HEAVY, TWO PEOPLE TO LIFT. Two people in the picture; only ever saw you | Evelyn lifts the box alone, to the knees: "It's heavy." Nobody ever told you that. What's in it is other people's; your invitation at the bottom. Put it down; the floor doesn't creak | Next-door man takes a side: "I never knew it was heavy. Which end do you want?" |
| 07 | Seating plan from a church supper, one place blank; her name runs over the gap | Held to the light: a name was there first and was rubbed out. She'd called to say don't go to any trouble. Evelyn's first guess (somebody said no) is wrong. Write her back in | The woman who ran the suppers: "We never gave the chair away. We put it out every time." "Does she know?" "I suppose nobody's told her" |
| 08 | Old blank check, her name on the top line, where it says whose account it is | Evelyn counts a jar of change, she counts too; hers is a quarter less. Nearly rubs hers out. "Go through it again. Slower." One is a brown button. "You had it right." Then the signature line: she decides | Paper boy slides the button back: "That's not a real one. I'll have a real one, please." Keep the electric bill for next door |
| 09 | Brown parcel paper stamped FRAGILE, been halfway round the world; the cup in it arrived | Nobody stamps FRAGILE on what stays in a cupboard, only on what's being SENT. One corner crushed before, taped up, sent on. "And what did it do afterward?" "It went on" | The cup came from the friend she sent a thumbs-up. All four lines sent. "I thought it had got broken. You never said" |
| 11 | Newspaper weather page: Fair and dry, while it pours outside. You say it's raining; people hold up the paper | "There's a drip in the hall." Evelyn looks, sees nothing, says so; you go quiet. Then she puts her hand flat on the wall: wet | New paper hits the step, Fair and dry. Neighbor looks at paper, sky, then Evelyn: "What do you think?" |
| 22 | Roll of wallpaper; the name wouldn't fit the first length, she had to unroll more. Not too big, measured wrong | Evelyn draws it as you say it. "Not there, that's a wall." "That's the drains." The roll snaps shut onto the floor: "It's paper." Tins on the corners | Neighbor can't find room for a cup: "You'd better move that chair, it's in the way of the front door" |
| 33 | The paper plate itself: a plate with your name on isn't for passing along | Last slice of pie on it; Evelyn starts to give it away; "we could share it"; waits; "That one." Your name was on it before there was anything on it | The back step again: the other child breaks a bit off, holds it beside yours, shuts one eye, holds it out. You take it |

**Rules:** no season in Evelyn's "tonight" · never hint who said it · banned words are in `n8n/scripts/check-14-reading.py` (includes "number") · card 7 names the habit as "She's only you, ..." with no scene.

**After all twelve:** point the checker, build and `all-14.sh` from P7 to P8 · read all twelve · rebuild PDFs · board · then rerun the n8n test workflow. Nothing pushed; the board's `go-dev` question is unanswered.
