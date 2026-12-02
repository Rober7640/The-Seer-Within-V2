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
