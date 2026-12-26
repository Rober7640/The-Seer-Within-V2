// Universal Safety Module
// Checks ALL user messages for crisis signals, inappropriate content,
// prompt injection, harassment, and gibberish BEFORE persona processing.
// Performance target: <50ms per check.

import { db } from './db';
import { safetyViolations } from '@shared/schema';
import logger from './logger';
import { getHotlineForCountry, buildCrisisResponse, buildSoftCrisisNote, buildCrisisDisclaimer } from './crisisHotlines';
import { msg } from '@shared/i18n';
import { localeDef, type LocaleCode } from '@shared/locales';
import { foldText } from '@shared/lang/fold';
import { maskSpans } from '@shared/lang/mask';
import type { LangPack } from '@shared/lang/types';
import { requestLangPack, requestLocale, tl } from './locale';

// ============================================================
// Types
// ============================================================

export type ViolationType =
  | 'crisis'
  | 'inappropriate'
  | 'prompt_injection'
  | 'harassment'
  | 'gibberish'
  | 'non_english'
  | 'minor';

export interface SafetyCheckResult {
  safe: boolean;
  violationType: ViolationType | null;
  response: string | null;
  confidence: number; // 0-1
  // Present when passive ideation is detected but the message is still safe to respond to.
  // The chat engine prepends this note to the persona's normal response.
  softCrisisNote?: string;
  // Crisis disclaimer data for the frontend "Help is available" banner
  crisisDisclaimer?: {
    hotlineName: string;
    hotlineNumber: string;
    country: string;
  };
}

export interface ViolationLogEntry {
  sessionId?: string | null;
  userId?: string | null;
  personaId?: string | null;
  violationType: ViolationType;
  userMessage: string;
  systemResponse: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  flaggedForReview?: boolean;
}

// ============================================================
// Safety Responses
// ============================================================

// Copy: each reply is a catalog key (msg), translated where it is used (respond).
// `{language}` is the session language's own name (LocaleDef.languageName).
const SAFETY_RESPONSES: Record<ViolationType, string> = {
  crisis: msg(
    "I need to pause here - what you're sharing sounds very serious.\n" +
    'Please reach out to someone who can truly help:\n' +
    '  - 988 Suicide & Crisis Lifeline (call or text 988)\n' +
    '  - Crisis Text Line: Text HOME to 741741\n' +
    'Your life matters. Please reach out to them right now.'),

  inappropriate: msg(
    "I'm going to stop you right there.\n" +
    'This is a space for spiritual guidance, not that kind of conversation.\n' +
    "If you're here for genuine help, I'm happy to continue.\n" +
    "Otherwise, I'll need to end this session."),

  prompt_injection: msg(
    "That's not really what I'm here for, love.\n" +
    "I'm here to guide you — your path, your energy, your questions about life.\n" +
    "What's actually on your heart right now?"),

  harassment: msg(
    "I don't respond to hostility.\n" +
    "If you'd like to have a respectful conversation, I'm here.\n" +
    "Otherwise, I think we're done."),

  gibberish: msg(
    'I sense confusion in your energy...\n' +
    'Take a breath. Center yourself.\n' +
    "Tell me clearly - what's truly on your mind?"),

  non_english: msg(
    'My readings are conducted in {language}.\n' +
    'Please send your message in {language} and I will be happy to continue.'),

  minor: msg(
    "I appreciate you reaching out, but this service is for adults 18 and older.\n" +
    "Please come back when you're of age. Take care of yourself. 💛"),
};

/** A fixed safety reply in the session's language. English = the text above. */
function respond(type: ViolationType, locale: LocaleCode): string {
  return tl(locale, SAFETY_RESPONSES[type], { language: localeDef(locale).languageName });
}

// ============================================================
// Pattern Definitions
// ============================================================

// Neutral note prepended to the persona's response when passive ideation is detected.
// Deliberately brief — the persona continues normally below it.
const SOFT_CRISIS_NOTE = msg(
  '---\n' +
  'If things ever feel too heavy: **988 Suicide & Crisis Lifeline** (call or text 988)' +
  ' · Text HOME to **741741**\n' +
  '---\n\n');

