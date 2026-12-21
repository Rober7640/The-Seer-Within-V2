// The Mexican-Spanish Twin Flame copy landed in the shipped bundle and reads Spanish,
// not English — proof the extract→translate→review→assemble pipeline produced the 02
// offer for es-US. (Coverage/serving is in coverage.test.ts; this is the content.)
import { describe, it, expect } from "vitest";
import { CATALOG } from "@shared/l10n/es-US/catalog";
import { DATA } from "@shared/l10n/es-US/data";

describe("Spanish Twin Flame bundle", () => {
  it("the page t() strings are translated in the catalog", () => {
    expect(CATALOG["🔒 Secure checkout"]).toBe("🔒 Pago seguro");
    expect(CATALOG["Online Now"]).toBe("En línea ahora");
    expect(CATALOG["Agree to all six above to continue"]).toBe(
      "Acepta los seis de arriba para continuar",
    );
  });
  it("the booking twin carries the Spanish CTA and no English leaked", () => {
    const b = DATA["twinflame.booking"] as any;
    expect(b?.CHECKOUT?.button).toBe("Tira mis doce cartas");
    expect(JSON.stringify(b)).not.toMatch(/LAY MY TWELVE|Secure checkout|Online Now/);
  });
  it("both upsell twins are present", () => {
    expect(DATA["twinflame.upsell1"]).toBeTruthy();
    expect(DATA["twinflame.upsell2"]).toBeTruthy();
  });
});
