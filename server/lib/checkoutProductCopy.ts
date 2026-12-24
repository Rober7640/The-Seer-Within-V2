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

// ── The line UNDER the name, in the buyer's language (Lewis, 2026-12-03 for Spanish) ──────
// Lewis wants the buyer to read everything in her language on the checkout page. Spanish
// (2026-12-03) and Italian (2026-12-17) translate it. French keeps its English line (Mike's
// call, above); English is unchanged.
const LINE_DESCRIPTIONS: Partial<Record<LocaleCode, { lines: Readonly<Record<string, string>>; readingFor: string }>> = {
  "es-US": {
    lines: {
      "Charged black lava protection talisman": "Talismán de protección de lava negra, cargado de energía",
      "Eight-stone manifestation bracelet attuned to your energy":
        "Pulsera de manifestación de ocho piedras, sintonizada con tu energía",
      "Personalized reading for you": "Lectura personalizada para ti",
    },
    readingFor: "Lectura personalizada para ",
  },
  "it-IT": {
    lines: {
      "Charged black lava protection talisman": "Talismano protettivo in pietra lavica nera, carico di energia",
      "Eight-stone manifestation bracelet attuned to your energy":
        "Bracciale per la manifestazione a 8 pietre, armonizzato con la tua energia",
      "Personalized reading for you": "Lettura personalizzata per te",
    },
    readingFor: "Lettura personalizzata per ",
  },
  "de-DE": {
    lines: {
      "Charged black lava protection talisman": "Energetisch aufgeladener Schutztalisman aus schwarzem Lavastein",
      "Eight-stone manifestation bracelet attuned to your energy":
        "Manifestationsarmband mit acht Steinen, auf deine Energie abgestimmt",
      "Personalized reading for you": "Persönliche Deutung für dich",
    },
    readingFor: "Persönliche Deutung für ",
  },
  "cs-CZ": {
    lines: {
      "Charged black lava protection talisman": "Ochranný talisman z černé lávy, nabitý energií",
      "Eight-stone manifestation bracelet attuned to your energy":
        "Manifestační náramek z osmi kamenů, naladěný na tvou energii",
      "Personalized reading for you": "Osobní výklad pro tebe",
    },
    readingFor: "Osobní výklad pro ",
  },
};

/** The line under the product name on the hosted checkout page: translated for es-US, it-IT and de-DE only. */
export function customerLineDescription(text: string, locale: LocaleCode): string {
  const d = LINE_DESCRIPTIONS[locale];
  if (!d) return text;
  if (text in d.lines) return d.lines[text];
  const prefix = "Personalized reading for ";
  if (text.startsWith(prefix)) return `${d.readingFor}${text.slice(prefix.length)}`;
  return text;
}
