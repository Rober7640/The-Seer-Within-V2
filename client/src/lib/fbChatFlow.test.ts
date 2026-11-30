// French (and any non-English) sits OUT the /fb chat-flow A/B experiment — always
// the traditional flow A, never enrolled or counted — so the test compares
// English/US traffic only and a French buyer always gets fully-translated copy.
// (Team decision, 2026-11-30: translate the winner later; don't run the test on French.)
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fetchAssignedFbChatFlow, fetchAssignedHomeChatFlow } from "./fbChatFlow";
import { __setLocaleForTests } from "./locale";

describe("chat-flow assignment is English-only", () => {
  beforeEach(() => {
    (globalThis as { window?: unknown }).window = { location: { search: "" } };
  });
  afterEach(() => {
    __setLocaleForTests(null);
    vi.restoreAllMocks();
    delete (globalThis as { window?: unknown }).window;
  });

  it("returns 'a' for a French visitor WITHOUT calling the server (not enrolled)", async () => {
    __setLocaleForTests("fr-FR");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    expect(await fetchAssignedFbChatFlow()).toBe("a");
    expect(await fetchAssignedHomeChatFlow()).toBe("a");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("asks the server for an English visitor (experiment runs on English)", async () => {
    __setLocaleForTests("en");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue({ ok: true, json: async () => ({ flow: "b" }) } as unknown as Response);
    expect(await fetchAssignedFbChatFlow()).toBe("b");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
