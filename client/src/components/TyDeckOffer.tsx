// /fb thank-you page deck box (v1_ty_deck_2026, arm B). Sits between the order list and
// the Evelyn voucher on SuccessPage. Copy approved word for word (client/src/lib/tyDeck.ts).
//
// States: the offer → (Yes) charged: one line, "Your deck is on its way." + its shipping
// line · refused: "Your card didn't go through, so nothing was charged." and no button ·
// (No thanks) the box collapses. The voucher below is untouched in every state.
//
// `demo`: the preview link. Nothing is sent to the server; Yes just shows the confirmed state.

import { useState } from "react";
import { Layers } from "lucide-react";

/** The deck photo Joel supplied (9 Dec), 720px web copy. */
export const TY_DECK_IMAGE = "/products/rider-waite-deck-1.jpg";
import {
  EMPTY_TY_DECK_ADDRESS,
  TY_DECK_COPY,
  TY_DECK_PRICE_USD,
  US_STATES,
  chargeTyDeckRequest,
  tyDeckAddressComplete,
  tyDeckShipLine,
  tyDeckSmallPrint,
  type TyDeckAddressInput,
  type TyDeckShip,
} from "@/lib/tyDeck";
import { trackTyDeckPurchase } from "@/lib/facebook";

type State = "offer" | "charging" | "confirmed" | "declined" | "dismissed";

interface Props {
  ship: TyDeckShip;
  /** Already bought (reload): straight to the confirmed state. */
  purchased: boolean;
  sessionId: string | null;
  email: string | null;
  demo: boolean;
  onPurchased: () => void;
}

const inputClass =
  "w-full rounded-lg bg-slate-900/60 border border-purple-400/30 px-3 py-2 text-sm text-white placeholder:text-purple-200/40 focus:outline-none focus:border-purple-300";

export function TyDeckOffer({ ship, purchased, sessionId, email, demo, onPurchased }: Props) {
  const [state, setState] = useState<State>(purchased ? "confirmed" : "offer");
  const [address, setAddress] = useState<TyDeckAddressInput>(EMPTY_TY_DECK_ADDRESS);
  const [showAddressError, setShowAddressError] = useState(false);
  const [retry, setRetry] = useState(false);

  if (state === "dismissed") return null;

  if (state === "confirmed") {
    return (
      <div
        className="mt-2 mb-6 p-4 rounded-xl bg-gradient-to-br from-purple-600/20 to-indigo-600/20 border border-purple-400/40 text-left"
        data-testid="ty-deck-confirmed"
      >
        <p className="text-white text-sm">
          {TY_DECK_COPY.confirmed} <span className="text-purple-200/70">{tyDeckShipLine(ship)}.</span>
        </p>
      </div>
    );
  }

  const needsAddress = ship === "fe";

  async function handleYes() {
    if (state !== "offer") return;
    if (needsAddress && !tyDeckAddressComplete(address)) {
      setShowAddressError(true);
      return;
    }
    setRetry(false);
    if (demo) {
      setState("confirmed");
      onPurchased();
      return;
    }
    if (!sessionId || !email) {
      setRetry(true);
      return;
    }
    setState("charging");
    const r = await chargeTyDeckRequest({
      sessionId,
      email,
      ...(needsAddress && { address }),
    });
    if (r.ok) {
      trackTyDeckPurchase(TY_DECK_PRICE_USD, "USD", sessionId);
      setState("confirmed");
      onPurchased();
    } else if (r.declined) {
      setState("declined");
    } else {
      setRetry(true);
      setState("offer");
    }
  }

  const set = (k: keyof TyDeckAddressInput) => (e: { target: { value: string } }) =>
    setAddress((a) => ({ ...a, [k]: e.target.value }));

  return (
    <div
      className="mt-2 mb-6 p-5 rounded-xl bg-gradient-to-br from-purple-600/20 to-indigo-600/20 border border-purple-400/40 text-left"
      data-testid="ty-deck-box"
    >
      <div className="flex items-start gap-3 mb-3">
        <Layers className="w-5 h-5 text-purple-300 mt-0.5 flex-shrink-0" />
        <p className="text-white font-semibold">{TY_DECK_COPY.heading}</p>
      </div>
      {/* Joel, 9 Dec: the deck photo goes BELOW the headline. */}
      <img
        src={TY_DECK_IMAGE}
        alt="The Rider-Waite Tarot Deck"
        width={720}
        height={720}
        className="w-full h-auto rounded-lg mb-4"
        data-testid="ty-deck-image"
      />
      <p className="text-purple-200/80 text-sm mb-3">{TY_DECK_COPY.p1}</p>
      <p className="text-purple-200/80 text-sm mb-3">{TY_DECK_COPY.p2}</p>
      <p className="text-purple-200/80 text-sm mb-4">{TY_DECK_COPY.p3}</p>

      {state === "declined" ? (
        <p className="text-amber-200 text-sm" data-testid="ty-deck-declined">
          {TY_DECK_COPY.declined}
        </p>
      ) : (
        <>
          {needsAddress && (
            <div className="space-y-2 mb-4" data-testid="ty-deck-address-form">
              <input
                className={inputClass}
                name="ty-deck-name"
                autoComplete="shipping name"
                placeholder="Full name"
                value={address.name}
                onChange={set("name")}
              />
              <input
                className={inputClass}
                name="ty-deck-line1"
                autoComplete="shipping address-line1"
                placeholder="Address line 1"
                value={address.line1}
                onChange={set("line1")}
              />
              <input
                className={inputClass}
                name="ty-deck-line2"
                autoComplete="shipping address-line2"
                placeholder="Address line 2 (optional)"
                value={address.line2}
                onChange={set("line2")}
              />
              <input
                className={inputClass}
                name="ty-deck-city"
                autoComplete="shipping address-level2"
                placeholder="City"
                value={address.city}
                onChange={set("city")}
              />
              <div className="flex gap-2">
                <select
                  className={inputClass}
                  name="ty-deck-state"
                  autoComplete="shipping address-level1"
                  value={address.state}
                  onChange={set("state")}
                >
                  <option value="">State</option>
                  {US_STATES.map(([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
                <input
                  className={inputClass}
                  name="ty-deck-postal"
                  autoComplete="shipping postal-code"
                  inputMode="numeric"
                  placeholder="ZIP"
                  value={address.postal}
                  onChange={set("postal")}
                />
              </div>
              {showAddressError && !tyDeckAddressComplete(address) && (
                <p className="text-amber-200 text-xs" data-testid="ty-deck-address-error">
                  Please fill in your name, address, city, state and ZIP.
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleYes}
            disabled={state === "charging"}
            data-testid="button-ty-deck-yes"
            className="block w-full text-center bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-60 text-slate-900 font-semibold py-3 px-4 rounded-lg transition-colors"
          >
            {TY_DECK_COPY.yes}
          </button>
          <p className="text-purple-200/60 text-xs italic text-center mt-2" data-testid="ty-deck-small-print">
            {tyDeckSmallPrint(ship)}
          </p>
          {retry && (
            <p className="text-amber-200 text-xs text-center mt-2" data-testid="ty-deck-retry">
              {TY_DECK_COPY.retry}
            </p>
          )}
          <button
            type="button"
            onClick={() => setState("dismissed")}
            disabled={state === "charging"}
            data-testid="button-ty-deck-no"
            className="block w-full text-center text-purple-300/70 hover:text-purple-200 text-xs italic mt-3"
          >
            {TY_DECK_COPY.no}
          </button>
        </>
      )}
    </div>
  );
}
