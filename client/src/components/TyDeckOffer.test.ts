// The deck box (v1_ty_deck_2026) as rendered: the approved copy, the small print for what
// she bought, the address form only for a front-end-only buyer, and the confirmed state
// on a reload after buying.
//
//   npx vitest run client/src/components/TyDeckOffer.test.ts

import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TyDeckOffer } from "./TyDeckOffer";
import type { TyDeckShip } from "@/lib/tyDeck";

const render = (ship: TyDeckShip, purchased = false) =>
  renderToStaticMarkup(
    createElement(TyDeckOffer, {
      ship,
      purchased,
      sessionId: "cs_test_1",
      email: "a@b.co",
      demo: false,
      onPurchased: () => {},
    }),
  ).replace(/&#x27;/g, "'");

describe("TyDeckOffer", () => {
  it("the offer: approved copy, button, No thanks", () => {
    const html = render("u1");
    expect(html).toContain("One more thing, a gift from me.");
    expect(html).toContain("A new tarot deck takes on the energy of the first hands that shuffle it. After tonight's clearing, yours will be clear.");
    expect(html).toContain("So I'd like you to have your own deck: the Classic Rider-Waite, the 78 cards most readers learn on. The deck is free. You only cover postage, $9.99.");
    expect(html).toContain("Bring it to me. Your 15 minutes are waiting.");
    expect(html).toContain("Yes, send my deck · $9.99 postage");
    expect(html).toContain("No thanks, I'll skip my deck");
  });

  it("deck photo (Joel, 9 Dec): below the headline, above the first paragraph, on every box", () => {
    for (const ship of ["u1", "u2", "fe"] as const) {
      const html = render(ship);
      const img = html.indexOf('data-testid="ty-deck-image"');
      expect(img).toBeGreaterThan(-1);
      expect(html).toContain('src="/products/rider-waite-deck-1.jpg"');
      expect(html.indexOf("One more thing, a gift from me.")).toBeLessThan(img);
      expect(img).toBeLessThan(html.indexOf("A new tarot deck takes on the energy"));
    }
  });

  it("Upsell 1: 'your stone' small print, no address form", () => {
    const html = render("u1");
    expect(html).toContain("It comes in the same box as your stone. Charged to the card you just used. Nothing to fill in.");
    expect(html).not.toContain('data-testid="ty-deck-address-form"');
  });

  it("Upsell 2 only: 'your bracelet' small print, no address form", () => {
    const html = render("u2");
    expect(html).toContain("It comes in the same box as your bracelet. Charged to the card you just used. Nothing to fill in.");
    expect(html).not.toContain('data-testid="ty-deck-address-form"');
  });

  it("front end only: the address form above the button, and its small print", () => {
    const html = render("fe");
    expect(html).toContain('data-testid="ty-deck-address-form"');
    expect(html.indexOf("ty-deck-address-form")).toBeLessThan(html.indexOf("button-ty-deck-yes"));
    expect(html).toContain("Ships within 48 hours. Charged to the card you just used. Just tell me where to send it.");
    for (const n of ["ty-deck-name", "ty-deck-line1", "ty-deck-line2", "ty-deck-city", "ty-deck-state", "ty-deck-postal"]) {
      expect(html).toContain(`name="${n}"`);
    }
  });

  it("reload after buying: one line, the confirmed state, not the offer", () => {
    const html = render("u2", true);
    expect(html).toContain("Your deck is on its way.");
    expect(html).toContain("It comes in the same box as your bracelet.");
    expect(html).not.toContain("Yes, send my deck");
  });
});
