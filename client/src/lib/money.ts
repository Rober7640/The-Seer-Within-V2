// A cents amount as a page prints it, in the visitor's market currency.
//
// The backend-offer pages show a DYNAMIC total (reading + optional bump), so unlike
// V1 — which bakes every price into translatable copy — they need a runtime formatter.
// English is byte-identical to the pages' old hardcoded `$${(cents/100).toFixed(2)}`
// ("$35.00", "$47.77"), so an English order is unchanged. A non-English order formats
// via Intl in its own market currency: "35,00 €" for France, "$35.00" for the US
// Spanish market (es-US charges USD — Mexicans living in the US). Display only — never
// parsed back; the server always charges the catalog's cents.
import { localeDef, type LocaleCode } from "@shared/locales";
import { currentLocale } from "./locale";

export function formatMoney(cents: number, locale: LocaleCode = currentLocale()): string {
  if (locale === "en") return `$${(cents / 100).toFixed(2)}`;
  const { intl, currency } = localeDef(locale).market;
  return new Intl.NumberFormat(intl, {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}
