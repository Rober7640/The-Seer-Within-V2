// The customer-facing Stripe product NAME. English MUST be byte-identical; French shows the
// clean localized name (no internal funnel/language tag — that stays on the dashboard-only
// payment_intent_data.description).
import { describe, it, expect } from "vitest";
import { customerProductName, customerLineDescription } from "../../server/lib/checkoutProductCopy";

describe("customerProductName", () => {
  it("English returns the funnel-tagged name unchanged", () => {
    expect(customerProductName("Energy Clearing Ritual", "Energy Clearing Ritual - FB", "en")).toBe(
      "Energy Clearing Ritual - FB",
    );
  });
  it("French returns the clean localized name, no tag", () => {
    expect(customerProductName("Energy Clearing Ritual", "Energy Clearing Ritual - FB - FR", "fr-FR")).toBe(
      "Rituel de nettoyage énergétique",
    );
    expect(customerProductName("Protection Ritual + Volcanic Stone", "x - FB - FR", "fr-FR")).toBe(
      "Rituel de protection + pierre volcanique",
    );
    expect(customerProductName("Manifestation Bracelet", "x - FB - FR", "fr-FR")).toBe("Bracelet de manifestation");
  });
});

describe("customerLineDescription", () => {
  it("English and French lines are byte-identical (Production is English + French only)", () => {
    for (const t of ["Personalized reading for Mary", "Charged black lava protection talisman"]) {
      expect(customerLineDescription(t, "en")).toBe(t);
      expect(customerLineDescription(t, "fr-FR")).toBe(t);
    }
  });
});
