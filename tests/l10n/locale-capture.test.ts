// Locale capture at the request boundary: the `seer_locale` cookie resolves
// requestLocale() for everything that runs below `localeMiddleware` in
// server/index.ts. No cookie = English — every existing request keeps
// behaving exactly as today. Mirrors the dev `locale.ts` middleware pattern
// used in server/lib/smsConsent.test.ts / paiLive.test.ts.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { localeMiddleware, requestLocale } from "../../server/lib/locale";

const SERVER_INDEX_SRC = readFileSync(new URL("../../server/index.ts", import.meta.url), "utf8");
const MAIN_TSX_SRC = readFileSync(new URL("../../client/src/main.tsx", import.meta.url), "utf8");

const inLocaleRequest = <T,>(cookieHeader: string | undefined, fn: () => T): Promise<T> =>
  new Promise<T>((resolve) =>
    localeMiddleware(
      { headers: cookieHeader ? { cookie: cookieHeader } : {} } as never,
      {} as never,
      () => resolve(fn()),
    ),
  );

describe("localeMiddleware / requestLocale", () => {
  it("a request carrying seer_locale=fr-FR resolves fr-FR for the rest of the request", async () => {
    expect(await inLocaleRequest("seer_locale=fr-FR", () => requestLocale())).toBe("fr-FR");
  });

  it("a request with no seer_locale cookie resolves en (today's behaviour, unchanged)", async () => {
    expect(await inLocaleRequest(undefined, () => requestLocale())).toBe("en");
  });

  it("a request with an unrelated cookie (no seer_locale) still resolves en", async () => {
    expect(await inLocaleRequest("other=1; another=2", () => requestLocale())).toBe("en");
  });

  it("outside any request (no middleware run) requestLocale() is en", () => {
    expect(requestLocale()).toBe("en");
  });
});

describe("server/index.ts mounts localeMiddleware after requestIdMiddleware", () => {
  it("imports localeMiddleware from ./lib/locale", () => {
    expect(SERVER_INDEX_SRC).toMatch(/import\s*\{\s*localeMiddleware\s*\}\s*from\s*["']\.\/lib\/locale["']/);
  });

  it("mounts it with app.use(...), after app.use(requestIdMiddleware)", () => {
    const idIdx = SERVER_INDEX_SRC.indexOf("app.use(requestIdMiddleware)");
    const localeIdx = SERVER_INDEX_SRC.indexOf("app.use(localeMiddleware)");
    expect(idIdx).toBeGreaterThan(-1);
    expect(localeIdx).toBeGreaterThan(idIdx);
  });
});

describe("client boot (main.tsx) captures ?lang / seer_locale before mount", () => {
  it("imports captureLocale and settleLocale from ./lib/locale", () => {
    expect(MAIN_TSX_SRC).toMatch(/captureLocale/);
    expect(MAIN_TSX_SRC).toMatch(/settleLocale/);
  });

  it("captures the locale before the app mounts (createRoot(...).render appears after capture)", () => {
    const captureIdx = MAIN_TSX_SRC.indexOf("captureLocale()");
    const mountIdx = MAIN_TSX_SRC.indexOf("createRoot(");
    expect(captureIdx).toBeGreaterThan(-1);
    expect(mountIdx).toBeGreaterThan(captureIdx);
  });

  it("English path is unchanged: locale === \"en\" mounts directly with no extra async bundle load", () => {
    expect(MAIN_TSX_SRC).toMatch(/if\s*\(\s*locale\s*===\s*["']en["']\s*\)\s*\{\s*\n?\s*mount\(\)/);
  });
});
