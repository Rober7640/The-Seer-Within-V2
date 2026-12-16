import { afterEach, describe, expect, it } from "vitest";
import { DATA as fr } from "@shared/l10n/fr-FR/data";
import { DATA as es } from "@shared/l10n/es-US/data";
import { __setLocaleForTests } from "./locale";
import { fillNames } from "./upsellNames";

const lines = (v: unknown): string[] =>
  typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(lines) : [];

afterEach(() => __setLocaleForTests(null));

describe("fillNames", () => {
  it("English is unchanged", () => {
    expect(fillNames("It's done, {firstName}.", "")).toBe("It's done, dear.");
    expect(fillNames("It's done, {firstName}.", "Friend")).toBe("It's done, Friend.");
    expect(fillNames("you and {personName}.", "Ann")).toBe("you and them.");
  });
  it("uses the name when there is one", () => {
    __setLocaleForTests("fr-FR");
    expect(fillNames("C'est fait, {firstName}.", "Marie")).toBe("C'est fait, Marie.");
    expect(fillNames("C'est fait, {firstName}.", "Friend")).toBe("C'est fait.");
  });
  it.each([["fr-FR", fr], ["es-US", es]] as const)("%s: no English and no stray punctuation without names", (code, data) => {
    __setLocaleForTests(code);
    const used = lines(data).filter((l) => /\{(firstName|personName)\}/.test(l));
    expect(used.length).toBeGreaterThan(30);
    for (const l of used) {
      const out = fillNames(l, "");
      if (process.env.SHOW) console.log(out);
      expect(out).not.toMatch(/\bdear\b|\bthem\b|\{(firstName|personName)\}|^[\s,.…]|,\s*[.…?!,]| {2}/);
      expect(out).toMatch(/^[¿¡]?\p{Lu}/u);
    }
  });
});
