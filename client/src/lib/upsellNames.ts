import { currentLocale } from "./locale";

const THAT_PERSON: Record<string, string> = { "fr-FR": "cette personne", "es-US": "esa persona", "it-IT": "questa persona", "de-DE": "diese Person" };

/**
 * Fill {firstName} / {personName} in an upsell line. With no name, English says
 * "dear" / "them"; a translated page must not, so the name is dropped from the
 * sentence instead ("C'est fait, {firstName}." -> "C'est fait.").
 */
export function fillNames(message: string, firstName: string, personName?: string): string {
  const locale = currentLocale();
  let out = message;
  // "Friend" is what the server sends when the order carried no name.
  const noName = !firstName || firstName === "Friend";
  if (noName && locale !== "en") {
    out = out
      .replace(/,\s*\{firstName\}/g, "")
      .replace(
        /(^|[.!?]\s+)\{firstName\}(?:…|\.\.\.)\s*([¿¡]?)(.)/g,
        (_m, before: string, mark: string, letter: string) => before + mark + letter.toUpperCase(),
      )
      .replace(/\s*\{firstName\}/g, "");
  }
  return out
    .replace(/{firstName}/g, firstName || "dear")
    .replace(/{personName}/g, personName || THAT_PERSON[locale] || "them");
}
