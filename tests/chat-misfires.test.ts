// Three misfires found in live /fb-tarot chats, 2026-12-26 (every sentence below is
// reworded, never a customer's own text):
//   1. "how much he loved me" was read as a price question.
//   2. Adults who mentioned high school were turned away as under 18.
//   3. A support referral (988, a counselor) was followed by the $35 pitch in the same turn.
import { describe, it, expect } from 'vitest'
import { detectIntent } from '../client/src/lib/intent'
import { checkUniversalSafety } from '../server/lib/universalSafety'
import { isSupportReferral } from '../shared/supportReferral'
import { buildSupportTalkPrompt } from '../server/lib/prompts'

describe('price questions', () => {
  it.each([
    'how much he would miss me and how much he loves me',
    'I would tell him how much he means to me',
    'I never knew how much longer I could wait for him to come home',
    'I do not need expensive jewelry, just someone kind',
    'He knows how much money I gave him over the years',
    'how much is he hiding from me',
  ])('is not a price question: %s', (said) => {
    expect(detectIntent(said)).not.toBe('price_question')
  })

  it.each([
    'how much',
    'So how much is it',
    'how much is the reading going to be',
    'how much does it cost',
    'how much do you charge for this',
    'how much will I have to pay',
    'how much for the reading',
    'I would like to know how much you charge for this',
    'How much do charge for this my friend',
    'tell me how much this costs please',
    'what is the price',
    "what's the cost of this",
    'this sounds expensive',
  ])('is still a price question: %s', (said) => {
    expect(detectIntent(said)).toBe('price_question')
  })
})

describe('under-18 check', () => {
  const minor = (said: string) => checkUniversalSafety(said).violationType === 'minor'

  it.each([
    'It started back in high school when he left me',
    'I am with my high school sweetheart after years apart',
    'My first love in high school broke my heart',
    'I reconnected with an old high school friend and he brings out the best in me',
    'We were in high school in 1971 and he found me again this year',
    'I only have a high school education but I worked hard all my life',
    'I am a child of God and whatever His will is, I accept it',
    "I'm a kid at heart, always have been",
    'My daughter is in high school and she misses her father',
  ])('lets an adult through: %s', (said) => {
    expect(minor(said)).toBe(false)
  })

  it.each([
    "I'm in high school",
    'i am still in high school and he ignores me',
    "I'm a high school student",
    "I'm a sophomore in high school",
    'I go to high school with him',
    'I attend middle school',
    'there is a boy at my high school who likes me',
    "we're both in high school right now",
    "I'm a child",
    "I'm a kid",
    "I'm a minor",
    "I'm 16 years old",
    "I'm in 9th grade",
  ])('still stops a minor: %s', (said) => {
    expect(minor(said)).toBe(true)
  })
})

describe('support referral', () => {
  it.each([
    ['988', ["If it's too heavy, 988 is open any time."]],
    ['a counselor who could help', ['A counselor who works with couples facing serious illness could help you both.']],
    ['a grief support group', ['A grief counselor or support group can walk beside you in ways I cannot.']],
    ['talk to someone trained', ['Please reach out to a therapist you trust, dear.']],
    ['a scam warning', ['Please send him nothing more. Report it at reportfraud.ftc.gov.']],
    ['stepping out of the reading', ["I'm stepping out of the reading, because this matters more."]],
    ['setting the reading aside', ["I'm setting the reading aside, because you deserve something more honest right now."]],
    ['urgent care', ['Before any reading, please call your doctor or return to urgent care about this breathing trouble.']],
    ['a domestic violence line', ['The National Domestic Violence Hotline can help. Tell someone you trust.']],
    ['an unpaid order', ['You paid and received nothing. Please see the refund policy at /refund.']],
  ])('is one: %s', (_label, messages) => {
    expect(isSupportReferral(['A first line, dear.', ...messages])).toBe(true)
  })

  it.each([
    ['an ordinary diagnosis', ['What I see is an inherited pattern, passed quietly down your family line.', 'This is why love feels just out of reach.']],
    ['her own job echoed back', ['You have been a counselor to everyone else for so long, dear.']],
    ['grief named without a referral', ['Grief like this often settles in mothers who give everything to their children.']],
    ['setting a burden aside', ['You have been setting your own needs aside for years.']],
    ['an everyday health remark', ['Your pain is real. Please see a doctor about that hip.']],
    ['nothing', []],
  ])('is not one: %s', (_label, messages) => {
    expect(isSupportReferral(messages)).toBe(false)
  })
})

describe('support talk prompt', () => {
  const prompt = buildSupportTalkPrompt(
    { firstName: 'Ann', email: 'a@example.com', bucket: 'love', subBucket: null, personName: null, concern: 'My husband is very ill' } as any,
    ['988 is open any time.'],
    'thank you, I feel so alone with this',
  )
  it('carries what she said and what Evelyn already told her', () => {
    expect(prompt).toContain('My husband is very ill')
    expect(prompt).toContain('thank you, I feel so alone with this')
    expect(prompt).toContain('988 is open any time.')
  })
  it('forbids selling and quotes no price', () => {
    expect(prompt).toMatch(/never (sell|mention)/i)
    expect(prompt).not.toMatch(/\$\d/)
  })
})
