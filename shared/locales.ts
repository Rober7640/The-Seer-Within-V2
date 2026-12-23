// The languages + markets a V1 funnel can be served in.
//
// A LOCALE IS A LANGUAGE *AND* A MARKET. They are separate on purpose: es-US is
// Spanish copy sold into the US market (USD, US shipping, US consumer law, 988),
// while fr-FR is French copy sold into France (EUR, EU shipping, French consumer
// law, 3114). Code that needs a market fact (currency, shipping countries,
// hotline) reads it from `market`, never from the language code.
//
// HOW A VISITOR GETS A LOCALE. Like `?noemail` (client/src/lib/funnel.ts), the
// locale is ORTHOGONAL to the funnel: an ad link adds `?lang=fr` to any existing
// funnel URL (/fb, /fb-tarot, ...), so every route, pixel rule and funnel helper
// keeps working unchanged. The client persists it in a session cookie, which also
// tells the server (same-origin fetches carry it), so no request body changes.
// No `?lang` and no cookie = English, byte-identical to today.
//
// To add a language: one entry below + its catalog/data under
// shared/l10n/<code>/ (produced by the funnel-localize skill).

export type LocaleCode = "en" | "fr-FR" | "es-US" | "it-IT" | "de-DE" | "cs-CZ";

/**
 * Euro markets that take the fixed control price (35 € / 25 €, the bump at its default) and
 * sit out every assignment-time price / gate test. Joel 2026-12-11: Italian and German = euros like French.
 */
export const FIXED_EURO_LOCALES: readonly LocaleCode[] = ["fr-FR", "it-IT", "de-DE"];

export const DEFAULT_LOCALE: LocaleCode = "en";

/** The session cookie that carries the locale to the server. */
export const LOCALE_COOKIE = "seer_locale";

/**
 * Sent by a translated page on every /api call. The cookie alone is not enough:
 * the Facebook app on iPhone can lose it mid-chat, and the server then answered
 * a Spanish buyer in English. English pages never send it.
 */
export const LOCALE_HEADER = "x-seer-locale";

export interface LocaleMarket {
  /** ISO 3166-1 alpha-2 country the funnel sells into. */
  country: string;
  /** Other countries this language is sold into, so their buyers can enter an address (German: AT, CH). */
  alsoShipsTo?: readonly string[];
  /**
   * Stripe currency code. "usd"/"eur" run the historical paths; the local-currency
   * markets (Czech, Polish, Nordics) each carry a fixed per-locale price table in
   * shared/localePrices.ts and sit out the US price A/B, exactly as the euro markets do.
   */
  currency: "usd" | "eur" | "czk" | "pln" | "dkk" | "sek" | "nok";
  /** Stripe Checkout `locale`; undefined = leave unset (today's behaviour). "es-419" = Latin American Spanish. */
  stripeLocale?: "fr" | "es" | "es-419" | "en" | "it" | "de" | "cs";
  /** BCP-47 tag for Intl number/date formatting. */
  intl: string;
  /** Country code used to look up the crisis line in server/lib/crisisHotlines.ts. */
  hotlineCountry: string;
}

