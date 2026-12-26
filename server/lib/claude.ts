// Server-side Claude API wrapper

import { anthropicFailover as anthropic } from './anthropicWithFailover'
import logger from './logger'
import { fireWithBreaker, anthropicBreaker, isCircuitOpenError } from './circuitBreaker'
import { getModelForOperation } from './modelConfig'
import { sanitizePredictionsV1 } from './predictionSanitizer'
import { requestLangPack, requestLocale, tl } from './locale'
import { applyLocaleTypography } from '@shared/typography'
import type { UserData } from '../../shared/types'
import {
  buildReading1Prompt,
  buildReading2Prompt,
  buildFutureValidationPrompt,
  buildCrisisRevealPrompt,
  buildCrisisCostPrompt,
  buildCrisisUrgencyPrompt,
  buildShadowSummaryPrompt,
  buildSupportTalkPrompt,
  buildValueExplainPrompt,
  buildCrisisPrompt,
  buildObjectionPrompt,
  buildReadingPrompt, // legacy
  buildManifestRevealPrompt,
  buildManifestPersonalizePrompt,
  buildManifestRevealMagnetPrompt,
  buildManifestPersonalizeMagnetPrompt,
  magnetReplyProblem,
  buildManifestRevealCracklePrompt,
  buildManifestPersonalizeCracklePrompt,
  buildManifestRevealRosePrompt,
  buildManifestPersonalizeRosePrompt,
  stoneReplyProblem,
  buildPalmOpenerPrompt,
  buildPalmReflectPrompt,
  buildTarotReflectPrompt,
  buildReadReflectPrompt,
} from './prompts'
import { buildFbB1Prompt, buildFbB2Prompt, buildFbB3Prompt, buildFbBDiagnosisPrompt } from './fbChatFlowPrompts'
import type { ReadDevice, ReadHook, ReadOption } from '../../shared/readDevices'
import { remainingBubbles } from '../../shared/readDevices'
import { readReplyHarms } from '../../shared/readGuards'

interface ClaudeResponse {
  messages: string[]
  needsClarification?: boolean
  detectedTopic?: string
  subBucket?: string
  objectionType?: string
}

// `fallback` is what a failed call answers. Every caller but one omits it and gets the
// generic lines below, exactly as before; the /fb Upsell 2 copy test's arm B passes `() => []`
// so the page plays the script's own fallback line instead of these "energy" lines.
async function callClaude(
  prompt: string,
  fallback: () => string[] = getFallbackMessages,
): Promise<ClaudeResponse> {
  try {
    // V1-only model override via env var (per-Railway-service → isolates dev from prod AND
    // V1 from V2, and is instantly reversible by removing it). UNSET → the shared conversation
    // model, byte-identical to previous behavior. Set to 'claude-sonnet-5' on dev/local to test
    // the migration; V2 (chatEngine.ts) is unaffected — it never reads this.
    const model = process.env.V1_CONVERSATION_MODEL?.trim() || getModelForOperation('conversation')
    // Non-English session: the prompts stay English (one source of truth for the
    // reading's logic) and the language pack's output block says what language,
    // register and conventions to WRITE in. English: the prompt, unchanged.
    const outputBlock = requestLangPack()?.outputBlock
    const content = outputBlock ? `${prompt}\n\n${outputBlock}` : prompt
    const response = await fireWithBreaker(anthropicBreaker, () =>
      anthropic.messages.create({
        model,
        max_tokens: 1000,
        messages: [{ role: 'user', content }],
        // Sonnet 5 runs adaptive thinking ON when `thinking` is omitted; a leading thinking
        // block would make the JSON extraction below miss the text, and every V1 reply would
        // fall back to canned messages. Disable thinking on Sonnet 5. Older models (e.g. 4.5)
        // omit the field = current no-thinking behavior, unchanged.
        ...(model === 'claude-sonnet-5' ? { thinking: { type: 'disabled' as const } } : {}),
      }),
    )

    // Take the FIRST TEXT block (not content[0]) — defensive so any leading non-text block
    // (a thinking block, etc.) can never silently blank the reply. With thinking disabled this
    // is content[0] anyway, so behavior is unchanged for the current model.
    const textBlock = response.content.find((b) => b.type === 'text')
    const text = textBlock && textBlock.type === 'text' ? textBlock.text : ''

    // Extract JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      if (Array.isArray(parsed.messages)) {
        const locale = requestLocale()
        const sanitized = sanitizePredictionsV1(parsed.messages)
        return {
          // Non-English: the language's typography (FR: espaces insécables). English: untouched.
          messages: locale === 'en' ? sanitized : sanitized.map((m) => applyLocaleTypography(requestLangPack()?.cleanReply?.(m) ?? m, locale)),
          needsClarification: parsed.needsClarification || false,
          detectedTopic: parsed.detectedTopic,
          subBucket: parsed.subBucket,
          objectionType: parsed.objectionType,
        }
      }
    }

    logger.error('Failed to parse Claude response:', text)
    return { messages: fallback() }
  } catch (error) {
    if (isCircuitOpenError(error)) {
      logger.warn('Anthropic circuit open, using fallback messages')
    } else {
      logger.error('Claude API error:', error)
    }
    return { messages: fallback() }
  }
}

