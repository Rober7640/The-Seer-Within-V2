import { describe, it, expect, beforeEach } from "vitest";
import { registerData, __resetI18nForTests } from "@shared/i18n";
import { localeServesPath, localeCoversPage } from "@/l10n/coverage";

beforeEach(() => __resetI18nForTests());

describe("localeServesPath", () => {
  it("French serves /fb and the legal pages", () => {
    for (const p of ["/fb", "/fb/chat", "/fb/welcome2", "/privacy", "/terms/", "/refund"])
      expect(localeServesPath("fr-FR", p), p).toBe(true);
  });
  it("French never serves /fb-tarot or other funnels or the V2 app", () => {
    for (const p of ["/fb-tarot", "/fb-tarot/chat", "/fb-palm", "/fb-palm/chat", "/fb2", "/gdn/chat", "/fb-read", "/login", "/reading", "/", "/chat"])
      expect(localeServesPath("fr-FR", p), p).toBe(false);
  });
  it("English serves everything", () => {
    expect(localeServesPath("en", "/fb-palm")).toBe(true);
  });
});

describe("localeCoversPage (tarot out of French scope)", () => {
  it("tarot pages are never covered for French (fb-only scope)", () => {
    // Even a fully-translated tarot hook+deck must report NOT covered, because the
    // fb-only serves-gate fires before the translation check.
    registerData("fr-FR", "tarot.headlines", { "cards-come-back": "Reviendra-t-il ?" });
    registerData("fr-FR", "tarot.decks", { "return-mhf": { reads: { "cards-come-back": { a: ["…"] } } } });
    expect(localeCoversPage("fr-FR", "/fb-tarot", "?hook=cards-come-back&deck=return-mhf")).toBe(false);
    for (const p of ["/fb-tarot/checkout", "/fb-tarot/welcome1", "/fb-tarot/welcome2", "/fb-tarot/success"])
      expect(localeCoversPage("fr-FR", p, "?session_id=cs_1"), p).toBe(false);
  });
  it("/fb pages are covered once the locale serves the funnel", () => {
    expect(localeCoversPage("fr-FR", "/fb/chat", "")).toBe(true);
  });
});
