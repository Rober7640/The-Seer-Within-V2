// The Apple Pay / Google Pay sheet payload for FramePay. Split out of PaiCardForm so
// the currency is unit-testable without the FramePay SDK or a DOM. The currency used
// to be hardcoded 'USD', which showed a dollar amount on the wallet sheet for a French
// (EUR) buyer even though the charge itself is in euros.

/** What Apple Pay / Google Pay show on their pay sheet. */
export const WALLET_LABEL = 'The Seer Within'

/**
 * The FramePay `transactionData` for the wallet sheet. `currency` is the order's
 * charge currency (pass `purchaseCurrency()`): 'EUR' for France, 'USD' otherwise.
 * `amountCents` is converted to major units for the sheet.
 */
export function walletTransactionData(
  amountCents: number,
  currency: string,
): { currency: string; amount: number; label: string } {
  return { currency, amount: amountCents / 100, label: WALLET_LABEL }
}