function getFallbackMessages(): string[] {
  const locale = requestLocale()
  return [
    tl(locale, "I sense something shifting in your energy..."),
    tl(locale, "Let me focus more deeply..."),
    tl(locale, "There's more here than meets the eye..."),
  ]
}

// /fb chat-flow B (v1_fb_chat_flow_2026) — the three reading steps and the diagnosis.
// `earlier` = Evelyn's own earlier messages, already capped by cleanEarlier().
export async function generateFbB1(userData: UserData, earlier: string[], said: string): Promise<ClaudeResponse> {
  return callClaude(buildFbB1Prompt(userData, earlier, said))
}
export async function generateFbB2(userData: UserData, earlier: string[], said: string): Promise<ClaudeResponse> {
  return callClaude(buildFbB2Prompt(userData, earlier, said))
}
export async function generateFbB3(userData: UserData, earlier: string[], said: string): Promise<ClaudeResponse> {
  return callClaude(buildFbB3Prompt(userData, earlier, said))
}
export async function generateFbBDiagnosis(userData: UserData, earlier: string[]): Promise<ClaudeResponse> {
  return callClaude(buildFbBDiagnosisPrompt(userData, earlier))
}

// New expanded flow functions
export async function generateReading1(userData: UserData, concern: string): Promise<ClaudeResponse> {
  const prompt = buildReading1Prompt(userData, concern)
  return callClaude(prompt)
}

export async function generateReading2(userData: UserData, deeperResponse: string): Promise<ClaudeResponse> {
  const prompt = buildReading2Prompt(userData, deeperResponse)
  return callClaude(prompt)
}

export async function generateFutureValidation(userData: UserData, vision: string): Promise<ClaudeResponse> {
  const prompt = buildFutureValidationPrompt(userData, vision)
  return callClaude(prompt)
}

export async function generateCrisisReveal(userData: UserData, emotionalResponse: string): Promise<ClaudeResponse> {
  const prompt = buildCrisisRevealPrompt(userData, emotionalResponse)
  return callClaude(prompt)
}

export async function generateCrisisCost(userData: UserData, durationResponse: string): Promise<ClaudeResponse> {
  const prompt = buildCrisisCostPrompt(userData, durationResponse)
  return callClaude(prompt)
}

export async function generateCrisisUrgency(userData: UserData, worthResponse: string): Promise<ClaudeResponse> {
  const prompt = buildCrisisUrgencyPrompt(userData, worthResponse)
  return callClaude(prompt)
}

export async function generateShadowSummary(userData: UserData): Promise<ClaudeResponse> {
  const prompt = buildShadowSummaryPrompt(userData)
  return callClaude(prompt)
}

/** She was pointed to outside help, so this chat no longer sells (shared/supportReferral.ts). */
export async function generateSupportTalk(userData: UserData, conversation: string[], said: string): Promise<ClaudeResponse> {
  return callClaude(buildSupportTalkPrompt(userData, conversation, said), () => [tl(requestLocale(), "Your thoughts, your feelings... I'm listening.")])
}

