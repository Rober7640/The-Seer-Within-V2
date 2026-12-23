import { describe, it, expect, afterEach } from 'vitest';
import { countryOptions, defaultCountry } from './ShippingForm';
import { __setLocaleForTests } from '@/lib/locale';
import { STRIPE_CHECKOUT_SHIPPING_COUNTRIES } from '@shared/shippingCountries';

describe('ShippingForm country options', () => {
  afterEach(() => __setLocaleForTests(null));

  it('defaults to V1’s seven — the live funnel’s fulfilment is unchanged', () => {
    expect(countryOptions().map((c) => c.value)).toEqual(['US', 'CA', 'GB', 'AU', 'NZ', 'IE', 'SG']);
  });

  it('a non-English market can ship to its OWN country (France for fr-FR)', () => {
    __setLocaleForTests('fr-FR');
    const codes = countryOptions().map((c) => c.value);
    expect(codes).toContain('FR'); // a French buyer must be able to select France
    expect(codes).toContain('US'); // the seven base countries are still offered
    expect(codes.length).toBe(8);
  });

  it('starts on the language’s own country; English and Spanish stay on US', () => {
    const start = () => defaultCountry(countryOptions().map((c) => c.value));
    for (const [locale, want] of [['en', 'US'], ['es-US', 'US'], ['fr-FR', 'FR'], ['it-IT', 'IT'], ['de-DE', 'DE']] as const) {
      __setLocaleForTests(locale);
      expect(start(), locale).toBe(want);
    }
  });

  it('German also offers Austria and Switzerland; no other language does', () => {
    __setLocaleForTests('de-DE');
    const de = countryOptions();
    expect(de.length).toBe(10);
    expect(de.find((c) => c.value === 'AT')?.label).toBe('Österreich');
    expect(de.find((c) => c.value === 'CH')?.label).toBe('Schweiz');
    for (const other of ['en', 'es-US', 'fr-FR', 'it-IT'] as const) {
      __setLocaleForTests(other);
      const codes = countryOptions().map((c) => c.value);
      expect(codes).not.toContain('AT');
      expect(codes).not.toContain('CH');
    }
  });

  it('a list without the visitor’s own country still starts on the US', () => {
    __setLocaleForTests('de-DE');
    expect(defaultCountry(['US', 'CA'])).toBe('US');
  });

  it('backend offers can pass the worldwide list', () => {
    const opts = countryOptions(STRIPE_CHECKOUT_SHIPPING_COUNTRIES);
    expect(opts.length).toBe(STRIPE_CHECKOUT_SHIPPING_COUNTRIES.length);
    expect(opts.length).toBeGreaterThan(200);
    for (const code of ['US', 'GB', 'IN', 'BR', 'JP', 'ZA', 'PH']) {
      expect(opts.some((o) => o.value === code)).toBe(true);
    }
  });

  it('labels are readable names, sorted', () => {
    const opts = countryOptions(['ZA', 'US', 'BR']);
    expect(opts.map((o) => o.label)).toEqual(['Brazil', 'South Africa', 'United States']);
  });
});
