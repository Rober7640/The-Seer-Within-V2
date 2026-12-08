// /fb Upsell 2 stone test (v1_fb_u2_stone_2026), arm C: rose quartz, the Rose Quartz Bracelet.
//
//   npx vitest run client/src/lib/upsellCopy/fbU2Rose.test.ts
//
// The approved script is parsed straight from the repo copy of it, and every bubble, question,
// button, AFTER branch, fallback and topic swap must match it exactly, for all four topics and
// both RITUAL_INSTRUCTION bubble-1 lines (candle / altar). Then the buy cards, the bracelet
// fields and the typed-answer matching are checked.

import { describe, expect, it } from "vitest";
import type { Bucket } from "@shared/types";
import { U2_BRACELET_INFO } from "@shared/u2Bracelets";
import { V1_CHAIN_2, V1_UPSELL2 } from "./v1";
import {
  detectRoseQ1,
  detectRoseQ2,
  detectRoseQ3,
  fbU2RoseCopy,
  ROSE_ACCEPT_LABEL,
  ROSE_CTA_HEADLINE,
  ROSE_CTA_PRICE_NOTE,
  ROSE_DOWNSELL_PRICE_NOTE,
  ROSE_DOWNSELL_REASSURANCE,
  ROSE_FULL_PRICE_SUCCESS_EXTRA,
  ROSE_RITUAL_ALTAR_LINE,
  ROSE_RITUAL_CANDLE_LINE,
} from "./fbU2Rose";
import { allStrings, expectedFor, readScript } from "./u2StoneSpec.testkit";

const SCRIPT = readScript("2026-12-07-v1-fb-u2-stone-2026-rose-R2-fill-the-space.md");
const TOPICS: Bucket[] = ["love", "money", "purpose", "someone"];

describe("arm C copy matches the script word for word", () => {
  for (const topic of TOPICS) {
    for (const candle of [false, true]) {
      it(`${topic}, candle ${candle}`, () => {
        const copy = fbU2RoseCopy({ bucket: topic, candle }) as unknown as Record<string, unknown>;
        const e = expectedFor(SCRIPT, topic);
        if (candle) (e.RITUAL_INSTRUCTION as string[])[0] = ROSE_RITUAL_CANDLE_LINE;
        for (const [k, v] of Object.entries(e)) expect([k, copy[k]]).toEqual([k, v]);
      });
    }
  }

  it("the altar line is the script's RITUAL_INSTRUCTION 1; the candle line is the one in NOTES", () => {
    expect(SCRIPT.main.RITUAL_INSTRUCTION.bubbles[0]).toBe(ROSE_RITUAL_ALTAR_LINE);
    expect(SCRIPT.notes).toContain(`"${ROSE_RITUAL_CANDLE_LINE}"`);
  });

  it("money and purpose swap 'the old hurt' out everywhere it was", () => {
    for (const t of ["money", "purpose"] as Bucket[]) {
      for (const s of allStrings(fbU2RoseCopy({ bucket: t, candle: false }))) {
        expect(s).not.toMatch(/old hurt|the hurt/);
      }
    }
  });

  it("someone keeps the love lines except AFTER_Q2 more, bubble 1", () => {
    const love = fbU2RoseCopy({ bucket: "love", candle: false });
    const someone = fbU2RoseCopy({ bucket: "someone", candle: false });
    expect({ ...someone, AFTER_Q2: null }).toEqual({ ...love, AFTER_Q2: null });
    expect(someone.AFTER_Q2!.more[0]).toContain("{personName}");
    expect(someone.AFTER_Q2!.more[1]).toBe(love.AFTER_Q2!.more[1]);
  });
});

