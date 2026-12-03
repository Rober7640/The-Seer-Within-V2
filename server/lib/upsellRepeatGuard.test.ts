// Stripe 1-click upsells charge once per order.
//
//   npx tsx --test server/lib/upsellRepeatGuard.test.ts
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { acquireUpsellTurn, stripeUpsellAlreadyBought } from './upsellRepeatGuard'

describe('stripeUpsellAlreadyBought', () => {
  it('returns the payment id once the order is stamped bought', () => {
    assert.equal(stripeUpsellAlreadyBought({ upsellPurchased: true, upsellPaymentId: 'pi_1' }, 'upsell1'), 'pi_1')
    assert.equal(stripeUpsellAlreadyBought({ upsell2Purchased: true, upsell2PaymentId: 'pi_2' }, 'upsell2'), 'pi_2')
  })
  it('is null before the first purchase (first charge goes ahead as before)', () => {
    assert.equal(stripeUpsellAlreadyBought(null, 'upsell1'), null)
    assert.equal(stripeUpsellAlreadyBought({ upsellPurchased: false, upsellPaymentId: null }, 'upsell1'), null)
    assert.equal(stripeUpsellAlreadyBought({ upsellPurchased: true, upsellPaymentId: null }, 'upsell1'), null)
  })
  it('Upsell 1 bought does not block Upsell 2, and the reverse', () => {
    assert.equal(stripeUpsellAlreadyBought({ upsellPurchased: true, upsellPaymentId: 'pi_1' }, 'upsell2'), null)
    assert.equal(stripeUpsellAlreadyBought({ upsell2Purchased: true, upsell2PaymentId: 'pi_2' }, 'upsell1'), null)
  })
})

describe('acquireUpsellTurn — one at a time per order', () => {
  it('a double tap waits for the first, so only ONE charge happens', async () => {
    let bought: string | null = null
    let charges = 0
    // What the route does inside its turn: check, then charge + stamp.
    const handle = async () => {
      const done = await acquireUpsellTurn('upsell1:cs_tap')
      try {
        if (bought) return { already: true, id: bought }
        await new Promise((r) => setTimeout(r, 30)) // the Stripe call
        charges++
        bought = `pi_${charges}`
        return { already: false, id: bought }
      } finally {
        done()
      }
    }
    const [a, b, c] = await Promise.all([handle(), handle(), handle()])
    assert.equal(charges, 1)
    assert.deepEqual([a.already, b.already, c.already], [false, true, true])
    assert.equal(b.id, 'pi_1')
  })
  it('different orders do not wait for each other', async () => {
    const order: string[] = []
    const run = async (key: string, ms: number) => {
      const done = await acquireUpsellTurn(key)
      await new Promise((r) => setTimeout(r, ms))
      order.push(key)
      done()
    }
    await Promise.all([run('upsell1:slow', 50), run('upsell1:fast', 1)])
    assert.deepEqual(order, ['upsell1:fast', 'upsell1:slow'])
  })
  it('releasing twice is harmless and the queue is reusable', async () => {
    const d1 = await acquireUpsellTurn('upsell2:x')
    d1()
    d1()
    const d2 = await acquireUpsellTurn('upsell2:x')
    d2()
  })
})

// Wiring: both Stripe 1-click routes queue per order, check "already bought" BEFORE the
// charge, and pass an idempotency key to Stripe. (Source check, like
// retargetUpsellInheritance.test.ts: the routes need a live Stripe to run.)
import { readFileSync } from 'node:fs'
describe('routes.ts wiring', () => {
  const src = readFileSync(new URL('../routes.ts', import.meta.url), 'utf8')
  for (const [route, step, chargeVar] of [
    ['/api/upsell/charge', 'upsell1', 'upsellPayment'],
    ['/api/upsell2/charge', 'upsell2', 'upsell2Payment'],
  ] as const) {
    it(`${route}: queue → already-bought check → charge with idempotency key`, () => {
      const start = src.indexOf(`app.post("${route}", upsellChargeQueue("${step}"), async`)
      assert.ok(start > 0, `${route} must use upsellChargeQueue("${step}")`)
      const body = src.slice(start, src.indexOf('app.post(', start + 10))
      const check = body.indexOf(`stripeUpsellAlreadyBought(await getConversationByStripeSession(checkoutSessionId), "${step}")`)
      const charge = body.indexOf(`const ${chargeVar} = await stripe.paymentIntents.create(`)
      assert.ok(check > 0 && charge > 0 && check < charge, 'already-bought check must come before the Stripe charge')
      assert.ok(
        body.slice(charge, charge + 4000).includes(`idempotencyKey: \`${step === 'upsell1' ? 'u1' : 'u2'}-${'$'}{checkoutSessionId}-`),
        'the Stripe charge must carry the idempotency key',
      )
    })
  }
})
