// France uses Stripe ONLY — it does not ride the Stripe-vs-Payments.AI split, and is
// never enrolled in that experiment (Joel, 2026-12-02: keep Stripe only, don't
// complicate the experiment side). Every other locale is unaffected.
//
//   npx tsx --test server/lib/resolveGatewayFrench.test.ts
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { resolveGateway } from './paiLive'
import { withLocale } from './locale'

describe('resolveGateway — French funnel is Stripe-only', () => {
  it('returns stripe, not enrolled, with the French reason for a fr-FR request', async () => {
    const d = await withLocale('fr-FR', () =>
      resolveGateway({ email: 'marie@example.fr', funnel: 'v1-fb', hook: undefined }),
    )
    assert.equal(d.gateway, 'stripe')
    assert.equal(d.enrolled, false)
    assert.match(d.reason ?? '', /french/i)
  })

  it('leaves a non-French request to the normal split (no French short-circuit)', async () => {
    const d = await withLocale('en', () =>
      resolveGateway({ email: 'jane@example.com', funnel: 'v1-fb', hook: undefined }),
    )
    assert.equal(d.gateway, 'stripe') // PAI not configured in test → stripe, but NOT via the French rule
    assert.doesNotMatch(d.reason ?? '', /french/i)
  })
})
