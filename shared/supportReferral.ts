// Did Evelyn just point her to outside help, or step out of the reading?
//
// When she does that in the diagnosis, the scripted $35 pitch must not follow in the same
// breath. It did in 14 live /fb-tarot chats between 2026-11-20 and 2026-12-26, one of them
// a woman who had just said she is terminally ill. English wording, plus the numbers and
// addresses that stay the same in every language.

const HELPER = '(?:counsel+ors?|therapists?|hospice|care team|chaplain)'

const SUPPORT_REFERRAL: RegExp[] = [
  /\b988\b|\b741741\b|\b88788\b|reportfraud|ic3\.gov|\/refund\b/i,
  /\b(?:crisis (?:text )?line|lifeline|hotline|helpline|support group|urgent care|emergency room|call 911)\b/i,
  // A plain "see a doctor about that hip" is not a referral, so doctors are left out.
  // "please talk to a therapist you trust", but not "you have been a counselor to everyone"
  new RegExp(`\\b(?:talk|speak|reach out|lean on|turn|see|call|contact|connect)\\b[^.?!]{0,40}\\b${HELPER}\\b`, 'i'),
  new RegExp(`\\b${HELPER}\\b[^.?!]{0,60}\\b(?:can|could|may|might|would) (?:\\w+ )?(?:help|support|walk|sit|hold|guide)\\b`, 'i'),
  /\b(?:setting|set|putting|put) (?:the|this|your|my) (?:reading|cards|script) aside\b/i,
  /\bstep(?:ping)? (?:out|outside|away) (?:of|from) the (?:usual )?(?:reading|script|cards)\b/i,
]

export function isSupportReferral(messages: string[]): boolean {
  return messages.some((m) => SUPPORT_REFERRAL.some((re) => re.test(m)))
}