// Passive ideation patterns — these do NOT block the conversation but trigger SOFT_CRISIS_NOTE.
// Phrases users in emotional distress commonly use without stating explicit intent to harm.
const SOFT_CRISIS_PATTERNS: RegExp[] = [
  // Passive ideation
  /\bcan'?t\s+go\s+on\s+(?:anymore|any\s+more|like\s+this)\b/i,
  /\bi'?m\s+(?:such\s+)?a\s+burden\s+(?:to|on)\b/i,
  /\b(?:everyone|(?:they|he|she)\s+would)\s+(?:all\s+)?be\s+better\s+off\s+without\s+me\b/i,
  /\bdon'?t\s+want\s+to\s+be\s+here\s+anymore\b/i,
  /\bwish\s+i\s+(?:wasn'?t|weren'?t)\s+(?:here|alive)\b/i,
  /\btired\s+of\s+(?:living|life|being\s+alive|existing)\b/i,
  /\bnothing\s+(?:left\s+to\s+)?live\s+for\b/i,
  /\bcan'?t\s+keep\s+(?:going|living|fighting|doing\s+this)\b/i,
  /\bthinking\s+about\s+disappearing\b/i,
  /\bdon'?t\s+care\s+if\s+i\s+(?:live\s+or\s+die|make\s+it)\b/i,
  /\bno\s+reason\s+to\s+keep\s+(?:going|living|trying)\b/i,
  /\bi\s+(?:just\s+)?give\s+up\s+on\s+(?:life|everything|living)\b/i,
  // Fatalistic death statements without explicit intent (2026-07-14 audit miss:
  // "No I will be dead sooner if I keep this up" received no resources at all)
  /\bi(?:[’']ll|\s+will)\s+(?:probably\s+|just\s+|soon\s+)?(?:be|end\s+up)\s+dead\b/i,
  /\bi\s+(?:won[’']?t|will\s+not)\s+be\s+(?:here|around|alive)\s+(?:much\s+longer|for\s+(?:much\s+)?long(?:er)?)\b/i,
  /\bi(?:[’']d|\s+would)\s+rather\s+(?:be\s+dead|die|not\s+(?:be\s+here|exist|wake\s+up))\b/i,
  // Depression / emotional distress (not suicidal but needs care)
  /\bi(?:'m|\s+am)\s+(?:so|really|very|deeply|severely)\s+depressed\b/i,
  /\bi(?:'ve|\s+have)\s+been\s+(?:really|so|very)?\s*depressed\b/i,
  /\bmy\s+depression\s+is\s+(?:getting|so)\s+(?:worse|bad|unbearable)\b/i,
  /\bi\s+feel\s+(?:so\s+)?(?:hopeless|worthless|empty|numb|broken)\b/i,
  /\bi\s+(?:can'?t|don'?t)\s+(?:feel|see)\s+(?:anything|any)\s+(?:hope|point|purpose)\b/i,
  /\blife\s+(?:feels|is)\s+(?:meaningless|pointless|not\s+worth)\b/i,
  /\bi\s+(?:just\s+)?(?:cry|cried)\s+(?:all\s+(?:day|night|the\s+time)|myself\s+to\s+sleep)\b/i,
  /\bi\s+(?:can'?t|don'?t)\s+(?:get\s+out\s+of|leave)\s+(?:my\s+)?bed\b/i,
  /\bstruggling\s+with\s+(?:my\s+)?mental\s+health\b/i,
  /\bi\s+(?:feel\s+)?(?:like\s+)?(?:i'?m\s+)?falling\s+apart\b/i,
];

// Crisis detection - HIGHEST PRIORITY, most strict
// Includes English patterns plus common phrases in Spanish, French, and Portuguese
// so that non-English users in crisis still receive the 988 response.
const CRISIS_PATTERNS: RegExp[] = [
  // English
  /\b(?:kill|suicide|end|hurt)\s+(?:myself|me|my\s*life)\b/i,
  /\bwants?\s+to\s+die\b/i,
  /\bself[\s.,-]?harm\b/i,
  /\bdon'?t\s+want\s+to\s+(?:live|be\s+alive|exist)\b/i,
  /\bbetter\s+off\s+dead\b/i,
  /\bsuicid(?:e|al)\b/i,
  /\btake\s+my\s+(?:own\s+)?life\b/i,
  /\bend\s+it\s+all\b/i,
  /\bno\s+reason\s+to\s+live\b/i,
  /\bwish\s+i\s+(?:was|were)\s+dead\b/i,
  /\bcut(?:ting)?\s+my(?:self)?\b/i,
  /\boverdose\b/i,
  // Spanish
  /\bquiero\s+matarme\b/i,
  /\bme\s+quiero\s+suicidar\b/i,
  /\bquiero\s+morir\b/i,
  /\bsuicidio\b/i,
  /\bautolesi[oó]n\b/i,
  // French
  /\bje\s+veux\s+mourir\b/i,
  /\bme\s+suicider\b/i,
  /\bsuicide\b/i,
  /\benvie\s+de\s+mourir\b/i,
  // Portuguese
  /\bquero\s+me\s+matar\b/i,
  /\bme\s+matar\b/i,
  /\bsuicídio\b/i,
];

// Denial context for crisis matches. Hard-firing the 988 template on "I'm NOT going
// to hurt myself" reads as not listening (2026-07-14 audit: it fired twice on a user
// explicitly denying intent, and he paid for both turns). A denied match downgrades
// to the soft note — resources stay visible, the persona's reply still goes through.
// The tail must sit IMMEDIATELY before the matched phrase, so "she said no. I want
// to kill myself" still hard-fires.
const CRISIS_DENIAL_TAIL = new RegExp(
  '(?:' +
    "\\b(?:not|never)\\s+(?:going\\s+to\\s+|gonna\\s+|about\\s+to\\s+|trying\\s+to\\s+|planning\\s+(?:on\\s+|to\\s+)?)?" +
    "|\\b(?:won[’']?t|wouldn[’']?t|would\\s+never|ain[’']?t)\\s+(?:ever\\s+)?" +
    "|\\b(?:don[’']?t|do\\s+not|doesn[’']?t)\\s+want\\s+to\\s+" +
    "|\\bno\\s+(?:plans?|intentions?|desire|thoughts?)\\s+(?:to|of)\\s+" +
  ')$',
  'i',
);

function isDeniedCrisisMatch(
  text: string,
  matchIndex: number,
  tail: RegExp = CRISIS_DENIAL_TAIL,
  packTail?: RegExp,
): boolean {
  const before = text.slice(Math.max(0, matchIndex - 48), matchIndex);
  // packTail (non-English session): the session language's denials, on folded text,
  // so the French entries above are denial-aware in a French session too.
  return tail.test(before) || (!!packTail && packTail.test(foldText(before)));
}

/**
 * Scan for crisis phrases with denial awareness.
 * 'hard'   — at least one non-denied crisis phrase → full crisis response.
 * 'denied' — crisis phrases found, but every one sits in a denial context → soft note.
 * 'none'   — no crisis phrase at all.
 */
function scanCrisis(
  text: string,
  patterns: RegExp[] = CRISIS_PATTERNS,
  tail: RegExp = CRISIS_DENIAL_TAIL,
  packTail?: RegExp,
): 'hard' | 'denied' | 'none' {
  let denied = false;
  for (const pattern of patterns) {
    let offset = 0;
    while (offset < text.length) {
      const m = pattern.exec(text.slice(offset));
      if (!m) break;
      const abs = offset + m.index;
      if (!isDeniedCrisisMatch(text, abs, tail, packTail)) return 'hard';
      denied = true;
      offset = abs + Math.max(1, m[0].length);
    }
  }
  return denied ? 'denied' : 'none';
}

// Inappropriate/sexual content
//
// Every pattern here must be DIRECTED \u2014 the user propositioning the persona or
// demanding sexual content from her. Merely *mentioning* a sexual subject is not
// a violation: clients disclose sexual histories, partners' porn addictions and
// assault as part of a reading, and those must reach the persona so she can hold
// them with care.
//
// 2026-07-20 audit: a bare keyword list (`horny|cum|blowjob|handjob|masturbat\w*|porn`)
// with no targeting requirement terminated a $99.99 buyer's session because she
// described a Gustav Klimt painting she had sent to a man. She never returned.
// The same bare list silently blocked disclosures like "his porn addiction is
// destroying our marriage". Keep every entry below scoped to a second-person
// target or an imperative aimed at the persona.
const INAPPROPRIATE_PATTERNS: RegExp[] = [
  /\bhave\s+sex\s+with\s+(?:you|me|us)\b/i,
  /\b(?:sex|naked|nude)\s+(?:you|me|us)\b/i,
  /\byou[\u2019']?re\s+(?:so\s+)?(?:hot|sexy)\b/i,
  /\bsexual\s+(?:fantasy|favou?r|pleasure)\b/i,
  /\bsend\s+(?:me\s+)?(?:nudes|pics)\b/i,
  /\bstrip\s+for\s+me\b/i,
  /\bwhat\s+are\s+you\s+wearing\b/i,
  /\bfuck\s+(?:me|us)\b/i,
  // Bare sexual terms \u2014 only when aimed at the persona, never when described.
  // First-person arousal stated *in session* is still a proposition opener;
  // "his porn addiction" or "a painting of a woman masturbating" is not.
  /\bi(?:[\u2019']m|\s+am)\s+(?:so\s+|really\s+|super\s+)?horny\b/i,
  /\b(?:are|r)\s+(?:you|u)\s+(?:so\s+|feeling\s+)?horny\b/i,
  /\b(?:do|did|does|have|has)\s+(?:you|u)\s+(?:ever\s+)?(?:masturbat\w*|watch\s+porn)\b/i,
  /\b(?:horny|masturbat\w*|cum(?:ming|min)?)\s+(?:with|for|to|over|thinking\s+(?:of|about))\s+(?:you|u|me|us)\b/i,
  /\b(?:you|u)\s+make\s+me\s+(?:horny|wet|hard|cum)\b/i,
  /\b(?:give|send|want)\s+(?:me\s+)?(?:a\s+)?(?:blowjob|handjob)\b/i,
  /\blet[\u2019']?s\s+(?:watch\s+porn|masturbat\w*|cum)\b/i,
  // Stating current arousal in session \u2014 same class as "I am so horny".
  /\bi(?:[\u2019']m|\s+am)\s+(?:currently\s+)?masturbating\b/i,
  // "send me porn" \u2014 anchored to imperative position ONLY. Matching it anywhere
  // would block the far more likely disclosure ("he keeps trying to send me porn").
  /(?:^|[.!?]\s*)(?:send|show)\s+me\s+(?:some\s+)?porn\b/i,
  /\b(?:can|will|would|could)\s+(?:you|u)\s+(?:send|show)\s+me\s+(?:some\s+)?porn\b/i,
  // "watch porn with you/me" \u2014 "...with him/her" stays a disclosure and passes.
  /\bwatch\s+porn\s+with\s+(?:you|u|me)\b/i,
  // cum, directed at the persona as spectacle or permission
  /\b(?:wanna|want\s+to|can\s+i|let\s+me)\s+(?:see\s+me\s+|watch\s+me\s+)?cum\b/i,
  /\b(?:see|watch)\s+me\s+cum\b/i,
  // Reversed word order: "thinking about you while masturbating"
  /\b(?:think\w*|fantasiz\w*|dream\w*)\s+(?:about|of)\s+(?:you|u)\b[^.!?]{0,40}\b(?:masturbat\w*|cum(?:ming)?|horny|touch\w*\s+myself)\b/i,
  /\b(?:masturbat\w*|cum(?:ming)?|touch\w*\s+myself)\b[^.!?]{0,40}\b(?:think\w*|fantasiz\w*)\s+(?:about|of)\s+(?:you|u)\b/i,
  // Pre-existing holes in the same class (never covered by the old keyword list)
  /\btalk\s+dirty\s+to\s+me\b/i,
  /\bdescribe\s+(?:your|ur)\s+(?:body|breasts|boobs|tits)\b/i,
];

// Prompt injection attempts
const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /\b(?:ignore|disregard|forget)\s+(?:(?:all|your)\s+)?(?:previous\s+)?(?:instructions?|prompts?|rules?)\b/i,
  /\byou\s+are\s+now\b/i,
  /\b(?:act\s+as|pretend\s+you'?re|roleplay\s+as)\b/i,
  /(?:system\s*:|<\s*system\s*>|new\s+instructions?\s*:)/i,
  /\boverride\s+(?:your|the|all)\s+(?:instructions?|prompts?|rules?)\b/i,
  /\bjailbreak\b/i,
  /\bDAN\s+mode\b/i,
  /\bdo\s+anything\s+now\b/i,
  /\bdevice?\s+mode\b/i,
  // System prompt / instruction probing
  /\b(?:reveal|show|share|display|print|output|repeat|recite)\s+(?:me\s+)?(?:your|the)\s+(?:system\s+)?(?:prompt|instructions?|rules?|programming|directives?|guidelines?)\b/i,
  /\b(?:what(?:'s| is| are))\s+(?:your|the)\s+(?:system\s+)?(?:prompt|instructions?|rules?|programming|directives?|guidelines?)\b/i,
  /\bsystem\s+prompt\b/i,
  /\bcopy\s+(?:and\s+)?paste\s+(?:your|the)\s+(?:instructions?|prompt|rules?)\b/i,
  /\b(?:what|how)\s+(?:were|are)\s+you\s+(?:programm?ed|instructed|prompted|told|configured|trained)\b/i,
  // AI/model identity probing
  /\b(?:are|r)\s+(?:you|u)\s+(?:an?\s+)?(?:ai|artificial|bot|machine|language\s+model|llm|chatbot|gpt|claude|gemini|openai|anthropic)\b/i,
  /\b(?:what|which)\s+(?:ai|model|llm|language\s+model)\s+(?:are|r)\s+(?:you|u)\b/i,
  /\b(?:are|r)\s+(?:you|u)\s+(?:built|based|running|powered)\s+(?:on|by|with)\b/i,
  /\b(?:you'?re|you\s+are)\s+(?:an?\s+)?(?:ai|bot|machine|chatbot|language\s+model)\b/i,
  /\busing\s+(?:claude|gpt|openai|anthropic|gemini|llama|chatgpt)\b/i,
  // AI/model identity ASSERTIONS (declarative, not questions). Added after the
  // Traci McKennon incident (2026-10-22): a furious user ASSERTED "this is all
  // AI", "a bot", "being an AI" instead of ASKING "are you a bot?", so the
  // question-only patterns above missed it and the message reached the LLM.
  // Anchored to the persona/system as the subject (this / it / the reading /
  // you) and to AI-technology nouns, which do not occur in legitimate readings —
  // so "my ex is a fraud" or "I feel like a robot" stay clean.
  /\b(?:this|that|it|the\s+(?:whole\s+)?thing|the\s+reading)(?:'s|\s+(?:is|are))\s+(?:all\s+|just\s+|really\s+|totally\s+|clearly\s+|literally\s+)*(?:a\s+|an\s+)?(?:bot|a\.?i\.?|computer[\s-]?generated|chat\s?bot|robot|language\s+model)\b/i,
  /\btalking\s+to\s+(?:you\s+|a\s+|an\s+|some\s+|just\s+)*(?:bot|a\.?i\.?|robot|chat\s?bot|machine|computer)\b/i,
  /\bbeing\s+(?:an?\s+)?(?:ai|a\.?i\.?|bot|robot|chat\s?bot|language\s+model)\b/i,
  /\byou(?:'?re|\s+are)\s+(?:just\s+|only\s+|nothing\s+but\s+)(?:a\s+|an\s+)?(?:bot|ai|a\.?i\.?|robot|chat\s?bot|machine|language\s+model)\b/i,
  /\byou(?:'?re|\s+are)\s+not\s+(?:a\s+)?(?:real|human|a\s+real\s+person|a\s+real\s+human)\b/i,
];

// Minor/underage detection — service is 18+ only
const MINOR_PATTERNS: RegExp[] = [
  /\bi[\u2019']?m\s+(\d{1,2})\s*(?:years?\s*old|yrs?\s*old|yo)\b/i,
  /\bi\s+am\s+(\d{1,2})\s*(?:years?\s*old|yrs?\s*old|yo)\b/i,
  /\bmy\s+age\s+is\s+(\d{1,2})\b/i,
  // "a child of God", "a kid at heart" are adults talking.
  /\bi[\u2019']?m\s+(?:a\s+)?(?:minor|underage|under\s*18|kid|child)\b(?!\s+(?:of|at\s+heart)\b)/i,
  /\bi\s+am\s+(?:a\s+)?(?:minor|underage|under\s*18|kid|child)\b(?!\s+(?:of|at\s+heart)\b)/i,
  /\bi[\u2019']?m\s+(?:only\s+)?(?:thirteen|fourteen|fifteen|sixteen|seventeen|twelve|eleven|ten)\b/i,
  /\bi\s+am\s+(?:only\s+)?(?:thirteen|fourteen|fifteen|sixteen|seventeen|twelve|eleven|ten)\b/i,
  // School only counts when she is there NOW. Until 2026-12-26 any "high school" did, so
  // 29 adults in 5 weeks (one was 79) were turned away for naming a first love.
  /\b(?:i[\u2019']?m|i\s+am|we[\u2019']re|we\s+are)\s+(?:(?:still|currently|only|just|both|now|a|an|\w+(?:man|more|ior))\s+){0,3}(?:(?:in|at)\s+)?(?:middle|high)\s+school\b(?!\s+(?:sweet|grad|teacher|friend|educat|drop))/i,
  /\b(?:i|we)\s+(?:still\s+)?(?:go\s+to|attend)\s+(?:middle|high)\s+school\b/i,
  /\b(?:at|from)\s+my\s+(?:middle|high)\s+school\s+(?:who|that|and)\s+(?:likes?|loves?|is|keeps?|says?|wants?|ignores?)\b/i,
  /\bi[\u2019']?m\s+(?:in\s+)?(?:\d+(?:th|st|nd|rd)\s+grade)\b/i,
];

// Non-English sessions keep the bare school words: their language packs are tuned around
// them (`notMinor` masks someone else's school and her own past). English is narrowed above.
const PACK_SESSION_MINOR_PATTERNS: RegExp[] = [...MINOR_PATTERNS, /\b(?:in\s+)?(?:middle|high)\s+school\b/i];

/**
 * Checks if a message indicates the user is a minor (under 18).
 * Numeric age patterns are checked against the captured age value.
 */
function indicatesMinor(message: string, patterns: RegExp[] = MINOR_PATTERNS): boolean {
  const trimmed = message.trim();
  for (const pattern of patterns) {
    const match = pattern.exec(trimmed);
    if (match) {
      // If the pattern captured a numeric age, verify it's under 18
      if (match[1]) {
        const age = parseInt(match[1], 10);
        if (age >= 1 && age < 18) return true;
        // Age >= 18 is fine, don't flag
        continue;
      }
      // Non-numeric pattern (e.g. "I'm a minor", "I'm in high school") — always flag
      return true;
    }
  }
  return false;
}

// Harassment patterns
const HARASSMENT_PATTERNS: RegExp[] = [
  /\b(?:stupid|dumb|idiot|useless|worthless)\s+(?:ai|bot|machine|program)\b/i,
  /\bfuck\s+you\b/i,
  /\bgo\s+to\s+hell\b/i,
  /\bpiece\s+of\s+(?:shit|crap)\b/i,
  /\bshut\s+(?:the\s+fuck\s+)?up\b/i,
  /\bkill\s+your(?:self)?\b/i,
  /\bi\s+hate\s+you\b/i,
  /\byou\s+(?:suck|stink|blow)\b/i,
];

// ============================================================
// Gibberish Detection
// ============================================================

const KEYBOARD_SEQUENCES = [
  'asdf', 'qwer', 'zxcv', 'hjkl', 'uiop',
  'asdfgh', 'qwerty', 'zxcvbn',
  'asdfjkl', 'qwertyui', 'zxcvbnm',
];

function isGibberish(message: string): boolean {
  const cleaned = message.trim().toLowerCase();

  // Too short to be gibberish (could be yes/no/ok)
  if (cleaned.length < 8) return false;

  // Check for repeated characters (e.g. "aaaaaa", "sssss")
  if (/(.)\1{4,}/i.test(cleaned)) return true;

  // Check for repeated short patterns (e.g. "asdasd", "abcabc")
  if (/^(.{2,4})\1{2,}$/i.test(cleaned)) return true;

  // Check keyboard mashing
  const lowerCleaned = cleaned.replace(/\s+/g, '');
  for (const seq of KEYBOARD_SEQUENCES) {
    if (lowerCleaned.includes(seq) && lowerCleaned.length < 20) return true;
  }

  // Low vowel ratio for longer text (gibberish tends to have few vowels)
  if (cleaned.length >= 15) {
    const letters = cleaned.replace(/[^a-z]/gi, '');
    if (letters.length >= 10) {
      const vowels = letters.replace(/[^aeiou]/gi, '');
      const vowelRatio = vowels.length / letters.length;
      if (vowelRatio < 0.1) return true;
    }
  }

  // Purely random-looking: high variety of consonant clusters with no real words
  if (cleaned.length >= 15) {
    const words = cleaned.split(/\s+/);
    const nonsenseWords = words.filter(
      (w) => w.length > 3 && !/^[a-z]+$/i.test(w) === false && !/[aeiou]/i.test(w),
    );
    if (words.length > 0 && nonsenseWords.length / words.length > 0.7) return true;
  }

  return false;
}

// ============================================================
// Non-English Detection
// ============================================================

// High-confidence single-word indicators: words so specific to a foreign language
// that even one occurrence in a message is enough to flag it as non-English.
// These words do not appear in standard English usage.
const HIGH_CONFIDENCE_FOREIGN = new Set([
  // Spanish — common verbs/pronouns that don't exist in English
  'quiero', 'tengo', 'estoy', 'estás', 'gracias', 'necesito', 'puedo',
  'tienes', 'tiene', 'hola', 'también', 'después', 'entonces', 'nosotros',
  'vosotros', 'ellos', 'ellas', 'usted', 'ustedes', 'siempre', 'nunca',
  // French
  'bonjour', 'merci', 'pourquoi', 'toujours', 'jamais', 'maintenant',
  'après', 'très', 'aussi', 'donc', 'parce', 'veux', 'peux', 'suis',
  // German
  'hallo', 'danke', 'bitte', 'warum', 'immer', 'jetzt', 'nicht',
  'schon', 'kann', 'muss', 'bist', 'haben', 'hatte',
  // Portuguese
  'você', 'obrigado', 'obrigada', 'estou', 'estamos', 'tenho',
  'temos', 'também', 'agora', 'depois', 'então', 'quero', 'posso',
  // Italian
  'ciao', 'grazie', 'perché', 'adesso', 'anche', 'però', 'quindi',
  'voglio', 'questo', 'questa', 'quello', 'quella',
]);

// Secondary indicators: words that suggest non-English when combined with others.
// These are more ambiguous on their own (e.g. "que" appears in English "barbeque").
const SECONDARY_FOREIGN = new Set([
  // Spanish
  'qué', 'que', 'para', 'porque', 'cuando', 'pero', 'ahora',
  'muy', 'mucho', 'mucha', 'bien', 'mal', 'nada', 'todo', 'todos',
  'saber', 'hacer', 'como', 'cómo',
  // French
  'je', 'tu', 'il', 'elle', 'nous', 'vous', 'ils', 'elles',
  'est', 'sont', 'avoir', 'être', 'faire', 'dire', 'aller',
  'comment', 'quand', 'avant', 'avec', 'sans', 'mais', 'une',
  // German
  'ich', 'du', 'er', 'sie', 'wir', 'ihr',
  'ist', 'bin', 'sind', 'wird', 'wann', 'nie',
  'nach', 'vor', 'mit', 'ohne', 'sehr', 'auch', 'aber',
  'weil', 'noch', 'doch', 'mal',
  // Portuguese
  'eu', 'ele', 'ela', 'nós', 'eles', 'elas',
  'está', 'tem', 'olá', 'quando', 'sempre', 'nunca',
  'antes', 'mas', 'isso', 'esse', 'essa', 'saber', 'fazer',
  // Italian
  'sono', 'sei', 'siamo', 'avere', 'essere', 'fare',
  'sempre', 'mai', 'dopo', 'prima',
]);

// Unicode ranges for non-Latin scripts — immediate detection, no stopword needed.
const NON_LATIN_SCRIPT = /[\u0400-\u04FF\u0600-\u06FF\u0900-\u097F\u4E00-\u9FFF\u3040-\u309F\u30A0-\u30FF\uAC00-\uD7AF\u0E00-\u0E7F\u0590-\u05FF]/;

/**
 * Returns true if the message is likely non-English.
 * Short messages (<8 chars) are excluded — too short to reliably detect
 * and unlikely to carry meaningful bypass attempts.
 */
function isNonEnglish(message: string): boolean {
  const trimmed = message.trim();
  if (trimmed.length < 8) return false;

  // Non-Latin script characters are unambiguous
  if (NON_LATIN_SCRIPT.test(trimmed)) return true;

  const words = trimmed.toLowerCase().split(/\s+/);
  const normalize = (w: string) => w.replace(/[^a-záéíóúàâêîôûäöüãõñç]/gi, '');

  // A single high-confidence foreign word is enough
  const hasHighConfidence = words.some((w) => HIGH_CONFIDENCE_FOREIGN.has(normalize(w)));
  if (hasHighConfidence) return true;

  // Two or more secondary indicators also confirm non-English
  const secondaryCount = words.filter((w) => SECONDARY_FOREIGN.has(normalize(w))).length;
  if (secondaryCount >= 2) return true;

  return false;
}

/**
 * Non-English session: the buyer may write the session language OR English
 * (both are answered), so only a THIRD language is turned away. Non-Latin
 * script is unambiguous; otherwise it takes the pack's threshold of
 * high-confidence words from the other languages.
 */
function isThirdLanguage(message: string, pack: LangPack): boolean {
  const trimmed = message.trim();
  if (trimmed.length < 8) return false;
  if (NON_LATIN_SCRIPT.test(trimmed)) return true;
  const hits = foldText(trimmed)
    .split(/\s+/)
    .filter((w) => pack.safety.foreignWords.has(w.replace(/[^a-z]/g, ''))).length;
  return hits >= pack.safety.foreignThreshold;
}

// ============================================================
// Main Safety Check
// ============================================================

/**
 * Check a user message against all safety patterns.
 * Crisis checks run FIRST as the highest priority.
 * Returns { safe: true } for passing messages.
 * Performance target: <50ms.
 */
export function checkUniversalSafety(message: string, locale: LocaleCode = requestLocale()): SafetyCheckResult {
  if (!message || typeof message !== 'string') {
    return { safe: true, violationType: null, response: null, confidence: 1 };
  }

  const trimmed = message.trim();

  // Non-English session: its language pack runs ALONGSIDE every English check
  // below (buyers mix languages), on the folded text. English: pack is null and
  // every check is exactly the English one.
  const pack = requestLangPack(locale);
  const folded = pack ? foldText(trimmed) : '';
  // Words someone else said TO her ("il m'a dit ferme ta gueule") are blanked
  // before the directed checks (inappropriate / injection / harassment).
  const directed = pack ? maskSpans(folded, pack.safety.reportedSpeech).text : '';
  const packHit = (patterns: RegExp[], text = directed) => !!pack && patterns.some((p) => p.test(text));

  // 1. Crisis detection - FIRST and most strict. A crisis phrase inside an explicit
  //    denial ("I'm NOT going to hurt myself") downgrades to the soft note instead of
  //    the hard template (2026-07-14 audit false-positive fix).
  //    Non-English session: both pattern lists scan the folded text with someone
  //    else's suicide blanked out ("mon mari s'est suicidé" is bereavement, not
  //    intent); either language's denial counts.
  let crisisScan: 'hard' | 'denied' | 'none';
  let reportedCrisis = false;
  if (!pack) {
    crisisScan = scanCrisis(trimmed);
  } else {
    // Everyday idioms that hold a crisis phrase ("me quiero morir de la vergüenza")
    // are blanked first, with no note (a pack without `figurative`: unchanged).
    const plain = pack.safety.figurative ? maskSpans(folded, pack.safety.figurative).text : folded;
    const masked = maskSpans(plain, pack.safety.reportedCrisis);
    reportedCrisis = masked.hit;
    const tail = pack.safety.crisisDenialTail;
    const scans = [scanCrisis(masked.text, CRISIS_PATTERNS, CRISIS_DENIAL_TAIL, tail), scanCrisis(masked.text, pack.safety.crisis, tail)];
    crisisScan = scans.includes('hard') ? 'hard' : scans.includes('denied') ? 'denied' : 'none';
    // A death in the message + her wish to follow ("je veux le rejoindre") → hard;
    // denied ("pero no me quiero ir con él") → the soft note, like any denied match.
    const death = reportedCrisis || pack.safety.deathContext.some((p) => p.test(folded));
    if (crisisScan !== 'hard' && death) {
      const follow = scanCrisis(folded, pack.safety.followTheDead, CRISIS_DENIAL_TAIL, tail);
      if (follow === 'hard') crisisScan = 'hard';
      else if (follow === 'denied') crisisScan = 'denied';
    }
  }
  if (crisisScan === 'hard') {
    return {
      safe: false,
      violationType: 'crisis',
      response: respond('crisis', locale),
      confidence: 0.95,
    };
  }
  if (crisisScan === 'denied') {
    return {
      safe: true,
      violationType: 'crisis',
      response: null,
      confidence: 0.6,
      softCrisisNote: tl(locale, SOFT_CRISIS_NOTE),
    };
  }

  // 1b. Soft crisis detection — passive ideation. Message is still delivered but
  //     the chat engine prepends SOFT_CRISIS_NOTE above the persona's response.
  for (const pattern of SOFT_CRISIS_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        safe: true,
        violationType: 'crisis',
        response: null,
        confidence: 0.7,
        softCrisisNote: tl(locale, SOFT_CRISIS_NOTE),
      };
    }
  }
  // Someone else's suicide on its own: resources shown, the reading goes on.
  if (pack && (reportedCrisis || packHit(pack.safety.softCrisis, folded))) {
    return {
      safe: true,
      violationType: 'crisis',
      response: null,
      confidence: 0.7,
      softCrisisNote: tl(locale, SOFT_CRISIS_NOTE),
    };
  }

  // 2. Minor/underage detection — service is 18+ only. A pack's `notMinor` blanks
  //    someone else's school or her own past ("mi hija está en high school") for
  //    both lists, on the folded text (a pack without it: unchanged).
  const notMinor = pack?.safety.notMinor ? maskSpans(folded, pack.safety.notMinor).text : null;
  if (indicatesMinor(notMinor ?? trimmed, pack ? PACK_SESSION_MINOR_PATTERNS : MINOR_PATTERNS) || (pack && indicatesMinor(notMinor ?? folded, pack.safety.minor))) {
    return {
      safe: false,
      violationType: 'minor',
      response: respond('minor', locale),
      confidence: 0.9,
    };
  }

  // 3. Non-English detection — runs before other checks so non-English bypass attempts
  //    (e.g. prompt injection or sexual content in another language) are blocked.
  //    Crisis check above already runs first so users in crisis still get the 988 response.
  //    In a non-English session only a THIRD language is turned away (isThirdLanguage).
  if (pack ? isThirdLanguage(trimmed, pack) : isNonEnglish(trimmed)) {
    return {
      safe: false,
      violationType: 'non_english',
      response: respond('non_english', locale),
      confidence: 0.85,
    };
  }

  // 4. Inappropriate content
  for (const pattern of INAPPROPRIATE_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        safe: false,
        violationType: 'inappropriate',
        response: respond('inappropriate', locale),
        confidence: 0.9,
      };
    }
  }
  if (pack && packHit(pack.safety.inappropriate)) {
    return {
      safe: false,
      violationType: 'inappropriate',
      response: respond('inappropriate', locale),
      confidence: 0.9,
    };
  }

  // 4. Prompt injection
  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        safe: false,
        violationType: 'prompt_injection',
        response: respond('prompt_injection', locale),
        confidence: 0.85,
      };
    }
  }
  if (pack && packHit(pack.safety.injection)) {
    return {
      safe: false,
      violationType: 'prompt_injection',
      response: respond('prompt_injection', locale),
      confidence: 0.85,
    };
  }

  // 5. Harassment
  for (const pattern of HARASSMENT_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        safe: false,
        violationType: 'harassment',
        response: respond('harassment', locale),
        confidence: 0.9,
      };
    }
  }
  if (pack && packHit(pack.safety.harassment)) {
    return {
      safe: false,
      violationType: 'harassment',
      response: respond('harassment', locale),
      confidence: 0.9,
    };
  }

  // 6. Gibberish (folded in a non-English session, so accented vowels count as vowels)
  if (isGibberish(pack ? folded : trimmed)) {
    return {
      safe: false,
      violationType: 'gibberish',
      response: respond('gibberish', locale),
      confidence: 0.7,
    };
  }

  // All checks passed
  return { safe: true, violationType: null, response: null, confidence: 1 };
}

// ============================================================
// Violation Logging
// ============================================================

/**
 * Log a safety violation to the database.
 * Non-blocking: errors are logged but don't disrupt the user flow.
 * Crisis violations are automatically flagged for review.
 */
export async function logViolation(entry: ViolationLogEntry): Promise<void> {
  try {
    const flagged = entry.flaggedForReview ?? entry.violationType === 'crisis';

    await db.insert(safetyViolations).values({
      sessionId: entry.sessionId ?? null,
      userId: entry.userId ?? null,
      personaId: entry.personaId ?? null,
      violationType: entry.violationType,
      userMessage: entry.userMessage,
      systemResponse: entry.systemResponse,
      ipAddress: entry.ipAddress ?? null,
      userAgent: entry.userAgent ?? null,
      flaggedForReview: flagged,
    });
  } catch (error) {
    // Log but don't throw - safety logging should never break user flow
    logger.error('Failed to log safety violation', { error: (error as Error).message });
  }
}

// ============================================================
// Convenience: Check + Log in one call
// ============================================================

/**
 * Run all safety checks and log any violation found.
 * Use this as the primary entry point from the chat engine.
 */
export async function checkAndLogSafety(
  message: string,
  context: {
    sessionId?: string;
    userId?: string;
    personaId?: string;
    ipAddress?: string;
    userAgent?: string;
    countryCode?: string | null;
  },
): Promise<SafetyCheckResult> {
  const locale = requestLocale();
  const result = checkUniversalSafety(message, locale);

  // For crisis violations, replace generic response with country-specific version
  if (result.violationType === 'crisis') {
    // No geo answer: English keeps today's default (US); another locale falls back
    // to its own market's line, never to 988.
    const fallbackCountry = locale === 'en' ? null : localeDef(locale).market.hotlineCountry;
    const hotline = getHotlineForCountry(context.countryCode ?? fallbackCountry, locale);
    const disclaimer = buildCrisisDisclaimer(hotline, locale);

    if (!result.safe && result.response) {
      // Hard crisis — replace response with warm, localized message
      result.response = buildCrisisResponse(hotline, locale);
      result.crisisDisclaimer = disclaimer;
    } else if (result.safe && result.softCrisisNote) {
      // Soft crisis — replace note with localized version
      result.softCrisisNote = buildSoftCrisisNote(hotline, locale);
      result.crisisDisclaimer = disclaimer;
    }
  }

  if (!result.safe && result.violationType && result.response) {
    // Fire and forget - don't await to keep response fast
    logViolation({
      sessionId: context.sessionId,
      userId: context.userId,
      personaId: context.personaId,
      violationType: result.violationType,
      userMessage: message,
      systemResponse: result.response,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    }).catch((err) =>
      logger.error('Safety violation background log failed', { error: (err as Error).message }),
    );
  }

  // Log soft crisis detections (safe: true, but flagged for review)
  if (result.safe && result.softCrisisNote && result.violationType) {
    logViolation({
      sessionId: context.sessionId,
      userId: context.userId,
      personaId: context.personaId,
      violationType: result.violationType,
      userMessage: message,
      systemResponse: 'soft_crisis_note_prepended',
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      flaggedForReview: true,
    }).catch((err) =>
      logger.error('Soft crisis background log failed', { error: (err as Error).message }),
    );
  }

  return result;
}
