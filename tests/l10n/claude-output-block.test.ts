// Task 6: Chat AI French output (server/lib/claude.ts).
//
// What it pins:
//   · under withLocale("fr-FR") the prompt Claude actually receives is the
//     English prompt PLUS the French pack's outputBlock appended, exactly as
//     requestLangPack()?.outputBlock reads it
//   · under "en" (today's only locale in practice) the prompt is BYTE-IDENTICAL
//     to buildReading1Prompt's own output — no block appended, nothing changed
//   · the live reply: English passes straight through sanitizePredictionsV1
//     untouched; French additionally runs cleanReply + applyLocaleTypography
//
// Mirrors the mocking pattern in server/lib/prompts.u2Magnet.test.ts: stub
// anthropicWithFailover so no real API call is made, then read the prompt
// actually sent via create.mock.calls[0][0].messages[0].content.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { UserData } from '../../shared/types'

const { create } = vi.hoisted(() => ({ create: vi.fn() }))
vi.mock('../../server/lib/anthropicWithFailover', () => ({ anthropicFailover: { messages: { create } } }))
vi.mock('../../server/lib/circuitBreaker', () => ({
  anthropicBreaker: {},
  fireWithBreaker: (_b: unknown, fn: () => unknown) => fn(),
  isCircuitOpenError: () => false,
}))
vi.mock('../../server/lib/logger', () => ({ default: { warn: vi.fn(), error: vi.fn(), info: vi.fn(), debug: vi.fn() } }))

import { buildReading1Prompt } from '../../server/lib/prompts'
import { generateReading1 } from '../../server/lib/claude'
import { withLocale, requestLangPack } from '../../server/lib/locale'

const user = (over: Partial<UserData> = {}): UserData =>
  ({
    firstName: 'Claire',
    email: null,
    bucket: 'love',
    subBucket: null,
    personName: null,
    concern: 'c',
    desires: null,
    location: null,
    timeOfDay: null,
    objectionCount: 0,
    ...over,
  }) as unknown as UserData

const CONCERN = "I can't stop thinking about him"
const reply = (text: string) => ({ content: [{ type: 'text', text }] })

describe('claude.ts prompt building — English unchanged', () => {
  beforeEach(() => create.mockReset())

  it('under "en", the prompt sent to Claude is byte-identical to buildReading1Prompt (no block appended)', async () => {
    create.mockResolvedValue(reply('{"messages": ["Hello there."]}'))
    await withLocale('en', () => generateReading1(user(), CONCERN))
    const sentPrompt = create.mock.calls[0][0].messages[0].content
    expect(sentPrompt).toBe(buildReading1Prompt(user(), CONCERN))
  })

  it('outside any locale context (no withLocale), the prompt is still unchanged — default is English', async () => {
    create.mockResolvedValue(reply('{"messages": ["Hello there."]}'))
    await generateReading1(user(), CONCERN)
    const sentPrompt = create.mock.calls[0][0].messages[0].content
    expect(sentPrompt).toBe(buildReading1Prompt(user(), CONCERN))
  })

  it('English reply passes straight through — no typography/cleanReply transform', async () => {
    create.mockResolvedValue(reply('{"messages": ["Really? Yes: absolutely."]}'))
    const res = await withLocale('en', () => generateReading1(user(), CONCERN))
    expect(res.messages).toEqual(['Really? Yes: absolutely.'])
  })
})

describe('claude.ts prompt building — French session', () => {
  beforeEach(() => create.mockReset())

  it('under withLocale("fr-FR"), the prompt ends with the French output-block', async () => {
    create.mockResolvedValue(reply('{"messages": ["Bonjour."]}'))
    await withLocale('fr-FR', () => generateReading1(user(), CONCERN))
    const sentPrompt = create.mock.calls[0][0].messages[0].content
    const base = buildReading1Prompt(user(), CONCERN)
    const outputBlock = requestLangPack('fr-FR')?.outputBlock
    expect(outputBlock).toBeTruthy()
    expect(sentPrompt).toBe(`${base}\n\n${outputBlock}`)
    expect(sentPrompt.endsWith(outputBlock as string)).toBe(true)
  })

  it('French reply runs cleanReply + applyLocaleTypography (dear dropped, narrow-nbsp before "?")', async () => {
    create.mockResolvedValue(reply('{"messages": ["Ce n\'est pas l\'absence d\'amour, dear. Vraiment?"]}'))
    const res = await withLocale('fr-FR', () => generateReading1(user(), CONCERN))
    expect(res.messages[0]).not.toMatch(/dear/i)
    // narrow no-break space (U+202F) inserted before "?"
    expect(res.messages[0]).toContain(' ?')
  })
})
