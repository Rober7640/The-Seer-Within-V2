// The Facebook app on iPhone can lose the language cookie mid-chat. A translated page must
// keep its language anyway; an English page must behave exactly as before.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { localeFromRequest } from "../../server/lib/locale";
import { captureLocale, sendLocaleWithApiCalls, settleLocale, __setLocaleForTests } from "@/lib/locale";

const req = (headers: Record<string, string>) => ({ headers }) as any;

describe("server: which language is this request?", () => {
  it("the header works with no cookie", () => {
    expect(localeFromRequest(req({ "x-seer-locale": "es-US" }))).toBe("es-US");
    expect(localeFromRequest(req({ "x-seer-locale": "fr-FR" }))).toBe("fr-FR");
  });
  it("no header: the cookie, else English, as before", () => {
    expect(localeFromRequest(req({ cookie: "a=1; seer_locale=es-US" }))).toBe("es-US");
    expect(localeFromRequest(req({ cookie: "a=1" }))).toBe("en");
    expect(localeFromRequest(req({}))).toBe("en");
  });
  it("a junk header is ignored", () => {
    expect(localeFromRequest(req({ "x-seer-locale": "xx", cookie: "seer_locale=es-US" }))).toBe("es-US");
    expect(localeFromRequest(req({ "x-seer-locale": "xx" }))).toBe("en");
  });
});

describe("page", () => {
  const tab = new Map<string, string>();
  const net = vi.fn(async (..._a: any[]) => new Response("{}"));
  let win: any;
  beforeEach(() => {
    tab.clear(); net.mockClear();
    win = { fetch: net, location: { origin: "https://x.test", search: "" },
      sessionStorage: { getItem: (k: string) => tab.get(k) ?? null, setItem: (k: string, v: string) => void tab.set(k, v), removeItem: (k: string) => void tab.delete(k) } };
    vi.stubGlobal("window", win);
    vi.stubGlobal("document", { cookie: "" });
  });
  afterEach(() => { vi.unstubAllGlobals(); __setLocaleForTests(null); });

  it("Spanish: adds the header to our API and keeps the caller's own headers", async () => {
    sendLocaleWithApiCalls("es-US");
    await win.fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const init = net.mock.calls[0][1];
    expect(init.headers.get("x-seer-locale")).toBe("es-US");
    expect(init.headers.get("content-type")).toBe("application/json");
    expect(init.method).toBe("POST"); expect(init.body).toBe("{}");
  });
  it("Spanish: never touches another site's calls", async () => {
    sendLocaleWithApiCalls("es-US");
    await win.fetch("https://other.test/api/x", { method: "POST" });
    expect(net.mock.calls[0][1]).toEqual({ method: "POST" });
  });
  it("English: the browser's fetch is not replaced", () => {
    sendLocaleWithApiCalls("en");
    expect(win.fetch).toBe(net);
  });
  it("cookie lost: the next page in the tab is still Spanish", () => {
    expect(captureLocale("?lang=es")).toBe("es-US");
    (document as any).cookie = "";
    expect(captureLocale("?session_id=cs_1")).toBe("es-US");
  });
  it("a page settled on English forgets Spanish everywhere", () => {
    captureLocale("?lang=es"); settleLocale("en"); (document as any).cookie = "";
    expect(captureLocale("")).toBe("en");
    expect(tab.size).toBe(0);
  });
  it("an English visitor stores nothing", () => {
    expect(captureLocale("?hook=cards-return")).toBe("en");
    expect(tab.size).toBe(0);
  });
});
