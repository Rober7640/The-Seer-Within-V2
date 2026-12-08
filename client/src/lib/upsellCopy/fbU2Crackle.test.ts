// /fb Upsell 2 stone test (v1_fb_u2_stone_2026), arm B: crackle quartz, the Clear Sight
// Bracelet.
//
//   npx vitest run client/src/lib/upsellCopy/fbU2Crackle.test.ts
//
// The approved script is parsed straight from the repo copy of it, and every bubble, question,
// button, AFTER branch, fallback and topic swap must match it exactly, for all four topics.
// Then the buy cards, the bracelet fields and the typed-answer matching (with the traps from
// the script's NOTES FOR BUILD) are checked.

import { describe, expect, it } from "vitest";
import type { Bucket } from "@shared/types";
import { U2_BRACELET_INFO } from "@shared/u2Bracelets";
import { V1_CHAIN_2, V1_UPSELL2 } from "./v1";
import {
  CRACKLE_ACCEPT_LABEL,
  CRACKLE_CTA_HEADLINE,
  CRACKLE_CTA_PRICE_NOTE,
  CRACKLE_DOWNSELL_PRICE_NOTE,
  CRACKLE_DOWNSELL_REASSURANCE,
  CRACKLE_FULL_PRICE_SUCCESS_EXTRA,
  detectCrackleQ1,
  detectCrackleQ2,
  detectCrackleQ3,
  fbU2CrackleCopy,
} from "./fbU2Crackle";
import { allStrings, expectedFor, readScript } from "./u2StoneSpec.testkit";

const SCRIPT = readScript("2026-12-07-v1-fb-u2-stone-2026-crackle-C2-clear-sight.md");
const TOPICS: Bucket[] = ["love", "money", "purpose", "someone"];

describe("arm B copy matches the script word for word", () => {
  for (const topic of TOPICS) {
    it(`${topic}`, () => {
      const copy = fbU2CrackleCopy({ bucket: topic }) as unknown as Record<string, unknown>;
      const e = expectedFor(SCRIPT, topic);
      for (const [k, v] of Object.entries(e)) expect([k, copy[k]]).toEqual([k, v]);
    });
  }

  it("the topic swaps really differ (money, purpose, someone change GAP 2, Q1 and the fallback)", () => {
    const love = fbU2CrackleCopy({ bucket: "love" });
    for (const t of ["money", "purpose", "someone"] as Bucket[]) {
      const c = fbU2CrackleCopy({ bucket: t });
      expect(c.GAP[1]).not.toBe(love.GAP[1]);
      expect(c.QUESTION_1).not.toBe(love.QUESTION_1);
      expect(c.personalizeFallback).not.toBe(love.personalizeFallback);
      expect(c.STONES).toEqual(love.STONES);
    }
    expect(fbU2CrackleCopy({ bucket: "someone" }).GAP[1]).toContain("{personName}");
  });

  it("the REVEAL fallback is the same for every topic", () => {
    const set = new Set(TOPICS.map((t) => fbU2CrackleCopy({ bucket: t }).revealFallback));
    expect(set.size).toBe(1);
  });
});

