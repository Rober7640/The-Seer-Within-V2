// AWeber PAID / BUMP / UPSELL1 / UPSELL2 list routing by the ORDER's locale
// (Task 8 of the French-on-Production plan). Each of the four write functions
// below must resolve its list id through `localizedAweberList`, keyed on
// `params.locale ?? requestLocale()`:
//
//  - English (or no locale, no cookie) ⇒ TODAY'S exact list id. Byte-identical.
//  - French, env var UNSET            ⇒ still today's English list id (dormant).
//  - French, env var SET              ⇒ the French list id.
//
// No network: global fetch is stubbed and we read the list id back out of the
// request URL (`/accounts/:acct/lists/:listId/subscribers`). Run:
//   npx vitest run server/lib/aweberLocale.listRouting.test.ts

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  addPaidSubscriber,
  addBumpPaidSubscriber,
  addUpsellSubscriber,
  addUpsell2Subscriber,
} from './aweber';

const ENV_KEYS = [
  'AWEBER_ACCOUNT_ID',
  'AWEBER_ACCESS_TOKEN',
  'AWEBER_REFRESH_TOKEN',
  'AWEBER_PAID_LIST_ID',
  'AWEBER_PAID_LIST_ID_FRNCH',
  'AWEBER_BUMP_PAID_LIST_ID',
  'AWEBER_BUMP_PAID_LIST_ID_FRNCH',
  'AWEBER_UPSELL1_LIST_ID_FRNCH',
  'AWEBER_UPSELL2_LIST_ID_FRNCH',
] as const;

function listIdFromUrl(url: unknown): string {
  const m = String(url).match(/\/lists\/([^/]+)\/subscribers/);
  if (!m) throw new Error(`no list id in url: ${url}`);
  return m[1];
}

describe('AWeber list routing by locale', () => {
  const saved: Record<string, string | undefined> = {};
  let realFetch: typeof globalThis.fetch;
  let urls: string[];

  function respondOk() {
    urls = [];
    globalThis.fetch = vi.fn(async (url: unknown) => {
      urls.push(String(url));
      return new Response('{}', { status: 201 });
    }) as unknown as typeof globalThis.fetch;
  }

  beforeEach(() => {
    for (const k of ENV_KEYS) saved[k] = process.env[k];
    process.env.AWEBER_ACCOUNT_ID = 'acct-test';
    process.env.AWEBER_ACCESS_TOKEN = 'token-test';
    process.env.AWEBER_REFRESH_TOKEN = 'refresh-test';
    delete process.env.AWEBER_PAID_LIST_ID_FRNCH;
    delete process.env.AWEBER_BUMP_PAID_LIST_ID_FRNCH;
    delete process.env.AWEBER_UPSELL1_LIST_ID_FRNCH;
    delete process.env.AWEBER_UPSELL2_LIST_ID_FRNCH;
    realFetch = globalThis.fetch;
    respondOk();
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
    for (const k of ENV_KEYS) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });

  describe('addPaidSubscriber', () => {
    const base = { email: 'a@example.com', stripeOrderId: 'pi_123' };

    it('English/unset locale ⇒ today\'s default list id (6936955), unchanged', async () => {
      await addPaidSubscriber(base);
      expect(listIdFromUrl(urls[0])).toBe('6936955');
    });

    it('French locale, env var unset ⇒ still the English default list id (dormant)', async () => {
      await addPaidSubscriber({ ...base, locale: 'fr-FR' as any });
      expect(listIdFromUrl(urls[0])).toBe('6936955');
    });

    it('French locale, env var set ⇒ the French list id', async () => {
      process.env.AWEBER_PAID_LIST_ID_FRNCH = '7001111';
      await addPaidSubscriber({ ...base, locale: 'fr-FR' as any });
      expect(listIdFromUrl(urls[0])).toBe('7001111');
    });

    it('respects AWEBER_PAID_LIST_ID override for English (byte-identical base)', async () => {
      process.env.AWEBER_PAID_LIST_ID = 'custom-paid';
      await addPaidSubscriber(base);
      expect(listIdFromUrl(urls[0])).toBe('custom-paid');
    });
  });

  describe('addBumpPaidSubscriber', () => {
    const base = { email: 'a@example.com', stripeOrderId: 'cs_123' };

    it('English/unset locale ⇒ today\'s default list id (6969209), unchanged', async () => {
      await addBumpPaidSubscriber(base);
      expect(listIdFromUrl(urls[0])).toBe('6969209');
    });

    it('French locale, env var unset ⇒ still the English default list id (dormant)', async () => {
      await addBumpPaidSubscriber({ ...base, locale: 'fr-FR' as any });
      expect(listIdFromUrl(urls[0])).toBe('6969209');
    });

    it('French locale, env var set ⇒ the French list id', async () => {
      process.env.AWEBER_BUMP_PAID_LIST_ID_FRNCH = '7002222';
      await addBumpPaidSubscriber({ ...base, locale: 'fr-FR' as any });
      expect(listIdFromUrl(urls[0])).toBe('7002222');
    });
  });

  describe('addUpsellSubscriber (upsell1)', () => {
    const base = { email: 'a@example.com', stripeOrderId: 'pi_123' };

    it('English/unset locale ⇒ today\'s hardcoded list id (6937139), unchanged', async () => {
      await addUpsellSubscriber(base);
      expect(listIdFromUrl(urls[0])).toBe('6937139');
    });

    it('French locale, env var unset ⇒ still the English list id (dormant)', async () => {
      await addUpsellSubscriber({ ...base, locale: 'fr-FR' as any });
      expect(listIdFromUrl(urls[0])).toBe('6937139');
    });

    it('French locale, env var set ⇒ the French list id', async () => {
      process.env.AWEBER_UPSELL1_LIST_ID_FRNCH = '7003333';
      await addUpsellSubscriber({ ...base, locale: 'fr-FR' as any });
      expect(listIdFromUrl(urls[0])).toBe('7003333');
    });
  });

  describe('addUpsell2Subscriber (upsell2)', () => {
    const base = { email: 'a@example.com', stripeOrderId: 'pi_123' };

    it('English/unset locale ⇒ today\'s hardcoded list id (6939683), unchanged', async () => {
      await addUpsell2Subscriber(base);
      expect(listIdFromUrl(urls[0])).toBe('6939683');
    });

    it('French locale, env var unset ⇒ still the English list id (dormant)', async () => {
      await addUpsell2Subscriber({ ...base, locale: 'fr-FR' as any });
      expect(listIdFromUrl(urls[0])).toBe('6939683');
    });

    it('French locale, env var set ⇒ the French list id', async () => {
      process.env.AWEBER_UPSELL2_LIST_ID_FRNCH = '7004444';
      await addUpsell2Subscriber({ ...base, locale: 'fr-FR' as any });
      expect(listIdFromUrl(urls[0])).toBe('7004444');
    });
  });
});
