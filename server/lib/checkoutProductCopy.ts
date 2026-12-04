// The product NAME the customer reads on the Stripe hosted checkout page. English is byte-
// identical to today; a non-English order shows the clean localized name. The internal
// funnel+language tag (" - FB - FR") is NOT here — it stays on payment_intent_data.description
// (the dashboard column), so the team's Stripe payments list is unchanged whatever language the
// buyer saw. (The line description stays English and receipts are off account-wide, so name is
// the only customer-facing surface we localize here.)
import { DEFAULT_LOCALE, type LocaleCode } from "@shared/locales";
import { tl } from "./locale";

/**
 * The product NAME the customer sees. English → the funnel-tagged name already built
 * (e.g. "Energy Clearing Ritual - FB"), byte-identical. Non-English → the clean localized name
 * from the catalog (e.g. "Nettoyage énergétique"), with no tag.
 */
export function customerProductName(baseEnglish: string, englishTaggedName: string, locale: LocaleCode): string {
  return locale === DEFAULT_LOCALE ? englishTaggedName : tl(locale, baseEnglish);
}

/**
 * The line under the product name on the hosted checkout page. French keeps its
 * English line (Mike's call, above), so on Production (English + French only)
 * this always returns the text unchanged. Spanish's own-language line lives on
 * `development` and is Lewis's to re-add when Spanish ships to Production.
 */
export function customerLineDescription(text: string, _locale: LocaleCode): string {
  return text;
}
