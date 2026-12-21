// The /fb chat-flow A/B now runs on FRENCH too, but through its OWN server-side
// experiment (the client just stops short-circuiting fr-FR on /fb). Scope is /fb
// ONLY: a French visitor on the home funnel still sits out. Every OTHER locale,
// and the English path, are unchanged. (Joel, 2026-12-02: put flow B on France at
// 20/80; keep it off everything else.)
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fetchAssignedFbChatFlow, fetchAssignedHomeChatFlow } from "./fbChatFlow";
import { __setLocaleForTests } from "./locale";

describe("fb chat-flow assignment", () => {
  beforeEach(() => {
    (globalThis as { window?: unknown }).window = { location: { search: "" } };
  });
  afterEach(() => {
    __setLocaleForTests(null);
    vi.restoreAllMocks();
    delete (globalThis as { window?: unknown }).window;
  });

  it("asks the server for a FRENCH /fb visitor (its own experiment)", async () => {
    __setLocaleForTests("fr-FR");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue({ ok: true, json: async () => ({ flow: "b" }) } as unknown as Response);
    expect(await fetchAssignedFbChatFlow()).toBe("b");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("keeps a French HOME visitor OUT (scope is /fb only) — no call", async () => {
    __setLocaleForTests("fr-FR");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    expect(await fetchAssignedHomeChatFlow()).toBe("a");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("Mexican Spanish asks the server on /fb (its own test) but never on the home funnel", async () => {
    __setLocaleForTests("es-US");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue({ ok: true, json: async () => ({ flow: "b" }) } as unknown as Response);
    expect(await fetchAssignedFbChatFlow()).toBe("b");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0][0]).toBe("/api/fb/chat-flow");
    expect(await fetchAssignedHomeChatFlow()).toBe("a");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("Italian asks the server on /fb (English key, concluded ⇒ chat B) but never on the home funnel", async () => {
    __setLocaleForTests("it-IT");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue({ ok: true, json: async () => ({ flow: "b" }) } as unknown as Response);
    expect(await fetchAssignedFbChatFlow()).toBe("b");
    expect((await fetchAssignedFbChatFlowAndOpener()).flow).toBe("b");
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fetchSpy.mock.calls[0][0]).toBe("/api/fb/chat-flow");
    expect(await fetchAssignedHomeChatFlow()).toBe("a");
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("asks the server for an English visitor (unchanged)", async () => {
    __setLocaleForTests("en");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue({ ok: true, json: async () => ({ flow: "b" }) } as unknown as Response);
    expect(await fetchAssignedFbChatFlow()).toBe("b");
    expect(await fetchAssignedHomeChatFlow()).toBe("b");
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});

// /fb chat OPENER test (v1_fb_opener_2026): the same call answers the opener.
import { fetchAssignedFbChatFlowAndOpener } from "./fbChatFlow";

describe("fb chat opener assignment", () => {
  beforeEach(() => {
    (globalThis as { window?: unknown }).window = { location: { search: "" } };
  });
  afterEach(() => {
    __setLocaleForTests(null);
    vi.restoreAllMocks();
    delete (globalThis as { window?: unknown }).window;
  });
  const serverSays = (body: unknown) =>
    vi.spyOn(globalThis, "fetch").mockResolvedValue({ ok: true, json: async () => body } as unknown as Response);

  it("takes the server's opener for a chat-B visitor", async () => {
    __setLocaleForTests("en");
    serverSays({ flow: "b", opener: "candles" });
    expect(await fetchAssignedFbChatFlowAndOpener()).toEqual({ flow: "b", opener: "candles" });
  });

  it("no opener from the server = today's B", async () => {
    __setLocaleForTests("en");
    serverSays({ flow: "b" });
    expect(await fetchAssignedFbChatFlowAndOpener()).toEqual({ flow: "b" });
  });

  it("a forged opener is dropped, and flow A never carries one", async () => {
    __setLocaleForTests("en");
    serverSays({ flow: "b", opener: "ruby" });
    expect(await fetchAssignedFbChatFlowAndOpener()).toEqual({ flow: "b" });
    vi.restoreAllMocks();
    serverSays({ flow: "a", opener: "name" });
    expect(await fetchAssignedFbChatFlowAndOpener()).toEqual({ flow: "a" });
  });

  it("a failed call answers flow A with no opener", async () => {
    __setLocaleForTests("en");
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("down"));
    expect(await fetchAssignedFbChatFlowAndOpener()).toEqual({ flow: "a" });
  });

  it("?opener= previews force flow B + that opener and never call the server", async () => {
    __setLocaleForTests("en");
    (globalThis as { window?: unknown }).window = { location: { search: "?opener=name" } };
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    expect(await fetchAssignedFbChatFlowAndOpener()).toEqual({ flow: "b", opener: "name" });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("?chatflow=b alone still previews today's B with no opener", async () => {
    __setLocaleForTests("en");
    (globalThis as { window?: unknown }).window = { location: { search: "?chatflow=b" } };
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    expect(await fetchAssignedFbChatFlowAndOpener()).toEqual({ flow: "b" });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
