// /fb thank-you page deck (v1_ty_deck_2026): client side. Spec:
// docs/superpowers/specs/2026-12-07-v1-ty-deck-2026.md.
//
// A is today's thank-you page (no box). B shows the free Classic Rider-Waite deck box,
// $9.99 postage, between the order list and the Evelyn voucher.
//
// The SERVER decides who is in (her order row + Stripe session: /fb, English, USD, a
// `cs_` order) and logs the exposure in the same call that hands back the arm
// (GET /api/ty-deck). ⛔ Any failure means no box: a non-OK response, a bad body, a
// network error, or no answer within TY_DECK_TIMEOUT_MS.
//
// Preview: `?demo=true&tydeck=b&tyship=u1|u2|fe` shows the box WITHOUT calling the
// server: nothing is assigned, logged or charged, and Yes just shows the confirmed state.
// `?demo=true&tydeck=a` shows today's /fb page. Without `tydeck`, nothing changes.

import { currentFunnel } from "@/lib/funnel";
import { currentLocale } from "@/lib/locale";
import { createTimeoutSignal } from "@/lib/timeoutSignal";

export type TyDeckShip = "u1" | "u2" | "fe";

export type TyDeckArm =
  | { deck: false }
  | { deck: true; ship: TyDeckShip; purchased: boolean };

export const TY_DECK_NONE: TyDeckArm = { deck: false };

export const TY_DECK_TIMEOUT_MS = 4000;
export const TY_DECK_PRICE_USD = 9.99;

function isShip(v: unknown): v is TyDeckShip {
  return v === "u1" || v === "u2" || v === "fe";
}

/** Only /fb's own English thank-you page asks. Every other funnel and language: today's page. */
export function isTyDeckRoute(pathname?: string): boolean {
  if (currentLocale() !== "en") return false;
  return currentFunnel(pathname) === "v1-fb";
}

/** The preview switch, or null when absent (then the server decides). Needs demo=true. */
export function tyDeckPreview(search: string): TyDeckArm | null {
  const params = new URLSearchParams(search);
  if (params.get("demo") !== "true") return null;
  const forced = params.get("tydeck");
  if (forced === "a") return TY_DECK_NONE;
  if (forced === "b") {
    const ship = params.get("tyship");
    return { deck: true, ship: isShip(ship) ? ship : "u1", purchased: false };
  }
  return null;
}

/** Parse the server's answer. Anything unexpected is no box. */
export function parseTyDeckAnswer(data: unknown): TyDeckArm {
  const d = data as { deck?: unknown; ship?: unknown; purchased?: unknown } | null;
  if (!d || d.deck !== true || !isShip(d.ship)) return TY_DECK_NONE;
  return { deck: true, ship: d.ship, purchased: d.purchased === true };
}

/** Ask the server whether this order's thank-you page shows the deck. Never throws; never waits long. */
export async function fetchTyDeck(
  sessionId: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = TY_DECK_TIMEOUT_MS,
): Promise<TyDeckArm> {
  const { signal, cleanup } = createTimeoutSignal(timeoutMs);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<TyDeckArm>((resolve) => {
    timer = setTimeout(() => resolve(TY_DECK_NONE), timeoutMs);
  });
  const ask = (async (): Promise<TyDeckArm> => {
    try {
      const r = await fetchImpl(`/api/ty-deck?session_id=${encodeURIComponent(sessionId)}`, { signal });
      if (!r.ok) return TY_DECK_NONE;
      return parseTyDeckAnswer(await r.json());
    } catch {
      return TY_DECK_NONE;
    }
  })();
  try {
    return await Promise.race([ask, late]);
  } finally {
    clearTimeout(timer);
    cleanup();
  }
}

// ── copy (approved word for word, 2026-12-07) ───────────────────────────────

