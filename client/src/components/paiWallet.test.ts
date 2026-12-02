// The Apple/Google Pay sheet amount for a Payments.AI order must match the real
// charge currency: EUR for France (was hardcoded USD), USD for everyone else.
import { describe, it, expect, afterEach } from "vitest";
import { __setLocaleForTests, purchaseCurrency } from "@/lib/locale";
import { walletTransactionData } from "./paiWallet";

afterEach(() => __setLocaleForTests(null));

describe("walletTransactionData", () => {
  it("is EUR for a French order (not the old hardcoded USD)", () => {
    __setLocaleForTests("fr-FR");
    expect(walletTransactionData(3500, purchaseCurrency()).currency).toBe("EUR");
  });

  it("is USD for an English order (unchanged)", () => {
    __setLocaleForTests("en");
    const td = walletTransactionData(3500, purchaseCurrency());
    expect(td.currency).toBe("USD");
    expect(td.amount).toBe(35);
  });

  it("passes the amount through in major units", () => {
    expect(walletTransactionData(4700, "USD").amount).toBe(47);
  });
});
