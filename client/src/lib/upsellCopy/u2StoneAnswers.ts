// Typed-answer matching shared by the /fb Upsell 2 stone test's two scripts (fbU2Crackle.ts,
// fbU2Rose.ts). Each script's NOTES FOR BUILD gives its own patterns and order; this is only
// the plumbing they share.
//
//  · Curly apostrophes are straightened first: a phone keyboard types "don’t" and "I’d".
//  · Patterns match WHOLE words or phrases (the rose notes say so; the crackle notes' own
//    yes pattern needs it too: "i do" must not fire inside "I don't").
//  · A typed NO never takes a yes branch (the magnet arm's guard, word for word): it carries
//    on to the other branches and, when none matches, lands on default.

/** Lower-case, curly apostrophes straightened. */
export const normAnswer = (input: string): string => input.toLowerCase().replace(/[‘’ʼ]/g, "'");

/** The magnet arm's typed-no guard (fbU2Magnet.ts), unchanged. */
export const SAYS_NO =
  /^\s*(no|nope|nah|never)\b|\bnot (really|ready|yet|now|for me)\b|\b(wouldn'?t|isn'?t|don'?t want)\b/;

/** A whole-word / whole-phrase matcher for `a|b|c` (each alternative is plain text). */
export function wholeWords(alternatives: string): RegExp {
  return new RegExp(`\\b(?:${alternatives})\\b`);
}