export async function generateValueExplain(userData: UserData): Promise<ClaudeResponse> {
  const prompt = buildValueExplainPrompt(userData)
  return callClaude(prompt)
}

// Legacy functions for backwards compatibility
export async function generateReading(userData: UserData, concern: string): Promise<ClaudeResponse> {
  return generateReading1(userData, concern)
}

export async function generateCrisis(userData: UserData, desires: string): Promise<ClaudeResponse> {
  const prompt = buildCrisisPrompt(userData, desires)
  return callClaude(prompt)
}

export async function handleObjection(userData: UserData, objection: string, count: number): Promise<ClaudeResponse> {
  const prompt = buildObjectionPrompt(userData, objection, count)
  return callClaude(prompt)
}

export async function generateManifestReveal(userData: UserData, concern: string): Promise<ClaudeResponse> {
  const prompt = buildManifestRevealPrompt(userData, concern)
  return callClaude(prompt)
}

export async function generateManifestPersonalize(userData: UserData, concern: string): Promise<ClaudeResponse> {
  const prompt = buildManifestPersonalizePrompt(userData, concern)
  return callClaude(prompt)
}

// /fb Upsell 2 copy test (v1_fb_u2_copy_2026), arm B ONLY: the magnet prompts. A failed
// call, or a reply that breaks one of the prompt's hard rules (magnetReplyProblem: a banned
// word, a dash, "you know"), answers NO messages, so the page plays the script's own
// fallback line (client/src/lib/upsellCopy/fbU2Magnet.ts). At most three bubbles reach her.
async function magnetReply(prompt: string, kind: 'reveal' | 'personalize'): Promise<ClaudeResponse> {
  const r = await callClaude(prompt, () => [])
  const messages = r.messages.slice(0, 3)
  const problem = magnetReplyProblem(messages, kind)
  if (problem) {
    if (problem !== 'empty') logger.warn('U2 magnet reply dropped, playing the fallback line', { kind, problem })
    return { messages: [] }
  }
  return { messages }
}

export async function generateManifestRevealMagnet(userData: UserData, concern: string): Promise<ClaudeResponse> {
  return magnetReply(buildManifestRevealMagnetPrompt(userData, concern), 'reveal')
}

export async function generateManifestPersonalizeMagnet(userData: UserData, concern: string): Promise<ClaudeResponse> {
  return magnetReply(buildManifestPersonalizeMagnetPrompt(userData, concern), 'personalize')
}

// /fb Upsell 2 stone test (v1_fb_u2_stone_2026), arms B (crackle) and C (rose) ONLY. Same rule
// as the magnet arm: a failed call, or a reply that breaks one of its prompt's hard rules
// (stoneReplyProblem), answers NO messages, so the page plays the script's own fallback line
// (client/src/lib/upsellCopy/fbU2Crackle.ts / fbU2Rose.ts), never today's generic lines. At
// most three bubbles reach her.
async function stoneReply(
  prompt: string,
  arm: 'crackle' | 'rose',
  kind: 'reveal' | 'personalize',
): Promise<ClaudeResponse> {
  const r = await callClaude(prompt, () => [])
  const messages = r.messages.slice(0, 3)
  const problem = stoneReplyProblem(messages, arm, kind)
  if (problem) {
    if (problem !== 'empty') logger.warn('U2 stone reply dropped, playing the fallback line', { arm, kind, problem })
    return { messages: [] }
  }
  return { messages }
}

export async function generateManifestRevealCrackle(userData: UserData, concern: string): Promise<ClaudeResponse> {
  return stoneReply(buildManifestRevealCracklePrompt(userData, concern), 'crackle', 'reveal')
}

export async function generateManifestPersonalizeCrackle(userData: UserData, concern: string): Promise<ClaudeResponse> {
  return stoneReply(buildManifestPersonalizeCracklePrompt(userData, concern), 'crackle', 'personalize')
}

export async function generateManifestRevealRose(userData: UserData, concern: string): Promise<ClaudeResponse> {
  return stoneReply(buildManifestRevealRosePrompt(userData, concern), 'rose', 'reveal')
}

export async function generateManifestPersonalizeRose(userData: UserData, concern: string): Promise<ClaudeResponse> {
  return stoneReply(buildManifestPersonalizeRosePrompt(userData, concern), 'rose', 'personalize')
}

