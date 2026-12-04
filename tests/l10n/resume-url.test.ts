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
