// French + the order bump: on for /fb-tarot, never on /fb (French, Spanish, Italian or German), and
// shown in euros.
//
//   npx tsx --test server/lib/frenchBump.test.ts
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { bumpAmount, bumpCopy, bumpPriceLabel } from '@shared/orderBump'
import { resolvePalmGate, resolveV1Bump, resolveV1DownsellBumpPrice } from './experiments'
import { withLocale } from './locale'

describe('French order bump', () => {
  it('French and Spanish /fb refuse the bump, even for a QA email that gets it elsewhere', async () => {
    process.env.V1_BUMP_QA_EMAILS = 'qa@example.com'
    for (const l of ['fr-FR', 'es-US', 'it-IT', 'de-DE'] as const) {
      assert.equal((await withLocale(l, () => resolveV1Bump('qa@example.com', 'v1-fb'))).bump, false)
      assert.equal((await withLocale(l, () => resolveV1Bump('qa@example.com', 'v1-tarot'))).bump, true)
    }
    assert.equal((await withLocale('en', () => resolveV1Bump('qa@example.com', 'v1-fb'))).bump, true)
    delete process.env.V1_BUMP_QA_EMAILS
  })
  it('French sits out the downsell price test and the gate', async () => {
    assert.deepEqual(await withLocale('fr-FR', () => resolveV1DownsellBumpPrice('a@example.com', 'v1-tarot')), { cents: null, variant: null, enrolled: false })
    assert.equal((await withLocale('fr-FR', () => resolvePalmGate('a@example.com', 'v1-tarot'))).gate, false)
  })
  it('prices in euros for French, dollars otherwise', () => {
    assert.equal(bumpPriceLabel(1277, 'fr-FR'), '12,77 €')
    assert.equal(bumpAmount(4777, 'fr-FR'), '47,77')
    assert.equal(bumpPriceLabel(1277, 'es-US'), '$12.77')
    assert.equal(bumpPriceLabel(1277), '$12.77')
    for (const v of ['control', 'A', 'B'] as const) {
      const offer = bumpCopy(v, 'money', 'Marie', 1277, 'fr-FR').offer
      assert.ok(offer.includes('12,77 €') && !offer.includes('$'), offer)
    }
  })
})
