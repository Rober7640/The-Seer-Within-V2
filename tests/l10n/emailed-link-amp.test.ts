// AWeber stores the resume link with `&` written as `&amp;`. Copied or plain-text links
// reach us like that, so every reader of the link must see through it.
import { describe, it, expect, beforeEach } from "vitest";
import { registerData, __resetI18nForTests } from "@shared/i18n";
import { localeCoversPage } from "@/l10n/coverage";
import { syncTarotAttribution } from "@/lib/tarotAttribution";

const plain = "?resume=abc&lang=es&hook=cards-meant-alone&deck=return-mhf&src=recovery";
const amp = plain.replace(/&/g, "&amp;");

describe("a Spanish /fb-tarot resume link written with &amp;", () => {
  beforeEach(() => {
    __resetI18nForTests();
    registerData("es-US", "tarot.headlines", { "cards-meant-alone": "…" });
    registerData("es-US", "tarot.decks", { "return-mhf": { reads: { "cards-meant-alone": { a: ["…"] } } } });
  });
  it("stays in Spanish", () => {
    expect(localeCoversPage("es-US", "/fb-tarot/chat", plain)).toBe(true);
    expect(localeCoversPage("es-US", "/fb-tarot/chat", amp)).toBe(true);
  });
  it("still refuses an untranslated lander", () => {
    expect(localeCoversPage("es-US", "/fb-tarot/chat", amp.replace("cards-meant-alone", "cards-return"))).toBe(false);
  });
  it("remembers the same lander either way", () => {
    expect(syncTarotAttribution("/fb-tarot/chat", amp)).toEqual(syncTarotAttribution("/fb-tarot/chat", plain));
    expect(syncTarotAttribution("/fb-tarot/chat", amp).hook).toBe("cards-meant-alone");
  });
});
