// Flow B's scripted candle/number/topic lines must localize like flow A's copy:
// French twin when one is registered, English per-line otherwise, English visitor
// byte-identical. (The French TRANSLATIONS are a separate content item via
// funnel-localize + operator approval; this only proves the wiring.)
import { describe, it, expect, afterEach } from "vitest";
import { registerCatalog } from "@shared/i18n";
import { __setLocaleForTests } from "@/lib/locale";
import { fbBNameLines, fbBTopicLines } from "./fbChatFlowB";

afterEach(() => __setLocaleForTests(null));

describe("fbChatFlowB static copy is locale-aware", () => {
  it("English visitor: byte-identical to the approved lines", () => {
    __setLocaleForTests("en");
    const lines = fbBNameLines("Marie");
    expect(lines[0]).toBe("Marie...");
    expect(lines).toContain("Now, what's weighing on your heart today?");
    expect(fbBTopicLines("love", "Marie")[0]).toBe(
      "Love. That's where the smoke was pulling, Marie.",
    );
  });

  it("French visitor: returns the French twin when one is registered", () => {
    registerCatalog("fr-FR", {
      "Now, what's weighing on your heart today?":
        "Alors, qu'est-ce qui vous pèse sur le cœur aujourd'hui ?",
    });
    __setLocaleForTests("fr-FR");
    expect(fbBNameLines("Marie")).toContain(
      "Alors, qu'est-ce qui vous pèse sur le cœur aujourd'hui ?",
    );
  });

  it("French visitor: falls back to the English line when no twin exists", () => {
    __setLocaleForTests("fr-FR");
    expect(fbBNameLines("Marie")).toContain(
      "I said your name out loud just now, and the candle beside me bent. Hard to one side.",
    );
  });
});

// /fb chat OPENER test (v1_fb_opener_2026): two challengers to the candle smoke.
// Control (no opener) must stay byte-identical; the arms are English-only plain strings.
import { fbBPersonLines } from "./fbChatFlowB";

describe("opener test arms (v1_fb_opener_2026)", () => {
  // "Maria" = 4+1+9+9+1 = 24 → 6
  const SIX = "Sixes hold everyone else together... and quietly wait for someone to hold them.";

  it("control (no opener) is today's B, line for line", () => {
    __setLocaleForTests("en");
    expect(fbBNameLines("Maria")).toEqual([
      "Maria...",
      "I said your name out loud just now, and the candle beside me bent. Hard to one side.",
      "Like someone had opened a door. But every window in this room is shut.",
      "Then it gave off a thin line of black smoke.",
      "I've sat with candles for over forty years, dear. I know what that means.",
      "Your name carries a number too. Maria comes to a 6.",
      SIX,
      "Everything we discuss stays between us... our secret.",
      "Now, what's weighing on your heart today?",
    ]);
    expect(fbBNameLines("Maria", undefined)).toEqual(fbBNameLines("Maria"));
    expect(fbBTopicLines("someone", "Maria", undefined)).toEqual(fbBTopicLines("someone", "Maria"));
  });

  it("second name: the operator's lines, word for word", () => {
    __setLocaleForTests("en");
    expect(fbBNameLines("Maria", "name")).toEqual([
      "Maria...",
      "I said your name to the candle. The flame leaned toward me.",
      "And then something odd. Another name came with yours.",
      "Not clearly. Just the first sound of it, soft, like a breath.",
      "Someone is tied to you right now, Maria. Closer than you think.",
      "Your name holds a number too. Maria comes to a 6.",
      SIX,
      "Who have you been thinking about, dear?",
      "Or is something else weighing on your heart?",
      "Whatever you share stays between the two of us.",
    ]);
  });

  it("two candles: the operator's lines plus the one added line for the topic buttons", () => {
    __setLocaleForTests("en");
    expect(fbBNameLines("Maria", "candles")).toEqual([
      "Maria...",
      "I keep two candles lit when I read. Red for the heart. Green for the path ahead.",
      "When I said your name, the green one didn't move.",
      "The red one jumped. Tall, then low, then tall again.",
      "Then it leaned toward the door. Like it was waiting for someone.",
      "Your name holds a number too. Maria comes to a 6.",
      SIX,
      "Tell me, Maria. Who's on your heart right now?",
      "Or is something else weighing on you?",
      "Whatever you share stays between the two of us.",
    ]);
  });

  it("a name with no A–Z letters skips both number lines in every arm", () => {
    __setLocaleForTests("en");
    for (const opener of [undefined, "name", "candles"] as const) {
      expect(fbBNameLines("李", opener).join(" ")).not.toMatch(/number/);
    }
  });

  it("no arm mentions the smoke; every topic line in every arm is set", () => {
    __setLocaleForTests("en");
    for (const opener of ["name", "candles"] as const) {
      expect(fbBNameLines("Maria", opener).join(" ")).not.toMatch(/smoke/i);
      for (const bucket of ["love", "money", "purpose", "someone"] as const) {
        const lines = fbBTopicLines(bucket, "Maria", opener);
        expect(lines.length).toBeGreaterThanOrEqual(2);
        expect(lines.join(" ")).not.toMatch(/smoke/i);
        expect(lines.join(" ")).toContain("Maria");
      }
      expect(fbBTopicLines("someone", "Maria", opener).at(-1)).toBe("Tell me... what's their first name?");
    }
  });

  it("the person's name gets each arm's payoff line, then the tangled line", () => {
    expect(fbBPersonLines("Marcus", "name")).toEqual([
      "Marcus...",
      "Yes. That's the sound I heard.",
      "Their energy is tangled with yours... and so is something else.",
    ]);
    expect(fbBPersonLines("Marcus", "candles")[1]).toBe(
      "The moment you typed that name, the red flame stood straight up.",
    );
  });

  it("the arms stay English for a French visitor (they never reach French traffic)", () => {
    registerCatalog("fr-FR", { "Or is something else weighing on you?": "XX" });
    __setLocaleForTests("fr-FR");
    expect(fbBNameLines("Marie", "candles")).toContain("Or is something else weighing on you?");
  });
});
