// The V2 chat invite (and the 7 emails that follow it) is English only, so a Spanish or
// French lead must not be migrated or mailed. English must behave exactly as before.
import { describe, it, expect, vi, beforeEach } from "vitest";
const select = vi.hoisted(() => vi.fn());
vi.mock("../../server/lib/db", () => ({ db: { select, insert: vi.fn(), update: vi.fn() } }));
import { migrateAndEmailFunnelUser } from "../../server/lib/funnelMigrationEmail";

// An existing account: the English path stops right after its first lookup.
const found = { from: () => ({ where: () => ({ limit: async () => [{ id: "u1" }] }) }) };
beforeEach(() => { select.mockReset(); select.mockReturnValue(found); });
const lead = { email: "a@example.com", firstName: "Ana" };

describe("migrateAndEmailFunnelUser", () => {
  it.each(["es-US", "fr-FR"] as const)("%s: touches nothing", async (locale) => {
    await migrateAndEmailFunnelUser({ ...lead, locale });
    expect(select).not.toHaveBeenCalled();
  });
  it("English: runs as before", async () => {
    await migrateAndEmailFunnelUser({ ...lead, locale: "en" });
    expect(select).toHaveBeenCalledTimes(1);
  });
});
