// /fb chat-flow B (v1_fb_chat_flow_2026): the scripted lines before the email.
//
// The lander says "Send Evelyn your first name", and A answers it with "It's lovely to
// meet you". B gives the name a reading: the candle bends and smokes when she says it
// (an open loop, closed by the diagnosis right before the pitch), then the name's
// number. No model call, so nothing slows the second step of the chat.
//
// Copy approved by the operator 2026-11-21 (candle + number). Never edit these lines
// while the test runs: arm B must read the same for every woman in it.
import type { Bucket } from '@/types/chat'
import type { FbOpener } from '@shared/fbOpener'
import { t } from '@/lib/i18n'

/** Pythagorean letter values: A=1 … I=9, J=1 … R=9, S=1 … Z=8. */
const VALUE = (c: string) => ((c.charCodeAt(0) - 65) % 9) + 1

/**
 * Her name's number, 1–9: add the letter values, then add the digits until one is
 * left. Accents are stripped first (José → JOSE). null when the name has no A–Z
 * letters at all, so the caller can skip the number lines.
 */
export function nameNumber(name: string): number | null {
  const letters = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
  if (!letters) return null
  let n = letters.split('').reduce((sum, c) => sum + VALUE(c), 0)
  while (n > 9) n = String(n).split('').reduce((sum, d) => sum + Number(d), 0)
  return n
}

// One t() literal per number so the funnel-localize pipeline extracts all nine
// (a lookup of `t(NUMBER_LINE[n])` would not be extractable). Called at render
// time, so each resolves against the visitor's locale.
function numberLine(n: number): string {
  switch (n) {
    case 1: return t("Ones go first. You've always been the one who figures it out alone... even when you wish you didn't have to.")
    case 2: return t('Twos feel everything in a room before anyone speaks. You give people a softness you rarely get back.')
    case 3: return t('Threes light up a room... then go home and wonder why it still feels empty.')
    case 4: return t('Fours are the steady ones. Everyone leans on you. Nobody asks what it costs you to stay standing.')
    case 5: return t('Fives were born restless. You keep reaching for a life that feels like yours... and it keeps slipping out of reach.')
    case 6: return t('Sixes hold everyone else together... and quietly wait for someone to hold them.')
    case 7: return t("Sevens see straight through people. You've always known things you couldn't explain... and kept most of it to yourself.")
    case 8: return t("Eights were built to carry weight. You've worked harder than most for what should have come easier.")
    default: return t("Nines give and give. You've loved people through things that would have broken others... and you're tired.")
  }
}

// ── The opener test (v1_fb_opener_2026, shared/fbOpener.ts) ─────────────────────
// Two challengers to the candle smoke, ENGLISH ONLY: the server hands an opener only to
// an English, non-lane chat-B visitor. So these lines are plain strings, not t(): they
// must never enter the translation catalogs, and French/Spanish keep today's B.
// Opener lines are the operator's (2026-12-09), word for word, except one added line in
// `candles` ("Or is something else weighing on you?") so the four topic buttons under
// it make sense. Never edit them while the test runs.

function numberLines(name: string): string[] {
  const n = nameNumber(name)
  return n ? [`Your name holds a number too. ${name} comes to a ${n}.`, numberLine(n)] : []
}

function openerNameLines(name: string, opener: FbOpener): string[] {
  if (opener === 'name') {
    return [
      `${name}...`,
      'I said your name to the candle. The flame leaned toward me.',
      'And then something odd. Another name came with yours.',
      'Not clearly. Just the first sound of it, soft, like a breath.',
      `Someone is tied to you right now, ${name}. Closer than you think.`,
      ...numberLines(name),
      'Who have you been thinking about, dear?',
      'Or is something else weighing on your heart?',
      'Whatever you share stays between the two of us.',
    ]
  }
  return [
    `${name}...`,
    'I keep two candles lit when I read. Red for the heart. Green for the path ahead.',
    "When I said your name, the green one didn't move.",
    'The red one jumped. Tall, then low, then tall again.',
    'Then it leaned toward the door. Like it was waiting for someone.',
    ...numberLines(name),
    `Tell me, ${name}. Who's on your heart right now?`,
    'Or is something else weighing on you?',
    'Whatever you share stays between the two of us.',
  ]
}