export interface LocaleDef {
  code: LocaleCode;
  /** Value of the `?lang=` URL parameter that selects this locale. */
  param: string;
  /** <html lang> value. */
  htmlLang: string;
  /** Human name, for admin/review pages. */
  label: string;
  /** The language's own name, as said inside a sentence in that language ("English", "français"). */
  languageName: string;
  /** How Evelyn addresses the buyer, where the language distinguishes. */
  register?: "vous" | "tu" | "usted" | "tú" | "du";
  market: LocaleMarket;
  /**
   * Appended AFTER the funnel's own suffixes so attribution stays separate:
   * Stripe product " - FB" + " - FR", AWeber tag "-fb" + "-fr", PostHog prop.
   * Empty for English so English stays byte-identical.
   */
  suffix: { product: string; aweber: string };
  /**
   * Where this locale may be served. A visitor carrying it on any other page
   * (another funnel, the V2 app) gets English for that visit, so no page is
   * ever half translated. `funnels` = FunnelDef.posthog keys
   * (shared/funnelConfig.ts); `paths` = exact non-funnel paths (legal pages).
   * `tarotHooks` = the only /fb-tarot landers this locale may open; left out, every
   * lander with a translation opens. English serves everything (null).
   */
  // `funnels` = ad-funnel PostHog keys (fb, tarot…); `paths` = exact standalone pages
  // (legal); `backendOffers` = URL prefixes of backend offers the locale serves
  // (e.g. "/tarot/twin-flame"), which aren't in the ad-funnel registry; `tarotHooks` =
  // the launched /fb-tarot hooks. A null `serves` (English) serves everything.
  serves: null | { funnels: readonly string[]; paths: readonly string[]; backendOffers?: readonly string[]; tarotHooks?: readonly string[] };
  /**
   * The go-live switch (gate G3). false = the bundle is served by the dev server
   * and the PREVIEW_HOSTS (the Railway development site) only, so merging a
   * translated locale changes nothing in production until the operator approves
   * it and this flips to true.
   */
  live: boolean;
}

export const LOCALES: Record<LocaleCode, LocaleDef> = {
  en: {
    code: "en",
    param: "en",
    htmlLang: "en",
    label: "English",
    languageName: "English",
    market: { country: "US", currency: "usd", intl: "en-US", hotlineCountry: "US" },
    suffix: { product: "", aweber: "" },
    live: true,
    serves: null,
  },
  "fr-FR": {
    code: "fr-FR",
    param: "fr",
    htmlLang: "fr",
    label: "Français (France)",
    languageName: "français",
    register: "vous",
    market: { country: "FR", currency: "eur", stripeLocale: "fr", intl: "fr-FR", hotlineCountry: "FR" },
    suffix: { product: " - FR", aweber: "-frnch" },
    // ~20 tarot landers are translated; only the alone one is launched (Lewis 2026-12-16).
    serves: { funnels: ["fb", "tarot"], paths: ["/privacy", "/terms", "/refund"], backendOffers: ["/tarot/twin-flame"], tarotHooks: ["cards-meant-alone"] },
    live: false,
  },
  // Mexican Spanish for Mexican and Mexican-American women living in the US: the
  // English funnel's market (dollars, same prices, US law, 988), Spanish copy.
  // Only /fb at first. The legal pages are faithful Spanish translations of the English
  // ones (same US law), client/src/l10n/es-US/*PageEs.tsx (Lewis 2026-12-02).
  "es-US": {
    code: "es-US",
    param: "es",
    htmlLang: "es",
    label: "Español (EE. UU.)",
    languageName: "español",
    register: "tú",
    market: { country: "US", currency: "usd", stripeLocale: "es-419", intl: "es-US", hotlineCountry: "US" },
    suffix: { product: " - ES", aweber: "-es" },
    serves: { funnels: ["fb", "tarot"], paths: ["/privacy", "/terms", "/refund"], backendOffers: ["/tarot/twin-flame"] },
    live: false,
  },
  // Italian for women in Italy: euros, Italian crisis lines. The /fb-tarot alone lander
  // (Lewis 2026-12-17), then /fb (Lewis 2026-12-21). Same Italian AWeber lists for both.
  // NOT live here: the dev server and preview host only.
  "it-IT": {
    code: "it-IT",
    param: "it",
    htmlLang: "it",
    label: "Italiano (Italia)",
    languageName: "italiano",
    register: "tu",
    market: { country: "IT", currency: "eur", stripeLocale: "it", intl: "it-IT", hotlineCountry: "IT" },
    suffix: { product: " - IT", aweber: "-it" },
    serves: { funnels: ["fb", "tarot"], paths: ["/privacy", "/terms", "/refund"], tarotHooks: ["cards-meant-alone"] },
    live: false,
  },
  // German for women in Germany, Austria and Switzerland: euros (the French prices, all three
  // countries), German crisis lines per country, /fb only (Lewis 2026-12-22, local build).
  // NOT live: the dev server and preview host only.
  "de-DE": {
    code: "de-DE",
    param: "de",
    htmlLang: "de",
    label: "Deutsch",
    languageName: "Deutsch",
    register: "du",
    market: { country: "DE", alsoShipsTo: ["AT", "CH"], currency: "eur", stripeLocale: "de", intl: "de-DE", hotlineCountry: "DE" },
    suffix: { product: " - DE", aweber: "-de" },
    serves: { funnels: ["fb"], paths: ["/privacy", "/terms", "/refund"] },
    live: false,
  },
  // Czech for women in Czechia: Czech koruna (local currency — Joel 2026-12-11), Czech
  // crisis lines, informal "ty" address (set in the lang pack, not the register field —
  // Czech informal has no entry in the vous/tu union). /fb ONLY, no tarot. live:false
  // until the translation, legal pages, AWeber lists and n8n flow land and the operator
  // flips it (G3). Prices in shared/localePrices.ts (cs-CZ row). No catalog yet, so a
  // dev-preview visit serves English copy with CZK prices until the bundle ships.
  "cs-CZ": {
    code: "cs-CZ",
    param: "cs",
    htmlLang: "cs",
    label: "Čeština (Česko)",
    languageName: "čeština",
    market: { country: "CZ", currency: "czk", stripeLocale: "cs", intl: "cs-CZ", hotlineCountry: "CZ" },
    suffix: { product: " - CZ", aweber: "-cz" },
    serves: { funnels: ["fb"], paths: ["/privacy", "/terms", "/refund"] },
    live: false,
  },
};

