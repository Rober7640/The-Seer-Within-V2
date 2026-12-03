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
