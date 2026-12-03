// What the CUSTOMER reads on the Stripe hosted checkout page and their receipt/invoice: the
// product name and the line description. English is byte-identical to today; a non-English
// order shows localized copy. The internal funnel+language tag (" - FB - FR") is NOT here — it
// stays on payment_intent_data.description (the dashboard column), so the team's Stripe
// payments list is unchanged whatever language the buyer saw.
import { DEFAULT_LOCALE, type LocaleCode } from "@shared/locales";
import { checkoutLineDescription } from "@shared/retargetCheckout";
import { tl } from "./locale";

type CheckoutSrc = Parameters<typeof checkoutLineDescription>[1];

/**
 * The product NAME the customer sees. English → the funnel-tagged name already built
 * (e.g. "Energy Clearing Ritual - FB"), byte-identical. Non-English → the clean localized name
 * from the catalog (e.g. "Nettoyage énergétique"), with no tag.
 */
export function customerProductName(baseEnglish: string, englishTaggedName: string, locale: LocaleCode): string {
  return locale === DEFAULT_LOCALE ? englishTaggedName : tl(locale, baseEnglish);
}

/**
 * The line description under the price ("Personalized reading for Mike"). English uses the shared
 * retarget-aware builder, unchanged. French is inline — these few fixed strings are not in the
 * generated catalog, and keeping them here survives a funnel-localize re-run.
 */
export function customerLineDescription(firstName: unknown, src: CheckoutSrc | null, locale: LocaleCode): string {
  if (locale === "fr-FR") {
    const hasName = typeof firstName === "string" && firstName.trim() !== "";
    return src === "retarget" && !hasName ? "Étude personnalisée pour vous" : `Étude personnalisée pour ${firstName}`;
  }
  return checkoutLineDescription(firstName, src);
}
