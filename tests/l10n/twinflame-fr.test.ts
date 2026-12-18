// The French Twin Flame copy actually landed in the shipped bundle and reads French,
// not English — proof the extract→translate→review→assemble pipeline produced the 02
// offer for fr-FR. (Coverage/serving is in coverage.test.ts; this is the content.)
import { describe, it, expect } from "vitest";
import { CATALOG } from "@shared/l10n/fr-FR/catalog";
import { DATA } from "@shared/l10n/fr-FR/data";

describe("French Twin Flame bundle", () => {
  it("the page t() strings are translated in the catalog", () => {
    expect(CATALOG["🔒 Secure checkout"]).toBe("🔒 Paiement sécurisé");
    expect(CATALOG["Online Now"]).toBe("En ligne");
    expect(CATALOG["Agree to all six above to continue"]).toBe(
      "Acceptez les six points ci-dessus pour continuer",
    );
  });
  it("the booking twin carries the French CTA and no English leaked", () => {
    const b = DATA["twinflame.booking"] as any;
    expect(b?.CHECKOUT?.button).toBe("Posez mes douze cartes");
    expect(JSON.stringify(b)).not.toMatch(/LAY MY TWELVE|Secure checkout|Online Now/);
  });
  it("both upsell twins are present", () => {
    expect(DATA["twinflame.upsell1"]).toBeTruthy();
    expect(DATA["twinflame.upsell2"]).toBeTruthy();
  });
});