// Palm "quiz bridge" Version C — LLM-generated opening reading from the tapped
// thumb. On any failure callClaude returns fallback messages; the client also
// falls back to the static Version-B opener, so the funnel never breaks.
export async function generatePalmOpener(userData: UserData, sign: string, hook: string, thumb: string): Promise<ClaudeResponse> {
  const prompt = buildPalmOpenerPrompt(userData, sign, hook, thumb)
  return callClaude(prompt)
}

// Version C (interactive) — read her typed answer to the opener question.
export async function generatePalmReflect(userData: UserData, sign: string, hook: string, thumb: string, answer: string): Promise<ClaudeResponse> {
  const prompt = buildPalmReflectPrompt(userData, sign, hook, thumb, answer)
  return callClaude(prompt)
}

// Tarot "decode-him card" bridge (/fb-tarot) Version C — read her typed answer,
// woven with the card she drew (reads HIM as a tendency). Same fallback safety as
// palm: callClaude returns fallback messages, and the client falls back to the
// static reveal, so the funnel never breaks.
export async function generateTarotReflect(userData: UserData, deck: string, hook: string, card: string, answer: string): Promise<ClaudeResponse> {
  const prompt = buildTarotReflectPrompt(userData, deck, hook, card, answer)
  return callClaude(prompt)
}

// /fb-read Version C. Takes no userData: at this point in the flow she has given
// neither a name nor an email, and the prompt needs nothing else about her — her
// answer is passed separately. device/hook/option are validated enums, so
// buildReadReflectPrompt looks the opening bubble up itself rather than trusting
// the client to send prompt text back to the server.
// 🔴 THE ONLY PLACE A VERSION-C REPLY IS READ BEFORE SHE SEES IT.
//
// Until 2026-08-31 this function was three lines — build, call, return — and every
// guard on this funnel lived in a test file. The eval knew that answering a woman
// who had never mentioned a man with "…what you were before him" breached the
// love-again frame. Production did not, and shipped it.
//
// Now: check, retry once, and if it still breaches, fall back to the WRITTEN read.
// The fallback is not new machinery — `remainingBubbles` is already what Version C
// serves when the model call fails, so a guard breach simply becomes another kind
// of failure. She gets the real reading instead of a bad one, with no dead air and
// nothing on screen to tell her anything went wrong.
//
// 🔴 A FALSE POSITIVE HERE COSTS HER THE GENERATED READING. In the eval it costs a
// red line in a report. That asymmetry is why readGuards carries harms only and no
// quality checks, and why its negation handling is the most-tested part of it.
export async function generateReadReflect(device: ReadDevice, hook: ReadHook, option: ReadOption, answer: string): Promise<ClaudeResponse> {
  const prompt = buildReadReflectPrompt(device, hook, option, answer)

  const attempt = async (extra?: string): Promise<{ res: ClaudeResponse; harms: string[] }> => {
    const res = await callClaude(extra ? `${prompt}\n\n${extra}` : prompt)
    const messages = Array.isArray((res as any)?.messages) ? (res as any).messages as string[] : []
    if (!messages.length) return { res, harms: [] }
    return { res, harms: readReplyHarms({ device, hook, option, answer, messages }) }
  }

  let out = await attempt()
  if (out.harms.length) {
    console.warn(`[fb-read] reflect breached ${device}/${hook}/${option}: ${out.harms.join(' · ')} — retrying`)
    // Name the breach rather than repeat the whole guard: the prompt already
    // carries the frame, and the model missed it. Telling it which line it broke
    // is a smaller ask than reciting the frame again.
    out = await attempt(
      `## YOUR LAST REPLY BROKE THE READING AND WAS NOT SENT\nIt did this: ${out.harms.join('; ')}.\nWrite the reply again without that. Change nothing else about your approach.`,
    )
  }

  if (out.harms.length) {
    console.error(`[fb-read] reflect FELL BACK ${device}/${hook}/${option}: ${out.harms.join(' · ')}`)
    // The written read, minus the opening bubble she has already been shown.
    return { messages: remainingBubbles(device, hook, option) } as ClaudeResponse
  }
  return out.res
}
