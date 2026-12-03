// The customer-facing Stripe product name + line description. English MUST be byte-identical;
// French shows clean localized copy (no internal funnel/language tag — that stays on the
// dashboard-only payment_intent_data.description).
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
  it("English is unchanged (incl. the retarget no-name variant)", () => {
    expect(customerLineDescription("Mike", null, "en")).toBe("Personalized reading for Mike");
    expect(customerLineDescription(undefined, "retarget", "en")).toBe("Personalized reading for you");
  });
  it("French is localized, with the retarget no-name variant", () => {
    expect(customerLineDescription("Mike", null, "fr-FR")).toBe("Étude personnalisée pour Mike");
    expect(customerLineDescription("", "retarget", "fr-FR")).toBe("Étude personnalisée pour vous");
  });
});
