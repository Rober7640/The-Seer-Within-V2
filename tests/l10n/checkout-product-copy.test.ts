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

// Mexican Spanish (Lewis 2026-12-03): Spanish name via the same catalog, AND the line
// under it in Spanish (es-US only; French keeps its English line, Mike's call).
describe("Mexican Spanish checkout copy", () => {
  it("Spanish returns the clean Spanish name, no tag", () => {
    expect(customerProductName("Energy Clearing Ritual", "Energy Clearing Ritual - FB - ES", "es-US")).toBe(
      "Ritual de limpieza energética",
    );
    expect(customerProductName("Protection Ritual + Volcanic Stone", "x - FB - ES", "es-US")).toBe(
      "Ritual de protección + piedra volcánica",
    );
    expect(customerProductName("Manifestation Bracelet", "x - FB - ES", "es-US")).toBe("Pulsera de manifestación");
  });
  it("Spanish line under the name, her name kept", () => {
    expect(customerLineDescription("Personalized reading for María", "es-US")).toBe("Lectura personalizada para María");
    expect(customerLineDescription("Personalized reading for you", "es-US")).toBe("Lectura personalizada para ti");
    expect(customerLineDescription("Charged black lava protection talisman", "es-US")).toBe(
      "Talismán de protección de lava negra, cargado de energía",
    );
    expect(customerLineDescription("Eight-stone manifestation bracelet attuned to your energy", "es-US")).toBe(
      "Pulsera de manifestación de ocho piedras, sintonizada con tu energía",
    );
  });
  it("English and French lines are byte-identical", () => {
    for (const t of ["Personalized reading for Mary", "Charged black lava protection talisman"]) {
      expect(customerLineDescription(t, "en")).toBe(t);
      expect(customerLineDescription(t, "fr-FR")).toBe(t);
    }
  });
});

// Italian (2026-12-17, local): the line under the name in Italian too, like Spanish.
describe("Italian checkout copy", () => {
  it("Italian returns the clean Italian name, no tag", () => {
    expect(customerProductName("Energy Clearing Ritual", "Energy Clearing Ritual - TAROT - IT", "it-IT")).not.toMatch(/ - IT|Energy/);
  });
  it("Italian line under the name, her name kept", () => {
    expect(customerLineDescription("Personalized reading for Giulia", "it-IT")).toBe("Lettura personalizzata per Giulia");
    expect(customerLineDescription("Personalized reading for you", "it-IT")).toBe("Lettura personalizzata per te");
    expect(customerLineDescription("Charged black lava protection talisman", "it-IT")).toMatch(/^Talismano/);
    expect(customerLineDescription("Eight-stone manifestation bracelet attuned to your energy", "it-IT")).toMatch(/^Bracciale/);
  });
  it("an unknown line stays as it is", () => {
    expect(customerLineDescription("Something else", "it-IT")).toBe("Something else");
  });
});

// German (2026-12-22, local): the line under the name in German.
describe("German checkout copy", () => {
  it("German line under the name, her name kept", () => {
    expect(customerLineDescription("Personalized reading for Sabine", "de-DE")).toBe("Persönliche Deutung für Sabine");
    expect(customerLineDescription("Personalized reading for you", "de-DE")).toBe("Persönliche Deutung für dich");
    expect(customerLineDescription("Charged black lava protection talisman", "de-DE")).toMatch(/^Energetisch/);
    expect(customerLineDescription("Eight-stone manifestation bracelet attuned to your energy", "de-DE")).toMatch(/^Manifestationsarmband/);
  });
  it("an unknown line stays as it is", () => {
    expect(customerLineDescription("Something else", "de-DE")).toBe("Something else");
  });
});
