// /fb chat-flow A/B (v1_fb_chat_flow_2026) — client side.
import type { ChatState } from '@/types/chat'
import { currentLocale } from '@/lib/locale'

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
  const override = new URLSearchParams(window.location.search).get('chatflow')
  if (override === 'a' || override === 'b') return override
  // Only the locales this funnel runs the test on reach the server; everyone else
  // gets flow A, never enrolled or counted. English always enrols. French enrols on
  // /fb ONLY (its own server-side experiment, 20/80 — Joel 2026-12-02); the server
  // picks the French experiment key from the request locale. The home funnel stays
  // English-only. Any other locale still sits out entirely.
  if (!enrolledLocales.includes(currentLocale())) return 'a'
  try {
    const r = await fetch(url)
    if (!r.ok) return 'a'
    const data = await r.json()
    return data?.flow === 'b' ? 'b' : 'a'
  } catch {
    return 'a'
  }
}

export async function fetchAssignedFbChatFlow(lane?: string): Promise<'a' | 'b'> {
  // Pass the belief lane so the server tags the exposure with it (results can then
  // split plain /fb vs each lane). The server re-validates against the registry.
  // English, French and Mexican Spanish enrol on /fb (each in its OWN server-side
  // experiment).
  return fetchChatFlow(
    lane ? `/api/fb/chat-flow?lane=${encodeURIComponent(lane)}` : '/api/fb/chat-flow',
    ['en', 'fr-FR', 'es-US'],
  )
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
