// 14 · The Twelve Words — the PostHog funnel label for its paths, and the client mirror of the
// server's BACKEND_FUNNEL['twelve-words'] (server/lib/backendPurchaseAnalytics.ts).
//
//   npx vitest run client/src/lib/funnel.twelveWords.test.ts

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BACKEND_OFFER_CATALOG } from '@shared/backendOffers';
import {
  TWELVE_WORDS_PREFIX,
  backendOfferFunnel,
  backendOfferPrefix,
  getPostHogFunnel,
  getPostHogStep,
  isBackendOffer,
} from './funnel';

describe('14 path → PostHog funnel', () => {
  it('the prefix is the catalog’s booking page, and the receipt sits under it', () => {
    const offer = BACKEND_OFFER_CATALOG['twelve-words'];
    expect(TWELVE_WORDS_PREFIX).toBe(offer.bookingPath.page);
    expect(offer.bookingPath.chat).toBe(offer.bookingPath.page);
    expect(offer.successPath).toBe(`${TWELVE_WORDS_PREFIX}/success`);
  });

  it('tags the page and the receipt twelvewords — matching backendOfferFunnel', () => {
    for (const path of ['/tarot/twelve-words', '/tarot/twelve-words/', '/tarot/twelve-words?c=3&fn=Sarah', '/tarot/twelve-words/success']) {
      expect(getPostHogFunnel(path), path).toBe('twelvewords');
    }
    expect(backendOfferFunnel('twelve-words')).toBe('twelvewords');
  });

  it('steps: page → booking, /success → thank_you, anything else unknown', () => {
    expect(getPostHogStep('/tarot/twelve-words')).toBe('booking');
    expect(getPostHogStep('/tarot/twelve-words/success')).toBe('thank_you');
    expect(getPostHogStep('/tarot/twelve-words/chat')).toBe('unknown');
  });

  it('does not claim look-alike paths, or its neighbour 02', () => {
    expect(getPostHogFunnel('/tarot/twelve-wordsx')).toBeNull();
    expect(getPostHogFunnel('/tarot/twin-flame')).toBe('twinflame');
  });

  it('is NOT a prefix-mounted offer: its upsells are the shared pages, not /tarot/twelve-words/welcome1', () => {
    expect(backendOfferPrefix('/tarot/twelve-words')).toBeNull();
    expect(isBackendOffer('/tarot/twelve-words')).toBe(false);
    expect(BACKEND_OFFER_CATALOG['twelve-words'].upsellEntryPath).toBe('/offers/upsell/welcome1');
  });

  it('the server’s funnel name is the same string', () => {
    const server = readFileSync(new URL('../../../server/lib/backendPurchaseAnalytics.ts', import.meta.url), 'utf8');
    expect(server).toContain(`'twelve-words': 'twelvewords'`);
    expect(server).toContain(`be_twelve_words: 'sales'`);
  });

  it('App.tsx routes both pages, the receipt first', () => {
    const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
    const receipt = app.indexOf('path="/tarot/twelve-words/success"');
    const page = app.indexOf('path="/tarot/twelve-words"');
    expect(receipt).toBeGreaterThan(-1);
    expect(page).toBeGreaterThan(receipt);
  });
});