describe("arm B: the bracelet, the cards and the AI beats", () => {
  const copy = fbU2CrackleCopy({ bucket: "love" });

  it("sells crackle: charge key, photo, shipping label", () => {
    expect(copy.bracelet).toBe("crackle");
    expect(copy.braceletImage).toBe("/products/crackle-quartz-1.jpg");
    expect(copy.shippingLabel).toBe(U2_BRACELET_INFO.crackle.shippingLabel);
  });

  it("the buy cards say what NOTES FOR BUILD says", () => {
    for (const s of [
      CRACKLE_CTA_HEADLINE,
      CRACKLE_ACCEPT_LABEL,
      CRACKLE_CTA_PRICE_NOTE,
      CRACKLE_DOWNSELL_REASSURANCE,
      CRACKLE_DOWNSELL_PRICE_NOTE,
      CRACKLE_FULL_PRICE_SUCCESS_EXTRA,
    ]) {
      expect(SCRIPT.notes).toContain(s);
    }
    expect(copy.acceptLabel).toBe(CRACKLE_ACCEPT_LABEL);
    expect(copy.ctaHeadline).toBe(CRACKLE_CTA_HEADLINE);
    expect(copy.ctaPriceNote).toBe(CRACKLE_CTA_PRICE_NOTE);
    expect(copy.downsellReassurance).toBe(CRACKLE_DOWNSELL_REASSURANCE);
    expect(copy.downsellPriceNote).toBe(CRACKLE_DOWNSELL_PRICE_NOTE);
    expect(copy.fullPriceSuccessExtra).toBe(CRACKLE_FULL_PRICE_SUCCESS_EXTRA);
    expect(copy.downsellDeclineLabel).toBe(V1_UPSELL2.downsellDeclineLabel);
    expect(SCRIPT.notes).toContain(`"${copy.downsellDeclineLabel}"`);
  });

  it("the AI beats are written by the server with the crackle prompts", () => {
    expect(copy.aiPrompts).toBe("crackle");
    expect(copy.REVEAL).toBeNull();
    expect(copy.PERSONALIZE).toBeNull();
  });

  it("today's stage order, no pauses, no placeholder names", () => {
    expect(copy.chain).toBe(V1_CHAIN_2);
    expect(copy.pauses).toEqual({});
    expect(copy.placeholderNames).toEqual([]);
  });

  it("no em or en dash anywhere", () => {
    for (const t of TOPICS) {
      for (const s of allStrings(fbU2CrackleCopy({ bucket: t }))) expect(s).not.toMatch(/[–—]/);
    }
  });

  it("an unknown topic reads as love", () => {
    expect(fbU2CrackleCopy({ bucket: "career" as Bucket }).QUESTION_1).toBe(copy.QUESTION_1);
  });
});

describe("arm B typed answers (NOTES FOR BUILD order)", () => {
  it("Q1", () => {
    const cases: Array<[string, string]> = [
      ["Yes, a lot", "yes"],
      ["Sometimes", "maybe"],
      ["I'm not sure", "unsure"],
      ["I don’t know", "unsure"],
      ["not always", "maybe"],
      ["all the time", "yes"],
      ["I do", "yes"],
      ["I don't", "default"],
      ["no", "default"],
      ["never", "default"],
      ["hmm", "default"],
      ["kind of, yes", "maybe"],
    ];
    for (const [input, key] of cases) expect([input, detectCrackleQ1(input)]).toEqual([input, key]);
  });
  it("Q2", () => {
    const cases: Array<[string, string]> = [
      ["Yes, I would", "yes"],
      ["I think so", "maybe"],
      ["Tell me more", "more"],
      ["Yes, tell me more", "more"],
      ["I’d love that", "yes"],
      ["not sure", "maybe"],
      ["no", "default"],
      ["I wouldn't", "default"],
    ];
    for (const [input, key] of cases) expect([input, detectCrackleQ2(input)]).toEqual([input, key]);
  });
  it("Q3", () => {
    const cases: Array<[string, string]> = [
      ["Yes, I'm ready", "yes"],
      ["I think so", "maybe"],
      ["What exactly do I get?", "what"],
      ["I am not sure", "maybe"],
      ["not ready", "default"],
      ["no", "default"],
      ["let's do it", "yes"],
      ["how much is it", "what"],
    ];
    for (const [input, key] of cases) expect([input, detectCrackleQ3(input)]).toEqual([input, key]);
  });
  it("every button value maps to its own key", () => {
    const c = fbU2CrackleCopy({ bucket: "love" });
    for (const r of c.QUESTION_1_REPLIES) expect(c.detectIntent!.q1(r.text)).toBe(r.value);
    for (const r of c.QUESTION_2_REPLIES) expect(c.detectIntent!.q2(r.text)).toBe(r.value);
    for (const r of c.QUESTION_3_REPLIES) expect(c.detectIntent!.q3(r.text)).toBe(r.value);
  });
});
