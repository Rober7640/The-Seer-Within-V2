// A localized Twin Flame buyer lands on her language's AWeber lists; English and every
// other backend offer stay on the English lists (byte-identical). Guards the 8 list ids
// Pauline created (2026-12-18) and the English fallback.
import { describe, it, expect } from "vitest";
import { localizedBackendListId, localizedUpsellRole } from "../../server/lib/backendCustomerList";

const ROLES = ["customer", "bump", "upsell1", "upsell2"] as const;
const EN = { customer: "6972552", bump: "6972554", upsell1: "6972555", upsell2: "6972556" };
const FR = { customer: "6991240", bump: "6991242", upsell1: "6991243", upsell2: "6991244" };
const ES = { customer: "6991245", bump: "6991246", upsell1: "6991248", upsell2: "6991249" };

describe("localizedBackendListId — Twin Flame per-locale AWeber lists", () => {
  it("English (en / absent locale) returns today's English lists, byte-identical", () => {
    for (const r of ROLES) {
      expect(localizedBackendListId("twin-flame", r, "en")).toBe(EN[r]);
      expect(localizedBackendListId("twin-flame", r, undefined)).toBe(EN[r]);
    }
  });
  it("French routes to the French lists", () => {
    for (const r of ROLES) expect(localizedBackendListId("twin-flame", r, "fr-FR")).toBe(FR[r]);
  });
  it("Spanish routes to the Spanish lists", () => {
    for (const r of ROLES) expect(localizedBackendListId("twin-flame", r, "es-US")).toBe(ES[r]);
  });
  it("a non-Twin-Flame offer keeps its own English list, even in a localized locale", () => {
    // Judgement Day has no localized lists — the caller's English id is returned unchanged.
    expect(localizedBackendListId("judgement-day", "customer", "fr-FR", "6972552")).toBe("6972552");
    expect(localizedBackendListId("judgement-day", "bump", "es-US", "6972554")).toBe("6972554");
  });
  it("maps the upsell products to their roles (null for non-localized upsells)", () => {
    expect(localizedUpsellRole("be_protection_ritual")).toBe("upsell1");
    expect(localizedUpsellRole("be_bracelet")).toBe("upsell2");
    expect(localizedUpsellRole("be_08_marcus_audio")).toBeNull();
  });
});
