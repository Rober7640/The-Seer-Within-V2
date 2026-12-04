// /fb chat static copy (client/src/hooks/useConversation.ts) + the client-side
// flow-B enrolment gate (client/src/lib/fbChatFlow.ts) — Task 5.
//
// Proves: (1) static chat placeholders resolve to French for a fr-FR session via
// t(), with no fallback to English; (2) English resolves byte-identical regardless
// of any registered French catalog; (3) a non-enrolled locale never calls the
// flow-B experiment endpoint and always resolves 'a'.
import { afterEach, describe, expect, it, vi } from "vitest";
import { registerCatalog } from "@shared/i18n";
import { __setLocaleForTests } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { CATALOG as FR_CATALOG } from "@shared/l10n/fr-FR/catalog";

afterEach(() => {
  __setLocaleForTests(null);
  vi.unstubAllGlobals();
});

describe("fb chat static copy — French resolution", () => {
  it("resolves chat placeholders to French for a fr-FR session", () => {
    registerCatalog("fr-FR", FR_CATALOG);
    __setLocaleForTests("fr-FR");
    expect(t("Your name...")).toBe("Votre prénom…");
    expect(t("Waiting for Evelyn...")).toBe("Evelyn arrive…");
    expect(t("Your email...")).toBe("Votre adresse e-mail…");
    expect(t("Energy Clearing Ritual")).toBe("Rituel de nettoyage énergétique");
  });

  it("English placeholders are byte-identical even with a French catalog registered", () => {
    registerCatalog("fr-FR", FR_CATALOG);
    __setLocaleForTests("en");
    expect(t("Your name...")).toBe("Your name...");
    expect(t("Waiting for Evelyn...")).toBe("Waiting for Evelyn...");
    expect(t("Your email...")).toBe("Your email...");
    expect(t("Energy Clearing Ritual")).toBe("Energy Clearing Ritual");
  });

  it("interpolates a named placeholder the same way for both locales' source text", () => {
    registerCatalog("fr-FR", { "{firstName} has returned": "{firstName} est de retour" });
    __setLocaleForTests("fr-FR");
    expect(t("{firstName} has returned", { firstName: "Marie" })).toBe("Marie est de retour");
    __setLocaleForTests("en");
    expect(t("{firstName} has returned", { firstName: "Marie" })).toBe("Marie has returned");
  });
});

describe("fbChatFlow client enrol gate", () => {
  it("a non-enrolled locale resolves 'a' without calling the server", async () => {
    const { fetchAssignedFbChatFlow } = await import("@/lib/fbChatFlow");
    const fetchSpy = vi.fn();
    vi.stubGlobal("window", { location: { search: "" } });
    vi.stubGlobal("fetch", fetchSpy);
    __setLocaleForTests("de" as any); // not in ['en', 'fr-FR']
    await expect(fetchAssignedFbChatFlow()).resolves.toBe("a");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("English still enrols (calls the server) — unchanged from today", async () => {
    const { fetchAssignedFbChatFlow } = await import("@/lib/fbChatFlow");
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ flow: "a" }) });
    vi.stubGlobal("window", { location: { search: "" } });
    vi.stubGlobal("fetch", fetchSpy);
    __setLocaleForTests("en");
    await expect(fetchAssignedFbChatFlow()).resolves.toBe("a");
    expect(fetchSpy).toHaveBeenCalled();
  });

  it("fr-FR enrols on /fb (calls the server) once wired", async () => {
    const { fetchAssignedFbChatFlow } = await import("@/lib/fbChatFlow");
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ flow: "b" }) });
    vi.stubGlobal("window", { location: { search: "" } });
    vi.stubGlobal("fetch", fetchSpy);
    __setLocaleForTests("fr-FR");
    await expect(fetchAssignedFbChatFlow()).resolves.toBe("b");
    expect(fetchSpy).toHaveBeenCalled();
  });
});
