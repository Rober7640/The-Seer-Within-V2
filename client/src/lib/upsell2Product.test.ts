// Which product Upsell 2 charges (14 first), and that nobody else's changes.
//
//   npx vitest run client/src/lib/upsell2Product.test.ts

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { upsell2BackendProduct, upsell2PhProduct } from './upsell2Product';

const HOOK = readFileSync(new URL('../hooks/useUpsell2Chat.ts', import.meta.url), 'utf8');

describe('the U2 product', () => {
  it('no upsell2Product (every offer before 14, and V1): today’s two literals', () => {
    for (const user of [{}, null, undefined]) {
      expect(upsell2BackendProduct(user)).toBe('be_bracelet');
      expect(upsell2PhProduct(user)).toBe('manifestation_bracelet');
    }
  });

  it('14 charges and tracks its citrine', () => {
    const user = { upsell2Product: 'be_citrine_asking' };
    expect(upsell2BackendProduct(user)).toBe('be_citrine_asking');
    expect(upsell2PhProduct(user)).toBe('citrine_asking');
  });

  it('the hook types no backend product: both charges, both fallbacks and their events use it', () => {
    expect(HOOK).not.toContain('"be_bracelet"');
    expect(HOOK.match(/product: beProduct/g)).toHaveLength(6);
    expect(HOOK.match(/product: phProduct/g)).toHaveLength(4);
  });

  it('V1’s own charge bodies are untouched', () => {
    for (const type of ['full', 'downsell']) {
      expect(HOOK).toContain(`firstName: userData.firstName,
                  type: "${type}",
                  funnel: currentFunnel(),
                  trackdeskClickId: getTrackdeskClickId(),
                  ...braceletBody,`);
    }
  });
});
