// Stripe's back arrow must return a translated /fb-tarot buyer to a chat that is still
// translated. Without the hook, coverage falls back to DEFAULT_HOOK → English, and her
// later purchase books as an English order. English links must stay byte-identical.
import { describe, it, expect } from "vitest";
import { buildChatCancelPath } from "../../server/routes";

const alone = { hook: "cards-meant-alone", deck: "return-mhf" };

describe("buildChatCancelPath", () => {
  it("Spanish tarot carries its lander", () => {
    expect(buildChatCancelPath("v1-tarot", "es-US", alone)).toBe(
      "/fb-tarot/chat?cancelled=true&hook=cards-meant-alone&deck=return-mhf",
    );
  });
  it("English is byte-identical on every funnel, even when the hook is known", () => {
    expect(buildChatCancelPath("v1-tarot", "en", alone)).toBe("/fb-tarot/chat?cancelled=true");
    expect(buildChatCancelPath("v1-fb", "en")).toBe("/fb/chat?cancelled=true");
    expect(buildChatCancelPath(undefined, "en")).toBe("/chat?cancelled=true");
  });
  it("Spanish/French /fb is unchanged", () => {
    expect(buildChatCancelPath("v1-fb", "es-US", alone)).toBe("/fb/chat?cancelled=true");
    expect(buildChatCancelPath("v1-fb", "fr-FR")).toBe("/fb/chat?cancelled=true");
  });
  it("a tarot buyer with no known hook keeps the old link", () => {
    expect(buildChatCancelPath("v1-tarot", "es-US")).toBe("/fb-tarot/chat?cancelled=true");
  });
});
