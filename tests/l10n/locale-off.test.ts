import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadLocale } from "../../client/src/lib/i18n";

describe("a locale with no bundle is off", () => {
  it("loadLocale reports whether the French bundle exists", async () => {
    expect(await loadLocale("en")).toBe(true);
    expect(await loadLocale("fr-FR")).toBe(existsSync("client/src/l10n/fr-FR/index.ts"));
  });
  it("a live locale is served on www; the dev server serves every locale", async () => {
    const { localeDef, localeServable } = await import("../../shared/locales");
    expect(localeDef("en").live).toBe(true);
    expect(localeDef("it-IT").live).toBe(true); // Italian went live 2026-12-18 (French 2026-12-07)
    expect(localeServable("it-IT", { dev: false, hostname: "www.theseerwithin.com" })).toBe(true);
    expect(import.meta.env.DEV).toBe(true); // so this suite still loads French
  });
});
