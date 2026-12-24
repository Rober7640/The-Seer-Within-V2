// /fb chat-flow A/B (v1_fb_chat_flow_2026) — client side.
import type { ChatState } from '@/types/chat'
import { currentLocale } from '@/lib/locale'
import { asFbOpener, type FbOpener } from '@shared/fbOpener'

/**
 * Ask the server which chat this /fb visitor gets. The server assigns on the visitor
 * cookie and logs the exposure in the same call, so AWAIT THIS BEFORE THE GREETING:
 * rendering first would record an arm she never saw.
 *
 * Every failure path (draft test, non-OK response, bad body, network error) answers
 * 'a', today's chat.
 *
 * Preview: `?chatflow=b` (or `=a`) forces the arm for a walk-through WITHOUT calling
 * the server, so a preview is never counted in the test.
 */
async function fetchChatFlow(url: string, enrolledLocales: readonly string[] = ['en']): Promise<'a' | 'b'> {
  return (await fetchChatFlowAndOpener(url, enrolledLocales)).flow
}

/**
 * fetchChatFlow plus the /fb opener test (v1_fb_opener_2026). The server answers an
 * `opener` only for an English, non-lane chat-B visitor; anything else (including a
 * forged value) is no opener, i.e. today's candle smoke.
 *
 * Preview: `?opener=name|candles` forces that opener AND flow B without calling the
 * server, so a preview is never counted (in either test). `?chatflow=a|b` alone keeps
 * forcing the flow with no opener, as before.
 */
async function fetchChatFlowAndOpener(
  url: string,
  enrolledLocales: readonly string[] = ['en'],
): Promise<{ flow: 'a' | 'b'; opener?: FbOpener }> {
  const params = new URLSearchParams(window.location.search)
  const forcedOpener = asFbOpener(params.get('opener'))
  if (forcedOpener) return { flow: 'b', opener: forcedOpener }
  const override = params.get('chatflow')
  if (override === 'a' || override === 'b') return { flow: override }
  // Only the locales this funnel runs the test on reach the server; everyone else
  // gets flow A, never enrolled or counted. English always enrols. French enrols on
  // /fb ONLY (its own server-side experiment, 20/80 — Joel 2026-12-02); the server
  // picks the French experiment key from the request locale. The home funnel stays
  // English-only. Any other locale still sits out entirely.
  if (!enrolledLocales.includes(currentLocale())) return { flow: 'a' }
  try {
    const r = await fetch(url)
    if (!r.ok) return { flow: 'a' }
    const data = await r.json()
    if (data?.flow !== 'b') return { flow: 'a' }
    const opener = asFbOpener(data?.opener)
    return opener ? { flow: 'b', opener } : { flow: 'b' }
  } catch {
    return { flow: 'a' }
  }
}

export async function fetchAssignedFbChatFlow(lane?: string): Promise<'a' | 'b'> {
  // Pass the belief lane so the server tags the exposure with it (results can then
  // split plain /fb vs each lane). The server re-validates against the registry.
  // English, French and Mexican Spanish enrol on /fb (each in its OWN server-side
  // experiment). Italian (2026-12-21) has no test of its own: the server falls back to
  // the English key, which is DONE with winner B, so Italian always gets chat B and no
  // exposure is logged. German (2026-12-22) does the same. The opener test stays English-only
  // (fbOpenerEligible).
  return fetchChatFlow(
    lane ? `/api/fb/chat-flow?lane=${encodeURIComponent(lane)}` : '/api/fb/chat-flow',
    ['en', 'fr-FR', 'es-US', 'it-IT', 'de-DE', 'cs-CZ'],
  )
}

/**
 * Plain /fb (no belief lane): the chat flow AND the opener test arm, in one call.
 * Lanes use fetchAssignedFbChatFlow: they keep their own opener and never ask.
 */
export async function fetchAssignedFbChatFlowAndOpener(): Promise<{ flow: 'a' | 'b'; opener?: FbOpener }> {
  return fetchChatFlowAndOpener('/api/fb/chat-flow', ['en', 'fr-FR', 'es-US', 'it-IT', 'de-DE', 'cs-CZ'])
}

/**
 * Same as fetchAssignedFbChatFlow but for the base V1 (home) funnel's own test
 * (v1_home_chat_flow_2026). No lane — the base funnel has no belief lanes. Honors the
 * same `?chatflow=b|a` preview override (never logged, never counted).
 */
export async function fetchAssignedHomeChatFlow(): Promise<'a' | 'b'> {
  return fetchChatFlow('/api/home/chat-flow')
}

/** Evelyn's own messages so far, so each B step can be told never to repeat a line. */
export function fbBEarlier(chat: ChatState): string[] {
  return chat.messages
    .filter((m) => m.type === 'bot' && typeof m.content === 'string')
    .map((m) => m.content)
    .slice(-40)
}
