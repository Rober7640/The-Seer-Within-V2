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
});

// Lewis 2026-12-15: Spanish only for now; French tarot waits for its own paid test.
describe("localeCoversPage (tarot: per-hook)", () => {
  const translate = (loc: "es-US") => {
    registerData(loc, "tarot.headlines", { "cards-meant-alone": "…" });
    registerData(loc, "tarot.decks", { "return-mhf": { reads: { "cards-meant-alone": { a: ["…"] } } } });
  };
  for (const loc of ["es-US"] as const) {
    it(`${loc}: a translated hook+deck is covered on the lander, bridge and chat`, () => {
      translate(loc);
      for (const p of ["/fb-tarot", "/fb-tarot/b", "/fb-tarot/c", "/fb-tarot/chat"])
        expect(localeCoversPage(loc, p, "?hook=cards-meant-alone&deck=return-mhf"), p).toBe(true);
    });
    it(`${loc}: an untranslated hook, or an untranslated deck, stays English`, () => {
      translate(loc);
      expect(localeCoversPage(loc, "/fb-tarot", "?hook=cards-come-back&deck=return-mhf")).toBe(false);
      expect(localeCoversPage(loc, "/fb-tarot", "?hook=cards-meant-alone&deck=arcana-mfh")).toBe(false);
    });
    it(`${loc}: a chat link with NO hook is checked against DEFAULT_HOOK, so stays English (why the resume link carries hook)`, () => {
      translate(loc);
      expect(localeCoversPage(loc, "/fb-tarot/chat", "?resume=abc&src=recovery")).toBe(false);
      expect(localeCoversPage(loc, "/fb-tarot/chat", "?resume=abc&hook=cards-meant-alone&deck=return-mhf&src=recovery")).toBe(true);
    });
    it(`${loc}: checkout, upsells and success carry no hook and follow the funnel`, () => {
      for (const p of ["/fb-tarot/checkout", "/fb-tarot/welcome1", "/fb-tarot/welcome2", "/fb-tarot/success"])
        expect(localeCoversPage(loc, p, "?session_id=cs_1"), p).toBe(true);
    });
  }
  it("/fb pages are covered once the locale serves the funnel", () => {
    expect(localeCoversPage("fr-FR", "/fb/chat", "")).toBe(true);
  });
});