describe("arm C: the bracelet, the cards and the AI beats", () => {
  const copy = fbU2RoseCopy({ bucket: "love", candle: false });

  it("sells rose: charge key, photo, shipping label", () => {
    expect(copy.bracelet).toBe("rose");
    expect(copy.braceletImage).toBe("/products/rose-quartz-1.jpg");
    expect(copy.shippingLabel).toBe(U2_BRACELET_INFO.rose.shippingLabel);
  });

  it("the buy cards say what NOTES FOR BUILD says", () => {
    for (const s of [
      ROSE_CTA_HEADLINE,
      ROSE_ACCEPT_LABEL,
      ROSE_CTA_PRICE_NOTE,
      ROSE_DOWNSELL_REASSURANCE,
      ROSE_DOWNSELL_PRICE_NOTE,
      ROSE_FULL_PRICE_SUCCESS_EXTRA,
    ]) {
      expect(SCRIPT.notes).toContain(s);
    }
    expect(copy.acceptLabel).toBe(ROSE_ACCEPT_LABEL);
    expect(copy.ctaHeadline).toBe(ROSE_CTA_HEADLINE);
    expect(copy.ctaPriceNote).toBe(ROSE_CTA_PRICE_NOTE);
    expect(copy.downsellReassurance).toBe(ROSE_DOWNSELL_REASSURANCE);
    expect(copy.downsellPriceNote).toBe(ROSE_DOWNSELL_PRICE_NOTE);
    expect(copy.fullPriceSuccessExtra).toBe(ROSE_FULL_PRICE_SUCCESS_EXTRA);
    expect(copy.downsellDeclineLabel).toBe(V1_UPSELL2.downsellDeclineLabel);
  });

  it("the AI beats are written by the server with the rose prompts", () => {
    expect(copy.aiPrompts).toBe("rose");
    expect(copy.REVEAL).toBeNull();
    expect(copy.PERSONALIZE).toBeNull();
  });

  it("today's stage order, no pauses, no placeholder names", () => {
    expect(copy.chain).toBe(V1_CHAIN_2);
    expect(copy.pauses).toEqual({});
    expect(copy.placeholderNames).toEqual([]);
  });

  it("no em or en dash anywhere, and nothing says the hurt comes back", () => {
    for (const t of TOPICS) {
      for (const candle of [false, true]) {
        for (const s of allStrings(fbU2RoseCopy({ bucket: t, candle }))) {
          expect(s).not.toMatch(/[–—]/);
          // PRICE 3 is a kept original line about refunds, not the hurt.
          if (s === "I've never had anyone return one.") continue;
          expect(s).not.toMatch(/(come|comes|coming) back|move back|returns?\b/i);
        }
      }
    }
  });
});

describe("arm C typed answers (NOTES FOR BUILD order)", () => {
  it("Q1", () => {
    const cases: Array<[string, string]> = [
      ["Yes, I would", "yes"],
      ["I think so", "maybe"],
      ["I'm not sure", "unsure"],
      ["I’d love that", "yes"],
      ["perhaps", "maybe"],
      ["no", "default"],
      ["I wouldn't", "default"],
      ["hmm", "default"],
    ];
    for (const [input, key] of cases) expect([input, detectRoseQ1(input)]).toEqual([input, key]);
  });
  it("Q2", () => {
    const cases: Array<[string, string]> = [
      ["Yes, it is", "yes"],
      ["I think so", "maybe"],
      ["Tell me more", "more"],
      ["I don't know", "maybe"],
      ["finally", "yes"],
      ["how?", "more"],
      ["no", "default"],
      ["it isn't", "default"],
    ];
    for (const [input, key] of cases) expect([input, detectRoseQ2(input)]).toEqual([input, key]);
  });
  it("Q3", () => {
    const cases: Array<[string, string]> = [
      ["Yes, I'm ready", "yes"],
      ["I think so", "maybe"],
      ["What exactly do I get?", "what"],
      ["I am not sure", "maybe"],
      ["I am", "yes"],
      ["yes, what do I get?", "yes"],
      ["not ready", "default"],
      ["no, what does it cost", "what"],
      ["nope", "default"],
    ];
    for (const [input, key] of cases) expect([input, detectRoseQ3(input)]).toEqual([input, key]);
  });
  it("every button value maps to its own key", () => {
    const c = fbU2RoseCopy({ bucket: "money", candle: true });
    for (const r of c.QUESTION_1_REPLIES) expect(c.detectIntent!.q1(r.text)).toBe(r.value);
    for (const r of c.QUESTION_2_REPLIES) expect(c.detectIntent!.q2(r.text)).toBe(r.value);
    for (const r of c.QUESTION_3_REPLIES) expect(c.detectIntent!.q3(r.text)).toBe(r.value);
  });
});
