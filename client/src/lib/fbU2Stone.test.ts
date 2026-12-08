// /fb Upsell 2 stone test (v1_fb_u2_stone_2026): the client side. Only /fb's own Upsell 2
// asks, the preview switch never calls the server, every failure (bad answer, network error,
// a slow server) shows today's bracelet, and arm A hands the hook NO override.
//
//   npx vitest run client/src/lib/fbU2Stone.test.ts

import { describe, expect, it } from "vitest";
import type { Bucket } from "@shared/types";
import {
  FB_U2_STONE_ORIGINAL,
  FB_U2_STONE_TIMEOUT_MS,
  fbU2StoneCopyFor,
  fbU2StonePreview,
  fetchFbU2Stone,
  isFbU2StoneRoute,
} from "./fbU2Stone";
import { ROSE_RITUAL_ALTAR_LINE, ROSE_RITUAL_CANDLE_LINE } from "./upsellCopy/fbU2Rose";
import { V1_UPSELL2 } from "./upsellCopy/v1";

const json = (body: unknown, ok = true, status = 200) =>
  (async () => ({ ok, status, json: async () => body }) as unknown as Response) as unknown as typeof fetch;

describe("only /fb's Upsell 2 takes part", () => {
  it("/fb/welcome2 asks, no other funnel does", () => {
    expect(isFbU2StoneRoute("/fb/welcome2")).toBe(true);
    for (const p of ["/welcome2", "/fb2/welcome2", "/fb-tarot/welcome2", "/fb-palm/welcome2", "/offers/upsell/2"]) {
      expect(isFbU2StoneRoute(p)).toBe(false);
    }
  });
  it("waits 2 seconds at most", () => {
    expect(FB_U2_STONE_TIMEOUT_MS).toBe(2000);
  });
});

describe("the ?u2stone= preview switch", () => {
  it("crackle, rose (candle only with &chatflow=b), original", () => {
    expect(fbU2StonePreview("?u2stone=crackle")).toEqual({ bracelet: "crackle", candle: false });
    expect(fbU2StonePreview("?u2stone=crackle&chatflow=b")).toEqual({ bracelet: "crackle", candle: false });
    expect(fbU2StonePreview("?demo=true&u2stone=rose")).toEqual({ bracelet: "rose", candle: false });
    expect(fbU2StonePreview("?demo=true&u2stone=rose&chatflow=b")).toEqual({ bracelet: "rose", candle: true });
    expect(fbU2StonePreview("?u2stone=original")).toEqual(FB_U2_STONE_ORIGINAL);
  });
  it("absent or unknown ⇒ null, so the server decides", () => {
    for (const s of ["", "?demo=true", "?u2stone=ruby", "?u2stone=ROSE", "?u2copy=magnet"]) {
      expect(fbU2StonePreview(s)).toBeNull();
    }
  });
});

describe("fetchFbU2Stone", () => {
  it("asks for this order, and takes the stone with its candle flag", async () => {
    let url = "";
    const f = (async (u: string) => {
      url = u;
      return { ok: true, json: async () => ({ bracelet: "rose", candle: true }) };
    }) as unknown as typeof fetch;
    expect(await fetchFbU2Stone("cs_test_a1/b", f)).toEqual({ bracelet: "rose", candle: true });
    expect(url).toBe("/api/fb/u2-stone?session_id=cs_test_a1%2Fb");
  });
  it("crackle never has the candle; rose has it only when the server says exactly true", async () => {
    expect(await fetchFbU2Stone("cs_x", json({ bracelet: "crackle", candle: true }))).toEqual({ bracelet: "crackle", candle: false });
    expect(await fetchFbU2Stone("cs_x", json({ bracelet: "rose", candle: "yes" }))).toEqual({ bracelet: "rose", candle: false });
  });
  it("anything else is today's bracelet", async () => {
    for (const body of [{ bracelet: "manifestation" }, {}, null, "rose", { bracelet: "ROSE" }, { bracelet: "ruby" }]) {
      expect(await fetchFbU2Stone("cs_x", json(body))).toEqual(FB_U2_STONE_ORIGINAL);
    }
    expect(await fetchFbU2Stone("cs_x", json({ bracelet: "rose" }, false, 500))).toEqual(FB_U2_STONE_ORIGINAL);
  });
  it("a network error or a bad body is today's bracelet", async () => {
    const throws = (async () => {
      throw new TypeError("Failed to fetch");
    }) as unknown as typeof fetch;
    expect(await fetchFbU2Stone("cs_x", throws)).toEqual(FB_U2_STONE_ORIGINAL);
    const badBody = (async () => ({
      ok: true,
      json: async () => {
        throw new SyntaxError("Unexpected token <");
      },
    })) as unknown as typeof fetch;
    expect(await fetchFbU2Stone("cs_x", badBody)).toEqual(FB_U2_STONE_ORIGINAL);
  });
  it("a server that never answers, or answers late, is today's bracelet, on time", async () => {
    const never = (() => new Promise(() => {})) as unknown as typeof fetch;
    const t0 = Date.now();
    expect(await fetchFbU2Stone("cs_x", never, 40)).toEqual(FB_U2_STONE_ORIGINAL);
    expect(Date.now() - t0).toBeLessThan(1000);
    const late = (() =>
      new Promise((resolve) =>
        setTimeout(() => resolve({ ok: true, json: async () => ({ bracelet: "rose", candle: true }) }), 120),
      )) as unknown as typeof fetch;
    expect(await fetchFbU2Stone("cs_x", late, 30)).toEqual(FB_U2_STONE_ORIGINAL);
  });
});

describe("fbU2StoneCopyFor: the override handed to the Upsell 2 hook", () => {
  it("arm A ⇒ NO override, so the hook resolves today's V1_UPSELL2 and sends no bracelet", () => {
    for (const b of ["love", "money", "purpose", "someone"] as Bucket[]) {
      expect(fbU2StoneCopyFor(FB_U2_STONE_ORIGINAL, b)).toBeUndefined();
    }
    // Today's copy sells nothing new: none of the bracelet fields is set.
    const today = V1_UPSELL2 as unknown as Record<string, unknown>;
    for (const k of ["bracelet", "braceletImage", "ctaHeadline", "ctaPriceNote", "downsellPriceNote", "shippingLabel"]) {
      expect(today[k]).toBeUndefined();
    }
  });
  it("a stone with no known topic ⇒ no override", () => {
    for (const b of [null, undefined, "", "career"]) {
      expect(fbU2StoneCopyFor({ bracelet: "rose", candle: true }, b)).toBeUndefined();
      expect(fbU2StoneCopyFor({ bracelet: "crackle", candle: false }, b)).toBeUndefined();
    }
  });
  it("crackle and rose ⇒ their own copy for her topic, rose with the right RITUAL line", () => {
    const c = fbU2StoneCopyFor({ bracelet: "crackle", candle: false }, "money")!;
    expect(c.bracelet).toBe("crackle");
    expect(c.QUESTION_1).toContain("with money");
    const withCandle = fbU2StoneCopyFor({ bracelet: "rose", candle: true }, "love")!;
    const noCandle = fbU2StoneCopyFor({ bracelet: "rose", candle: false }, "love")!;
    expect(withCandle.bracelet).toBe("rose");
    expect(withCandle.RITUAL_INSTRUCTION[0]).toBe(ROSE_RITUAL_CANDLE_LINE);
    expect(noCandle.RITUAL_INSTRUCTION[0]).toBe(ROSE_RITUAL_ALTAR_LINE);
  });
});
