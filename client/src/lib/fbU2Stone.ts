// /fb Upsell 2 stone test (v1_fb_u2_stone_2026): client side.
//
// A is today's Upsell 2 script and bracelet (V1_UPSELL2, reached by passing NO copy override).
// B is clear crackle quartz, the "Clear Sight Bracelet" (./upsellCopy/fbU2Crackle.ts). C is
// rose quartz, the "Rose Quartz Bracelet" (./upsellCopy/fbU2Rose.ts). B and C sell a DIFFERENT
// bracelet, so their copy carries `bracelet`, which rides the charge: she is charged for and
// shipped the bracelet she saw.
//
// A copy of ./fbU2Copy.ts in shape. The server decides who is in (her order row) and logs the
// exposure in the same call that hands back the arm, so AWAIT THIS BEFORE THE FIRST BUBBLE.
//
// ⛔ Any failure means today's bracelet: a non-OK response, a bad body, a network error, or no
// answer within FB_U2_STONE_TIMEOUT_MS. Only English /fb/welcome2 ever asks.
//
// Preview: `?u2stone=crackle`, `?u2stone=rose` (add `&chatflow=b` for the rose candle line) and
// `?u2stone=original` force an arm WITHOUT calling the server, so a preview is never logged
// and never counted.

import type { Upsell2Copy } from "@/lib/upsellCopy/types";
import { fbU2CrackleCopy } from "@/lib/upsellCopy/fbU2Crackle";
import { fbU2RoseCopy } from "@/lib/upsellCopy/fbU2Rose";
import { isMagnetBucket } from "@/lib/upsellCopy/fbU2Magnet";
import { isFbU2CopyRoute } from "@/lib/fbU2Copy";
import { createTimeoutSignal } from "@/lib/timeoutSignal";

export interface FbU2StoneArm {
  bracelet: "manifestation" | "crackle" | "rose";
  // Rose only: she saw the candle bend at her name (plain /fb chat B). Picks RITUAL_INSTRUCTION
  // bubble 1. Crackle has no candle line.
  candle: boolean;
}

export const FB_U2_STONE_ORIGINAL: FbU2StoneArm = { bracelet: "manifestation", candle: false };

// Same as the copy test: the chat never waits long. A slower answer shows today's bracelet.
export const FB_U2_STONE_TIMEOUT_MS = 2000;

/** Only English /fb's own Upsell 2 page takes part (the same rule as the copy test). */
export function isFbU2StoneRoute(pathname?: string): boolean {
  return isFbU2CopyRoute(pathname);
}

/** The `?u2stone=` preview switch, or null when absent (then the server decides). */
export function fbU2StonePreview(search: string): FbU2StoneArm | null {
  const params = new URLSearchParams(search);
  const forced = params.get("u2stone");
  if (forced === "crackle") return { bracelet: "crackle", candle: false };
  if (forced === "rose") return { bracelet: "rose", candle: params.get("chatflow") === "b" };
  if (forced === "original") return FB_U2_STONE_ORIGINAL;
  return null;
}

/** Ask the server which bracelet this order's Upsell 2 sells. Never throws; never waits long. */
export async function fetchFbU2Stone(
  sessionId: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = FB_U2_STONE_TIMEOUT_MS,
): Promise<FbU2StoneArm> {
  const { signal, cleanup } = createTimeoutSignal(timeoutMs);
  let timer: ReturnType<typeof setTimeout> | undefined;
  // The race is the guarantee: even a fetch that ignores the abort cannot hold the chat.
  const late = new Promise<FbU2StoneArm>((resolve) => {
    timer = setTimeout(() => resolve(FB_U2_STONE_ORIGINAL), timeoutMs);
  });
  const ask = (async (): Promise<FbU2StoneArm> => {
    try {
      const r = await fetchImpl(`/api/fb/u2-stone?session_id=${encodeURIComponent(sessionId)}`, {
        signal,
      });
      if (!r.ok) return FB_U2_STONE_ORIGINAL;
      const data = await r.json();
      if (data?.bracelet === "crackle") return { bracelet: "crackle", candle: false };
      if (data?.bracelet === "rose") return { bracelet: "rose", candle: data?.candle === true };
      return FB_U2_STONE_ORIGINAL;
    } catch {
      return FB_U2_STONE_ORIGINAL;
    }
  })();
  try {
    return await Promise.race([ask, late]);
  } finally {
    clearTimeout(timer);
    cleanup();
  }
}

/**
 * The copy override for the Upsell 2 hook. undefined ⇒ no override ⇒ the hook resolves
 * today's V1_UPSELL2, byte for byte, and the charge carries no bracelet (manifestation). A
 * stone needs a known topic; without one she gets A (the server never assigns a stone to such
 * an order either).
 */
export function fbU2StoneCopyFor(arm: FbU2StoneArm, bucket: unknown): Upsell2Copy | undefined {
  if (!isMagnetBucket(bucket)) return undefined;
  if (arm.bracelet === "crackle") return fbU2CrackleCopy({ bucket });
  if (arm.bracelet === "rose") return fbU2RoseCopy({ bucket, candle: arm.candle });
  return undefined;
}