const BY_PARAM: Record<string, LocaleCode> = Object.fromEntries(
  Object.values(LOCALES).map((l) => [l.param, l.code]),
);

/** `base` plus the countries `code` is sold into, never doubled. US-market languages add nothing. */
export function withMarketCountries(base: readonly string[], code: LocaleCode): string[] {
  const { country, alsoShipsTo = [] } = LOCALES[code].market;
  const own = country === "US" ? [] : [country, ...alsoShipsTo];
  return [...base, ...own.filter((c) => !base.includes(c))];
}

/** Coerce an untrusted value (URL param, cookie, request field) to a locale. */
export function resolveLocale(value: unknown): LocaleCode {
  if (typeof value !== "string") return DEFAULT_LOCALE;
  const v = value.trim();
  if (v in LOCALES) return v as LocaleCode;
  const byParam = BY_PARAM[v.toLowerCase()];
  return byParam ?? DEFAULT_LOCALE;
}

/** True when `value` names a known locale (by code or by `?lang=` param). */
export function isKnownLocale(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const v = value.trim();
  return v in LOCALES || v.toLowerCase() in BY_PARAM;
}

export function localeDef(code: LocaleCode): LocaleDef {
  return LOCALES[code];
}

/**
 * Deployments that preview the locales not yet live (gate G3): the Railway
 * development site. Matched exactly on the page's hostname, so Production, a
 * custom domain or any other host can never serve a locale before it flips to
 * `live: true`. Nothing to configure: the address IS the switch.
 */
export const PREVIEW_HOSTS: readonly string[] = ["the-seer-within-v2-development.up.railway.app"];

/** Whether a page may serve `code`: English, a live locale, the local dev server, or a preview host. */
export function localeServable(code: LocaleCode, where: { dev: boolean; hostname?: string }): boolean {
  if (code === DEFAULT_LOCALE || LOCALES[code].live || where.dev) return true;
  return !!where.hostname && PREVIEW_HOSTS.includes(where.hostname.toLowerCase());
}
