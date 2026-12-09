// /fb chat OPENER test (v1_fb_opener_2026): which opener a chat-B visitor sees after
// her name. Control (no opener) is today's B: the candle bends and smokes.
//   name     the flame leans toward Evelyn and a second name comes with hers
//   candles  two candles, red for the heart and green for the path; the red one jumps
//            and leans toward the door
// A closed set, shared by the client (picks the lines) and the server (picks the
// prompt). Anything else, including a forged value, means control.
export const FB_OPENERS = ['name', 'candles'] as const;
export type FbOpener = (typeof FB_OPENERS)[number];

export function asFbOpener(value: unknown): FbOpener | undefined {
  return typeof value === 'string' && (FB_OPENERS as readonly string[]).includes(value)
    ? (value as FbOpener)
    : undefined;
}
