// The recovery-email resume link must carry the lead's language, or a French/Spanish lead
// who opens it in a fresh session resumes in English (losing metadata.locale → English PDF
// + English paid list). English must stay byte-identical (no lang param).
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { buildResumeUrl } from "../../server/routes";

const PREV = process.env.BASE_URL;
beforeAll(() => { process.env.BASE_URL = "https://www.theseerwithin.com"; });
afterAll(() => { process.env.BASE_URL = PREV; });

describe("buildResumeUrl carries the lead's language", () => {
  it("English is byte-identical — no lang param", () => {
    expect(buildResumeUrl("v1-fb", "abc123", "en")).toBe(
      "https://www.theseerwithin.com/fb/chat?resume=abc123&src=recovery",
    );
  });

  it("French adds lang=fr (resume stays first)", () => {
    const url = buildResumeUrl("v1-fb", "abc123", "fr-FR");
    expect(url).toContain("lang=fr");
    expect(url).toBe("https://www.theseerwithin.com/fb/chat?resume=abc123&lang=fr&src=recovery");
  });

  it("Spanish adds lang=es", () => {
    expect(buildResumeUrl("v1-fb", "abc123", "es-US")).toContain("lang=es");
  });
});

describe("a translated /fb-tarot resume link carries its lander", () => {
  const alone = { hook: "cards-meant-alone", deck: "return-mhf" };
  it("Spanish tarot adds hook + deck after lang (else coverage falls back to DEFAULT_HOOK → English)", () => {
    expect(buildResumeUrl("v1-tarot", "abc123", "es-US", alone)).toBe(
      "https://www.theseerwithin.com/fb-tarot/chat?resume=abc123&lang=es&hook=cards-meant-alone&deck=return-mhf&src=recovery",
    );
  });
  it("French tarot adds hook + deck", () => {
    expect(buildResumeUrl("v1-tarot", "abc123", "fr-FR", alone)).toContain("&lang=fr&hook=cards-meant-alone&deck=return-mhf&");
  });
  it("English tarot is byte-identical — no hook even when known", () => {
    expect(buildResumeUrl("v1-tarot", "abc123", "en", alone)).toBe(
      "https://www.theseerwithin.com/fb-tarot/chat?resume=abc123&src=recovery",
    );
  });
  it("non-tarot funnels never get a hook", () => {
    expect(buildResumeUrl("v1-fb", "abc123", "es-US", alone)).toBe(
      "https://www.theseerwithin.com/fb/chat?resume=abc123&lang=es&src=recovery",
    );
  });
  it("hook is URL-encoded; no hook → no param", () => {
    expect(buildResumeUrl("v1-tarot", "abc123", "es-US", { hook: "a&b" })).toContain("&hook=a%26b&src=recovery");
    expect(buildResumeUrl("v1-tarot", "abc123", "es-US", {})).toBe(
      "https://www.theseerwithin.com/fb-tarot/chat?resume=abc123&lang=es&src=recovery",
    );
  });
});
