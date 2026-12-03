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

// ── Mexican Spanish: the line UNDER the name in Spanish too (Lewis, 2026-12-03) ──────────
// Lewis wants the Spanish buyer to read everything in Spanish on the checkout page. French
// keeps its English line (Mike's call, above), so this is es-US ONLY; every other locale,
// English included, returns the text unchanged.
const ES_LINE_DESCRIPTIONS: Readonly<Record<string, string>> = {
  "Charged black lava protection talisman": "Talismán de protección de lava negra, cargado de energía",
  "Eight-stone manifestation bracelet attuned to your energy":
    "Pulsera de manifestación de ocho piedras, sintonizada con tu energía",
  "Personalized reading for you": "Lectura personalizada para ti",
};

/** The line under the product name on the hosted checkout page: Spanish for es-US only. */
export function customerLineDescription(text: string, locale: LocaleCode): string {
  if (locale !== "es-US") return text;
  if (text in ES_LINE_DESCRIPTIONS) return ES_LINE_DESCRIPTIONS[text];
  const prefix = "Personalized reading for ";
  if (text.startsWith(prefix)) return `Lectura personalizada para ${text.slice(prefix.length)}`;
  return text;
}
