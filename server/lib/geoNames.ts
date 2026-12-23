// Place names for "From {location}, I can feel your energy…", in the visitor's language.
// ip-api.com answers in English unless asked: a German visitor read "Hanover, Germany".
// English and Spanish keep the exact request they have always made.
import { localeDef, type LocaleCode } from "@shared/locales";

/** Languages ip-api.com can answer in, of the ones we use here. It has no Italian. */
const IP_API_LANG: Partial<Record<LocaleCode, string>> = { "de-DE": "de", "fr-FR": "fr" };
/** No Italian from ip-api.com: the city stays as sent, the country name comes from Intl. */
const COUNTRY_FROM_INTL: readonly LocaleCode[] = ["it-IT"];

export function geoLookupUrl(ip: string, locale: LocaleCode): string {
  const base = `http://ip-api.com/json/${ip}?fields=city,country`;
  if (COUNTRY_FROM_INTL.includes(locale)) return `${base},countryCode`;
  const lang = IP_API_LANG[locale];
  return lang ? `${base}&lang=${lang}` : base;
}

export function geoCountryName(
  data: { country?: string; countryCode?: string },
  locale: LocaleCode,
): string | null {
  if (COUNTRY_FROM_INTL.includes(locale) && data.countryCode) {
    try {
      const name = new Intl.DisplayNames([localeDef(locale).market.intl], { type: "region" }).of(data.countryCode);
      if (name && name !== data.countryCode) return name;
    } catch { /* unknown code: keep the English name */ }
  }
  return data.country || null;
}
