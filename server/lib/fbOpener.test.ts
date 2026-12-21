// /fb chat OPENER test (v1_fb_opener_2026): control must stay today's B byte for byte,
// each arm must carry its own open loop and close it in the diagnosis, and a lane or a
// forged opener must never reach a prompt.
//
//   npx tsx --test server/lib/fbOpener.test.ts
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { UserData } from '../../shared/types'
import { asFbOpener } from '../../shared/fbOpener'
import { buildFbB1Prompt, buildFbB2Prompt, buildFbB3Prompt, buildFbBDiagnosisPrompt } from './fbChatFlowPrompts'
import { fbOpenerEligible, V1_FB_OPENER_EXPERIMENT_KEY, V1_FB_CHAT_FLOW_EXPERIMENT_KEY } from './experiments'

const base: UserData = {
  firstName: 'Maria',
  email: null,
  bucket: 'love',
  subBucket: 'SEEKING_LOVE',
  personName: null,
  concern: 'Every man pulls away once I open up.',
  desires: 'Someone who chooses me.',
  blockSource: 'My dad left when I was little.',
} as UserData

const all = (u: UserData) => [
  buildFbB1Prompt(u, ['x'], 'said'),
  buildFbB2Prompt(u, ['x'], 'said'),
  buildFbB3Prompt(u, ['x'], 'said'),
  buildFbBDiagnosisPrompt(u, ['x']),
]

describe('asFbOpener', () => {
  it('accepts only the two arms', () => {
    assert.equal(asFbOpener('name'), 'name')
    assert.equal(asFbOpener('candles'), 'candles')
    for (const x of ['', 'smoke', 'NAME', 'ruby', null, undefined, 1, {}]) assert.equal(asFbOpener(x), undefined)
  })
})

describe('fbOpenerEligible', () => {
  it('English, chat B, no lane only', () => {
    assert.equal(fbOpenerEligible({ flowB: true, locale: 'en', hasLane: false }), true)
    assert.equal(fbOpenerEligible({ flowB: false, locale: 'en', hasLane: false }), false)
    assert.equal(fbOpenerEligible({ flowB: true, locale: 'fr-FR', hasLane: false }), false)
    assert.equal(fbOpenerEligible({ flowB: true, locale: 'es-US', hasLane: false }), false)
    assert.equal(fbOpenerEligible({ flowB: true, locale: 'it-IT', hasLane: false }), false)
    assert.equal(fbOpenerEligible({ flowB: true, locale: 'en', hasLane: true }), false)
  })
  it('is its own key, never the concluded chat-flow key', () => {
    assert.equal(V1_FB_OPENER_EXPERIMENT_KEY, 'v1_fb_opener_2026')
    assert.notEqual(V1_FB_OPENER_EXPERIMENT_KEY, V1_FB_CHAT_FLOW_EXPERIMENT_KEY)
  })
})

describe('B prompts per opener', () => {
  it('control keeps the smoke; a forged opener is control', () => {
    const control = all(base)
    assert.match(control[3], /black smoke/)
    assert.deepEqual(all({ ...base, opener: 'ruby' } as UserData), control)
  })

  it('second name: carries the name loop, closes it, never mentions smoke', () => {
    const p = all({ ...base, opener: 'name' } as UserData)
    for (const x of p) {
      assert.match(x, /another name came with hers/)
      assert.doesNotMatch(x, /smoke/i)
    }
    assert.match(p[3], /Close the loop on the name that came with hers/)
    assert.match(p[3], /never invent a name or a letter/)
  })

  it('second name + Someone specific: knows Evelyn already confirmed the sound', () => {
    const d = buildFbBDiagnosisPrompt({ ...base, bucket: 'someone', personName: 'Marcus', opener: 'name' } as UserData, [])
    assert.match(d, /their first name, Marcus, and you told her that is the sound you heard/)
  })

  it('two candles: carries the candle loop, closes it per topic, never mentions smoke', () => {
    const love = all({ ...base, opener: 'candles' } as UserData)
    for (const x of love) {
      assert.match(x, /red for the heart, green for the path ahead/)
      assert.doesNotMatch(x, /smoke/i)
    }
    assert.match(love[3], /Close the loop on the red candle/)
    const money = buildFbBDiagnosisPrompt({ ...base, bucket: 'money', opener: 'candles' } as UserData, [])
    assert.match(money, /Close the loop on the green candle/)
    assert.match(money, /This block has been holding her money in place/)
  })

  it('a lane ignores the opener entirely', () => {
    const lane = { ...base, lane: 'manifest' } as UserData
    assert.deepEqual(all({ ...lane, opener: 'name' } as UserData), all(lane))
    assert.deepEqual(all({ ...lane, opener: 'candles' } as UserData), all(lane))
  })
})
