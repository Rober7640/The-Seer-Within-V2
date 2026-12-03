// France runs the /fb chat-flow A/B as its OWN experiment so the live English test
// is never read or re-weighted by French traffic. The route picks the key from the
// request locale with fbChatFlowKeyForLocale().
//
//   npx tsx --test server/lib/fbChatFlowKey.test.ts
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  fbChatFlowKeyForLocale,
  V1_FB_CHAT_FLOW_EXPERIMENT_KEY,
  V1_FB_CHAT_FLOW_FR_EXPERIMENT_KEY,
  V1_FB_CHAT_FLOW_ES_EXPERIMENT_KEY,
} from './experiments'

describe('fbChatFlowKeyForLocale', () => {
  it('routes a French request to its OWN experiment key', () => {
    assert.equal(fbChatFlowKeyForLocale('fr-FR'), V1_FB_CHAT_FLOW_FR_EXPERIMENT_KEY)
  })
  it('keeps English on the live English key (untouched)', () => {
    assert.equal(fbChatFlowKeyForLocale('en'), V1_FB_CHAT_FLOW_EXPERIMENT_KEY)
  })
  it('routes a Mexican Spanish request to its OWN experiment key', () => {
    assert.equal(fbChatFlowKeyForLocale('es-US'), V1_FB_CHAT_FLOW_ES_EXPERIMENT_KEY)
  })
  it('defaults any other locale to the English key', () => {
    assert.equal(fbChatFlowKeyForLocale('de-DE'), V1_FB_CHAT_FLOW_EXPERIMENT_KEY)
  })
  it('the three keys are distinct, so exposures never mix', () => {
    assert.notEqual(V1_FB_CHAT_FLOW_FR_EXPERIMENT_KEY, V1_FB_CHAT_FLOW_EXPERIMENT_KEY)
    assert.notEqual(V1_FB_CHAT_FLOW_ES_EXPERIMENT_KEY, V1_FB_CHAT_FLOW_EXPERIMENT_KEY)
    assert.notEqual(V1_FB_CHAT_FLOW_ES_EXPERIMENT_KEY, V1_FB_CHAT_FLOW_FR_EXPERIMENT_KEY)
  })
})