function openerTopicLines(bucket: Bucket, name: string, opener: FbOpener): string[] {
  if (opener === 'name') {
    switch (bucket) {
      case 'love':
        return [`Love. I thought so, ${name}. That name came in close to your heart.`, 'And with it, something sitting over your heart that was never yours to carry.']
      case 'money':
        return [`Money. I didn't expect that, ${name}. But the name came in with it all the same.`, "Something of someone else's is sitting over your money. It was never yours to carry."]
      case 'purpose':
        return [`Your path. The name came in with that too, ${name}.`, "Something of someone else's is sitting over your path. It was never yours to carry."]
      case 'someone':
        return [`Someone's on your mind. I thought so, ${name}.`, "Tell me... what's their first name?"]
    }
  }
  switch (bucket) {
    case 'love':
      return [`Love. The red candle knew before you said a word, ${name}.`, 'Something is sitting over your heart that was never yours to carry.']
    case 'money':
      return [`Money. So that's why the green one wouldn't move, ${name}.`, 'Something is sitting over your money that was never yours to carry.']
    case 'purpose':
      return [`Your path. So that's why the green one wouldn't move, ${name}.`, 'Something is sitting over your path that was never yours to carry.']
    case 'someone':
      return [`Someone's on your mind. That's who the red candle was leaning toward, ${name}.`, "Tell me... what's their first name?"]
  }
}

/**
 * After she types the person's first name ("Someone specific"), before the email ask,
 * in the two opener arms (control keeps today's lines in the hook). `name` pays off
 * "the first sound of it": soft, like a breath, fits almost any name, so Evelyn
 * confirms it flat. The "tangled" line moves here from the topic step.
 */
export function fbBPersonLines(personName: string, opener: FbOpener): string[] {
  return [
    `${personName}...`,
    opener === 'name' ? "Yes. That's the sound I heard." : 'The moment you typed that name, the red flame stood straight up.',
    'Their energy is tangled with yours... and so is something else.',
  ]
}

/** Replaces A's "It's lovely to meet you, {name}." through the topic question. */
export function fbBNameLines(name: string, opener?: FbOpener): string[] {
  if (opener) return openerNameLines(name, opener)
  const n = nameNumber(name)
  return [
    t('{name}...', { name }),
    t('I said your name out loud just now, and the candle beside me bent. Hard to one side.'),
    t('Like someone had opened a door. But every window in this room is shut.'),
    t('Then it gave off a thin line of black smoke.'),
    t("I've sat with candles for over forty years, dear. I know what that means."),
    ...(n ? [t('Your name carries a number too. {name} comes to a {number}.', { name, number: n }), numberLine(n)] : []),
    t('Everything we discuss stays between us... our secret.'),
    t("Now, what's weighing on your heart today?"),
  ]
}

/** Replaces A's per-topic lines ("warmth… flicker of shadow" and the rest). */
export function fbBTopicLines(bucket: Bucket, name: string, opener?: FbOpener): string[] {
  if (opener) return openerTopicLines(bucket, name, opener)
  switch (bucket) {
    case 'love':
      return [t("Love. That's where the smoke was pulling, {name}.", { name }), t('Something is sitting over your heart that was never yours to carry.')]
    case 'money':
      return [t("Money. That's where the smoke was pulling, {name}.", { name }), t('Something is sitting over your money that was never yours to carry.')]
    case 'purpose':
      return [t("Your path. That's where the smoke was pulling, {name}.", { name }), t('Something is sitting over your path that was never yours to carry.')]
    case 'someone':
      return [
        t("Someone's on your mind. That's where the smoke was pulling, {name}.", { name }),
        t('Their energy is tangled with yours... and so is something else.'),
        t("Tell me... what's their first name?"),
      ]
  }
}
