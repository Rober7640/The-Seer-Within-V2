// /fb thank-you page deck (v1_ty_deck_2026): the client side. Only /fb's own English
// thank-you page asks, the preview never calls the server, the small print follows what
// she bought, and every failure shows today's page.
//
//   npx vitest run client/src/lib/tyDeck.test.ts

import { afterEach, describe, expect, it } from "vitest";
import { settleLocale } from "./locale";
import {
  TY_DECK_COPY,
  TY_DECK_NONE,
  chargeTyDeckRequest,
  fetchTyDeck,
  isTyDeckRoute,
  parseTyDeckAnswer,
  tyDeckAddressComplete,
  tyDeckPreview,
  tyDeckShipLine,
  tyDeckSmallPrint,
} from "./tyDeck";

afterEach(() => settleLocale("en"));

const res = (status: number, body: unknown) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

describe("isTyDeckRoute", () => {
  it("only /fb's English thank-you page asks", () => {
    settleLocale("en");
    expect(isTyDeckRoute("/fb/success")).toBe(true);
    for (const p of ["/success", "/fb2/success", "/fb-tarot/success", "/fb-palm/success", "/gdn/success"]) {
      expect(isTyDeckRoute(p), p).toBe(false);
    }
  });
  for (const locale of ["es-US", "fr-FR"] as const) {
    it(`${locale} never asks (today's page)`, () => {
      settleLocale(locale);
      expect(isTyDeckRoute("/fb/success")).toBe(false);
    });
  }
});

describe("tyDeckPreview", () => {
  it("demo=true&tydeck=b shows the box for each ship; default u1", () => {
    expect(tyDeckPreview("?demo=true&tydeck=b&tyship=u1")).toEqual({ deck: true, ship: "u1", purchased: false });
    expect(tyDeckPreview("?demo=true&tydeck=b&tyship=u2")).toEqual({ deck: true, ship: "u2", purchased: false });
    expect(tyDeckPreview("?demo=true&tydeck=b&tyship=fe")).toEqual({ deck: true, ship: "fe", purchased: false });
    expect(tyDeckPreview("?demo=true&tydeck=b")).toEqual({ deck: true, ship: "u1", purchased: false });
  });
  it("tydeck=a is today's page; no tydeck or no demo means no preview", () => {
    expect(tyDeckPreview("?demo=true&tydeck=a")).toEqual(TY_DECK_NONE);
    expect(tyDeckPreview("?demo=true")).toBeNull();
    expect(tyDeckPreview("?tydeck=b")).toBeNull();
    expect(tyDeckPreview("?session_id=cs_test_1")).toBeNull();
    expect(tyDeckPreview("")).toBeNull();
  });
});

describe("small print + shipping line (approved copy)", () => {
  it("by what she bought", () => {
    expect(tyDeckSmallPrint("u1")).toBe(
      "It comes in the same box as your stone. Charged to the card you just used. Nothing to fill in.",
    );
    expect(tyDeckSmallPrint("u2")).toBe(
      "It comes in the same box as your bracelet. Charged to the card you just used. Nothing to fill in.",
    );
    expect(tyDeckSmallPrint("fe")).toBe(
      "Ships within 48 hours. Charged to the card you just used. Just tell me where to send it.",
    );
    expect(tyDeckShipLine("u1")).toBe("It comes in the same box as your stone");
    expect(tyDeckShipLine("u2")).toBe("It comes in the same box as your bracelet");
    expect(tyDeckShipLine("fe")).toBe("It ships within 48 hours");
  });
  it("the box copy, word for word", () => {
    expect(TY_DECK_COPY.heading).toBe("One more thing, a gift from me.");
    expect(TY_DECK_COPY.yes).toBe("Yes, send my deck · $9.99 postage");
    expect(TY_DECK_COPY.no).toBe("No thanks, I'll skip my deck");
    expect(TY_DECK_COPY.confirmed).toBe("Your deck is on its way.");
    expect(TY_DECK_COPY.declined).toBe("Your card didn't go through, so nothing was charged.");
    expect(TY_DECK_COPY.p3.endsWith("Bring it to me. Your 15 minutes are waiting.")).toBe(true);
  });
});

describe("fetchTyDeck / parseTyDeckAnswer", () => {
  it("B answer → the box; anything else → no box", async () => {
    const ok = (body: unknown) => (async () => res(200, body)) as unknown as typeof fetch;
    expect(await fetchTyDeck("cs_test_1", ok({ deck: true, ship: "fe", purchased: false }))).toEqual({
      deck: true,
      ship: "fe",
      purchased: false,
    });
    expect(await fetchTyDeck("cs_test_1", ok({ deck: false }))).toEqual(TY_DECK_NONE);
    expect(await fetchTyDeck("cs_test_1", ok({ deck: true, ship: "zz" }))).toEqual(TY_DECK_NONE);
    expect(parseTyDeckAnswer(null)).toEqual(TY_DECK_NONE);
  });
  it("a server error, a network error or a slow server → no box", async () => {
    expect(await fetchTyDeck("cs_test_1", (async () => res(500, {})) as unknown as typeof fetch)).toEqual(TY_DECK_NONE);
    expect(
      await fetchTyDeck("cs_test_1", (async () => {
        throw new Error("offline");
      }) as unknown as typeof fetch),
    ).toEqual(TY_DECK_NONE);
    const never = (() => new Promise<Response>(() => {})) as unknown as typeof fetch;
    expect(await fetchTyDeck("cs_test_1", never, 20)).toEqual(TY_DECK_NONE);
  });
});

describe("chargeTyDeckRequest", () => {
  it("success, refused (declined), and a failed request (not a decline)", async () => {
    expect(
      await chargeTyDeckRequest(
        { sessionId: "cs_test_1", email: "a@b.co" },
        (async () => res(200, { success: true, paymentIntentId: "pi_1" })) as unknown as typeof fetch,
      ),
    ).toEqual({ ok: true, paymentIntentId: "pi_1" });
    expect(
      await chargeTyDeckRequest(
        { sessionId: "cs_test_1", email: "a@b.co" },
        (async () => res(200, { success: false, declined: true })) as unknown as typeof fetch,
      ),
    ).toEqual({ ok: false, declined: true });
    expect(
      await chargeTyDeckRequest(
        { sessionId: "cs_test_1", email: "a@b.co" },
        (async () => {
          throw new Error("offline");
        }) as unknown as typeof fetch,
      ),
    ).toEqual({ ok: false, declined: false });
  });
});

describe("tyDeckAddressComplete", () => {
  it("needs name, line 1, city, a US state and a ZIP", () => {
    const a = { name: "S", line1: "1 Main", line2: "", city: "X", state: "CA", postal: "94105" };
    expect(tyDeckAddressComplete(a)).toBe(true);
    expect(tyDeckAddressComplete({ ...a, state: "" })).toBe(false);
    expect(tyDeckAddressComplete({ ...a, postal: "941" })).toBe(false);
    expect(tyDeckAddressComplete({ ...a, name: " " })).toBe(false);
  });
});