export const TY_DECK_COPY = {
  heading: "One more thing, a gift from me.",
  p1: "A new tarot deck takes on the energy of the first hands that shuffle it. After tonight's clearing, yours will be clear.",
  p2: "So I'd like you to have your own deck: the Classic Rider-Waite, the 78 cards most readers learn on. The deck is free. You only cover postage, $9.99.",
  p3: "When it arrives, shuffle it before anyone else touches it, and pull one card each morning. If the same card keeps coming back, it has something to tell you. Bring it to me. Your 15 minutes are waiting.",
  yes: "Yes, send my deck · $9.99 postage",
  no: "No thanks, I'll skip my deck",
  confirmed: "Your deck is on its way.",
  declined: "Your card didn't go through, so nothing was charged.",
  // Not in the approved copy: shown only when the request itself failed (no answer),
  // never for a refused card. She can tap again; the server charges once per order.
  retry: "Something went wrong. Please try again.",
  orderRow: "Classic Rider-Waite Tarot Deck",
} as const;

/** The small print under the button, by what she bought. */
export function tyDeckSmallPrint(ship: TyDeckShip): string {
  switch (ship) {
    case "u1":
      return "It comes in the same box as your stone. Charged to the card you just used. Nothing to fill in.";
    case "u2":
      return "It comes in the same box as your bracelet. Charged to the card you just used. Nothing to fill in.";
    case "fe":
      return "Ships within 48 hours. Charged to the card you just used. Just tell me where to send it.";
  }
}

/** The shipping line after she says yes (confirmed box + the order-list row). */
export function tyDeckShipLine(ship: TyDeckShip): string {
  switch (ship) {
    case "u1":
      return "It comes in the same box as your stone";
    case "u2":
      return "It comes in the same box as your bracelet";
    case "fe":
      return "It ships within 48 hours";
  }
}

// ── the address (front-end-only buyers, US only) ────────────────────────────

export interface TyDeckAddressInput {
  name: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postal: string;
}

export const EMPTY_TY_DECK_ADDRESS: TyDeckAddressInput = {
  name: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postal: "",
};

// Must match US_STATE_CODES in server/lib/tyDeck.ts (the server re-checks).
export const US_STATES: ReadonlyArray<[string, string]> = [
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"],
  ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"], ["DC", "District of Columbia"],
  ["FL", "Florida"], ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"],
  ["IN", "Indiana"], ["IA", "Iowa"], ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"],
  ["ME", "Maine"], ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"],
  ["MS", "Mississippi"], ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"],
  ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"],
  ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"],
  ["PA", "Pennsylvania"], ["RI", "Rhode Island"], ["SC", "South Carolina"], ["SD", "South Dakota"],
  ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"], ["VT", "Vermont"], ["VA", "Virginia"],
  ["WA", "Washington"], ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"],
];

/** Is the address complete enough to send? (The server re-validates.) */
export function tyDeckAddressComplete(a: TyDeckAddressInput): boolean {
  return (
    a.name.trim().length > 0 &&
    a.line1.trim().length > 0 &&
    a.city.trim().length > 0 &&
    US_STATES.some(([code]) => code === a.state) &&
    /^\d{5}(-\d{4})?$/.test(a.postal.trim())
  );
}

// ── the charge ──────────────────────────────────────────────────────────────

// `declined` = the server says the card was refused (nothing charged). Any other failure
// (network, server error) is NOT a decline: she may tap again, and the server charges
// once per order, so a retry after a lost response returns the first charge.
export type TyDeckChargeResult = { ok: true; paymentIntentId: string } | { ok: false; declined: boolean };

/** POST the 1-tap charge. Never throws. */
export async function chargeTyDeckRequest(
  args: { sessionId: string; email: string; address?: TyDeckAddressInput },
  fetchImpl: typeof fetch = fetch,
): Promise<TyDeckChargeResult> {
  try {
    const r = await fetchImpl("/api/ty-deck/charge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        checkoutSessionId: args.sessionId,
        email: args.email,
        ...(args.address && { address: { ...args.address, country: "US" } }),
      }),
    });
    const data = await r.json().catch(() => null);
    if (r.ok && data?.success === true && typeof data.paymentIntentId === "string") {
      return { ok: true, paymentIntentId: data.paymentIntentId };
    }
    return { ok: false, declined: data?.declined === true };
  } catch {
    return { ok: false, declined: false };
  }
}
