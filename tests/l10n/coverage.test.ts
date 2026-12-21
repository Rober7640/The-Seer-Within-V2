import { describe, it, expect, beforeEach } from "vitest";
import { registerData, __resetI18nForTests } from "@shared/i18n";
import { localeServesPath, localeCoversPage } from "@/l10n/coverage";
import { localeDef } from "@shared/locales";

beforeEach(() => __resetI18nForTests());

describe("localeServesPath", () => {
  it("French serves /fb and /fb-tarot, and the legal pages", () => {
    for (const p of ["/fb", "/fb/chat", "/fb/welcome2", "/fb-tarot", "/fb-tarot/chat", "/privacy", "/terms/", "/refund"])
      expect(localeServesPath("fr-FR", p), p).toBe(true);
  });
  it("French never serves other funnels or the V2 app", () => {
    for (const p of ["/fb-palm", "/fb-palm/chat", "/fb2", "/gdn/chat", "/fb-read", "/login", "/reading", "/", "/chat"])
      expect(localeServesPath("fr-FR", p), p).toBe(false);
  });
  it("Italian serves /fb (2026-12-21), /fb-tarot and the legal pages, nothing else", () => {
    for (const p of ["/fb", "/fb/chat", "/fb/welcome1", "/fb/welcome2", "/fb/success", "/fb-tarot/chat", "/privacy", "/terms", "/refund"])
      expect(localeServesPath("it-IT", p), p).toBe(true);
    for (const p of ["/fb-palm", "/fb2", "/gdn/chat", "/fb-read", "/login", "/reading", "/", "/chat"])
      expect(localeServesPath("it-IT", p), p).toBe(false);
  });
  it("English serves everything", () => {
    expect(localeServesPath("en", "/fb-palm")).toBe(true);
  });
});

// The base PR adds the backend-offer coverage MECHANISM; each language PR adds the
// serves.backendOffers entry + translations together. So in the base, the mechanism is
// present but DORMANT — no non-English locale serves the Twin Flame pages yet.
describe("localeServesPath — backend offers (Twin Flame)", () => {
  const TF = ["/tarot/twin-flame", "/tarot/twin-flame/preview-page", "/tarot/twin-flame/preview-chat", "/tarot/twin-flame/welcome1", "/tarot/twin-flame/welcome2", "/tarot/twin-flame/success"];
  it("English serves the whole Twin Flame funnel (unchanged)", () => {
    for (const p of TF) expect(localeServesPath("en", p), p).toBe(true);
  });
  // A locale serves the Twin Flame funnel iff it has opted in via serves.backendOffers.
  // Derived from config so the test stays correct as each language PR opts its own locale
  // in (base: neither; French PR: fr-FR; Spanish PR: es-US) without needing an edit here.
  it("a non-English locale serves Twin Flame iff its serves.backendOffers lists it", () => {
    for (const loc of ["fr-FR", "es-US"] as const) {
      const opted = (localeDef(loc).serves?.backendOffers ?? []).includes("/tarot/twin-flame");
      for (const p of TF) expect(localeServesPath(loc, p), `${loc} ${p} (opted=${opted})`).toBe(opted);
    }
  });
});

describe("localeCoversPage (tarot: per-hook)", () => {
  const translate = (loc: "fr-FR" | "es-US") => {
    registerData(loc, "tarot.headlines", { "cards-meant-alone": "…" });
    registerData(loc, "tarot.decks", { "return-mhf": { reads: { "cards-meant-alone": { a: ["…"] } } } });
  };
  for (const loc of ["fr-FR", "es-US"] as const) {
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

// Lewis 2026-12-16: ~20 French tarot landers are translated, only this one is launched.
describe("localeCoversPage (French tarot: the alone lander only)", () => {
  it("opens cards-meant-alone, and keeps every other translated lander English", () => {
    const hooks = ["cards-meant-alone", "cards-come-back"];
    registerData("fr-FR", "tarot.headlines", Object.fromEntries(hooks.map((h) => [h, "…"])));
    registerData("fr-FR", "tarot.decks", { "return-mhf": { reads: Object.fromEntries(hooks.map((h) => [h, { a: ["…"] }])) } });
    for (const p of ["/fb-tarot", "/fb-tarot/b", "/fb-tarot/c", "/fb-tarot/chat"]) {
      expect(localeCoversPage("fr-FR", p, "?hook=cards-meant-alone&deck=return-mhf"), p).toBe(true);
      expect(localeCoversPage("fr-FR", p, "?hook=cards-come-back&deck=return-mhf"), p).toBe(false);
    }
    for (const p of ["/fb-tarot/checkout", "/fb-tarot/welcome1", "/fb-tarot/welcome2", "/fb-tarot/success"])
      expect(localeCoversPage("fr-FR", p, "?session_id=cs_1"), p).toBe(true);
  });
});
