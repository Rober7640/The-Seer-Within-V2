import { useEffect, useState } from "react";
import { useSearch } from "wouter";
import { CosmicBackground } from "../components/CosmicBackground";
import { Link } from "wouter";
import { CheckCircle, Package, Mail, Sparkles, Gem, MessageCircle, Layers } from "lucide-react";
import { trackPurchase, trackUpsellPurchase, trackUpsell2Purchase } from "../lib/facebook";
import { purchaseCurrency } from "../lib/locale";
import { trackGAdsPurchase } from "../lib/gtm";
import { currentFunnel } from "../lib/funnel";
import { t } from "@/lib/i18n";
import { tx } from "@/lib/rich";
import { parseU2Stone, U2_BRACELET_INFO } from "@shared/u2Bracelets";
import { TyDeckOffer } from "../components/TyDeckOffer";
import {
  TY_DECK_COPY,
  TY_DECK_NONE,
  fetchTyDeck,
  isTyDeckRoute,
  tyDeckPreview,
  tyDeckShipLine,
  type TyDeckArm,
  type TyDeckShip,
} from "@/lib/tyDeck";

// Functional tag is campaign=v1-ty-luna (the server keys the 1,800-coin grant off it);
// utm_* are analytics-only. Module-scoped so the effect can reference it without
// re-triggering.
const LUNA_UTM =
  "campaign=v1-ty-luna&utm_source=v1_ty&utm_medium=thankyou&utm_campaign=luna_50";
// /fb buyers get Evelyn instead (15 free minutes + she already knows their reading —
// Joel 2026-10-14). campaign=v1-ty-evelyn is the functional tag: the server keys the
// gift and the reading brief off it (server/lib/evelynThankyouGift.ts).
const EVELYN_UTM =
  "campaign=v1-ty-evelyn&utm_source=v1_ty&utm_medium=thankyou&utm_campaign=evelyn_15";

interface OrderData {
  firstName: string;
  email: string;
  bucket: string | null;
  upsellPurchased: boolean;
  upsellAmount: number | null;
  upsell2Purchased: boolean;
  upsell2Amount: number | null;
  // /fb Upsell 2 stone test: which bracelet she bought ("manifestation" for everyone else).
  upsell2Bracelet?: string;
  // Thank-you page deck (v1_ty_deck_2026). Absent on an older server.
  tyDeckPurchased?: boolean;
  tyDeckShipsWith?: TyDeckShip | null;
}

export default function SuccessPage() {
  const searchString = useSearch();
  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const [hasUpsell, setHasUpsell] = useState(false);
  const [hasUpsell2, setHasUpsell2] = useState(false);
  // Luna thank-you CTA target. Defaults to the plain campaign link (which drives the
  // brand-new signup flow); upgraded after the handoff call to a magic-login link for
  // buyers who already have a V2 account, or a prefilled-signup link otherwise.
  const [lunaHref, setLunaHref] = useState(`/luna?${LUNA_UTM}`);
  // Which reader the chat offer shows. The SERVER decides (handoff `persona`, from the
  // paid order); the /fb URL is only the first-paint guess so /fb buyers don't see the
  // Luna card flash first. Anything but an /fb order stays on Luna, as today.
  // /fb-tarot retarget buyer: Evelyn's brief has no chat to recall, so the card must
  // not say "she already knows your reading".
  const [tyRetarget, setTyRetarget] = useState(false);
  const [tyPersona, setTyPersona] = useState<"luna" | "evelyn">(
    currentFunnel() === "v1-fb" ? "evelyn" : "luna",
  );
  // Thank-you page deck (v1_ty_deck_2026). NONE = today's page (arm A, and every
  // failure). The box only renders next to the Evelyn card. `tyDeckBought` adds the
  // deck's row to the order list (after Yes, or on reload once bought).
  const [tyDeck, setTyDeck] = useState<TyDeckArm>(TY_DECK_NONE);
  const [tyDeckBought, setTyDeckBought] = useState<TyDeckShip | null>(null);
  const [tyDeckDemo, setTyDeckDemo] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(searchString);
    const sessionId = params.get("session_id");
    const fallbackSessionId = params.get("fallback_session_id");
    const upsellFromUrl = params.get("upsell") === "true";
    const upsell2FromUrl = params.get("upsell2") === "true";

    // Deck preview (?demo=true&tydeck=b&tyship=u1|u2|fe, or tydeck=a): the /fb page with
    // a demo order, the Evelyn card, and the box (b) or not (a). No server call at all:
    // nothing is assigned, logged or charged. Without `tydeck` this is skipped.
    const deckPreview = tyDeckPreview(searchString);
    if (deckPreview) {
      const ship = deckPreview.deck ? deckPreview.ship : null;
      setTyDeckDemo(true);
      setTyPersona("evelyn");
      setHasUpsell(ship === "u1");
      setHasUpsell2(ship === "u2");
      setOrderData({
        firstName: "Sarah",
        email: "demo@example.com",
        bucket: "love",
        upsellPurchased: ship === "u1",
        upsellAmount: null,
        upsell2Purchased: ship === "u2",
        upsell2Amount: null,
      });
      setTyDeck(deckPreview);
      return;
    }

    async function loadOrderData() {
      if (!sessionId) {
        setHasUpsell(upsellFromUrl);
        setHasUpsell2(upsell2FromUrl);
        // No order to check ⇒ no Evelyn handoff; keep today's Luna card + link.
        setTyPersona("luna");
        return;
      }

      // If this is from fallback checkout, verify and confirm the purchase first
      // Use retry logic to ensure the confirmation completes
      if (fallbackSessionId && upsellFromUrl) {
        const confirmFallback = async (attempt = 1): Promise<boolean> => {
          try {
            const res = await fetch("/api/upsell/confirm-fallback", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                originalSessionId: sessionId,
                fallbackSessionId: fallbackSessionId,
              }),
            });

            if (res.ok) {
              const data = await res.json();
              console.log("Fallback purchase confirmed:", data);
              return true;
            } else {
              const errorData = await res.json().catch(() => ({}));
              console.warn(
                `Confirm fallback attempt ${attempt} failed:`,
                res.status,
                errorData,
              );
              return false;
            }
          } catch (err) {
            console.error(`Confirm fallback attempt ${attempt} error:`, err);
            return false;
          }
        };

        // Try up to 3 times with delays
        let confirmed = await confirmFallback(1);
        if (!confirmed) {
          await new Promise((r) => setTimeout(r, 1000));
          confirmed = await confirmFallback(2);
        }
        if (!confirmed) {
          await new Promise((r) => setTimeout(r, 2000));
          confirmed = await confirmFallback(3);
        }

        if (confirmed) {
          setHasUpsell(true);
        }
      }

      // If this is from upsell2 fallback checkout, confirm that purchase too
      if (fallbackSessionId && upsell2FromUrl) {
        const confirmUpsell2Fallback = async (
          attempt = 1,
        ): Promise<boolean> => {
          try {
            const res = await fetch("/api/upsell2/confirm-fallback", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                originalSessionId: sessionId,
                fallbackSessionId: fallbackSessionId,
              }),
            });

            if (res.ok) {
              const data = await res.json();
              console.log("Upsell2 fallback purchase confirmed:", data);
              return true;
            } else {
              const errorData = await res.json().catch(() => ({}));
              console.warn(
                `Upsell2 confirm fallback attempt ${attempt} failed:`,
                res.status,
                errorData,
              );
              return false;
            }
          } catch (err) {
            console.error(
              `Upsell2 confirm fallback attempt ${attempt} error:`,
              err,
            );
            return false;
          }
        };

        let confirmed2 = await confirmUpsell2Fallback(1);
        if (!confirmed2) {
          await new Promise((r) => setTimeout(r, 1000));
          confirmed2 = await confirmUpsell2Fallback(2);
        }
        if (!confirmed2) {
          await new Promise((r) => setTimeout(r, 2000));
          confirmed2 = await confirmUpsell2Fallback(3);
        }

        if (confirmed2) {
          setHasUpsell2(true);
        }
      }

      // Fetch order details from DB
      try {
        const res = await fetch(`/api/order/details?session_id=${sessionId}`);
        const data = await res.json();
        if (data.firstName) {
          setOrderData(data);
          // Use URL flags as primary (always up-to-date from the redirect),
          // DB values as fallback (may have timing lag)
          const boughtUpsell1 = upsellFromUrl || data.upsellPurchased;
          const boughtUpsell2 = upsell2FromUrl || data.upsell2Purchased;
          setHasUpsell(boughtUpsell1);
          setHasUpsell2(boughtUpsell2);
          if (data.tyDeckPurchased === true) {
            const s = data.tyDeckShipsWith;
            setTyDeckBought(s === "u1" || s === "u2" || s === "fe" ? s : "fe");
          }

          // Track Upsell 2 on /success load (fires once per session). Both
          // paths fire a standard `Purchase` (content_category='upsell'). The
          // event_id MUST match the server's resolveStripeEventName: any
          // recognized ad funnel (fb/fb2/gdn/palm) → `upsell2_<session>`; bare
          // V1 → `upsell_u2_<session>`. Gating on currentFunnel() (not
          // isFbFunnel) keeps palm/gdn in sync with the server webhook fire —
          // otherwise the browser (upsell_u2_) and server (upsell2_) ids diverge
          // and Meta double-counts the upsell.
          if (boughtUpsell2 && sessionId) {
            const amount = (data.upsell2Amount || 4700) / 100;
            if (currentFunnel()) {
              trackUpsell2Purchase(amount, purchaseCurrency(), data.email, "Manifestation Bracelet", sessionId, { skipServerRelay: true });
            } else {
              trackUpsellPurchase(amount, purchaseCurrency(), data.email, "Manifestation Bracelet", sessionId, 'u2', { skipServerRelay: true });
            }
            trackGAdsPurchase("upsell2", amount, sessionId);
          }
        }
      } catch (err) {
        console.error("Failed to fetch order data:", err);
      }

      // Thank-you page deck (v1_ty_deck_2026): /fb English orders only. Not awaited, so
      // the Evelyn handoff below is never held up; any failure is no box (today's page).
      if (isTyDeckRoute()) {
        void fetchTyDeck(sessionId).then(setTyDeck);
      }

      // Resolve how this buyer should enter the Luna offer. Existing V2 accounts (the
      // migrated majority) get a magic-login link so they skip the "email already exists"
      // wall; not-yet-migrated buyers get a prefilled signup. Falls back to the default
      // campaign link on any error, which still works (drives the normal signup flow).
      try {
        const hres = await fetch("/api/luna-ty/handoff", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
        if (hres.ok) {
          const h = await hres.json();
          if (h.persona === "evelyn") {
            setTyPersona("evelyn");
            if (h.retarget === true) setTyRetarget(true);
            if (h.mode === "login" && h.token) {
              setLunaHref(`/evelyn?token=${encodeURIComponent(h.token)}&${EVELYN_UTM}`);
            } else {
              const q = new URLSearchParams();
              if (h.email) q.set("email", h.email);
              if (h.firstName) q.set("name", h.firstName);
              const extra = q.toString();
              setLunaHref(`/evelyn?${EVELYN_UTM}${extra ? `&${extra}` : ""}`);
            }
          } else if (h.mode === "login" && h.token) {
            setTyPersona("luna");
            setLunaHref(`/luna?token=${encodeURIComponent(h.token)}&${LUNA_UTM}`);
          } else if (h.mode === "signup") {
            setTyPersona("luna");
            const q = new URLSearchParams();
            if (h.email) q.set("email", h.email);
            if (h.firstName) q.set("name", h.firstName);
            const extra = q.toString();
            setLunaHref(`/luna?${LUNA_UTM}${extra ? `&${extra}` : ""}`);
          }
        } else {
          // Handoff failed: fall back to the Luna card and its plain link, which still
          // works (exactly today's behaviour), so a first-painted /fb visitor never sees
          // an Evelyn card pointing at Luna.
          setTyPersona("luna");
        }
      } catch (err) {
        console.error("Luna handoff failed (using default link):", err);
        setTyPersona("luna");
      }
    }

    loadOrderData();
  }, [searchString]);

  const firstName = orderData?.firstName || t("dear one");

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center p-4">
      <CosmicBackground />

      <div className="relative z-10 flex flex-col items-center gap-8 max-w-md w-full">
        <div className="w-20 h-20 bg-gradient-to-br from-emerald-500/30 to-green-600/30 rounded-full flex items-center justify-center">
          <CheckCircle className="w-10 h-10 text-emerald-400" />
        </div>

        <div className="bg-slate-900/80 backdrop-blur-sm border border-purple-500/30 rounded-2xl shadow-2xl p-8 w-full text-center">
          <h2 className="font-serif text-2xl text-white mb-2">
            {t("Thank You, {firstName}", { firstName })}
          </h2>
          <p className="text-purple-200/70 mb-4">{t("Your order is confirmed")}</p>
          <p className="text-purple-200/60 text-sm mb-6">
            {t("The moment you took action, something shifted. Most people stay curious. You chose to look.")}
          </p>

          <div className="space-y-4 text-left mb-6">
            <div className="flex items-start gap-3 p-4 bg-white/5 rounded-lg">
              <Sparkles className="w-5 h-5 text-purple-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-white font-medium">{t("Energy Clearing Ritual")}</p>
                <p className="text-purple-200/70 text-sm">
                  {t("Your personalized clearing begins tonight")}
                </p>
              </div>
            </div>

            {hasUpsell && (
              <div className="flex items-start gap-3 p-4 bg-white/5 rounded-lg">
                <Package className="w-5 h-5 text-amber-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-white font-medium">
                    {t("Protection Ritual + Volcanic Stone")}
                  </p>
                  <p className="text-purple-200/70 text-sm">
                    {t("Your charged talisman ships within 48 hours")}
                  </p>
                </div>
              </div>
            )}

            {hasUpsell2 && (
              <div className="flex items-start gap-3 p-4 bg-white/5 rounded-lg">
                <Gem className="w-5 h-5 text-yellow-400 mt-0.5 flex-shrink-0" />
                <div>
                  {/* /fb Upsell 2 stone test: a stone buyer sees her own bracelet's line
                      (English only); everyone else sees today's, unchanged. */}
                  {(() => {
                    const stone = parseU2Stone(orderData?.upsell2Bracelet);
                    return (
                      <>
                        <p className="text-white font-medium">
                          {stone ? U2_BRACELET_INFO[stone].successTitle : t("Manifestation Bracelet")}
                        </p>
                        <p className="text-purple-200/70 text-sm">
                          {stone
                            ? U2_BRACELET_INFO[stone].successLine
                            : t("Your 8-stone bracelet ships within 48 hours")}
                        </p>
                      </>
                    );
                  })()}
                </div>
              </div>
            )}

            {tyDeckBought && (
              <div className="flex items-start gap-3 p-4 bg-white/5 rounded-lg" data-testid="ty-deck-order-row">
                <Layers className="w-5 h-5 text-purple-300 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-white font-medium">{TY_DECK_COPY.orderRow}</p>
                  <p className="text-purple-200/70 text-sm">{tyDeckShipLine(tyDeckBought)}</p>
                </div>
              </div>
            )}

            <div className="flex items-start gap-3 p-4 bg-white/5 rounded-lg">
              <Mail className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-white font-medium">{t("Your Reading")}</p>
                <p className="text-purple-200/70 text-sm">
                  {t("Arrives in your inbox within 24 hours")}
                </p>
              </div>
            </div>
          </div>

          {/* Thank-you page deck (v1_ty_deck_2026, arm B): between the order list and the
              Evelyn voucher, only next to the Evelyn card. Arm A renders nothing. */}
          {tyDeck.deck && tyPersona === "evelyn" && (
            <TyDeckOffer
              ship={tyDeck.ship}
              purchased={tyDeck.purchased || tyDeckBought !== null}
              sessionId={new URLSearchParams(searchString).get("session_id")}
              email={orderData?.email ?? null}
              demo={tyDeckDemo}
              onPurchased={() => setTyDeckBought(tyDeck.ship)}
            />
          )}

          {/* Luna Voss $50 / 30-minute welcome-chat offer.
              CTA carries campaign=v1-ty-luna — the tag the server keys the
              1,800-coin (30-min) verify-time grant off of (see auth.ts
              isFromLunaThankyouOffer). utm_* params are for ad/analytics only. */}
          <div className="mt-2 mb-6 p-5 rounded-xl bg-gradient-to-br from-purple-600/20 to-indigo-600/20 border border-purple-400/40 text-left">
            <p className="text-purple-100/80 text-sm mb-3">
              {tyPersona === "evelyn"
                ? t("But before you go — your reading doesn't have to end here.")
                : t("But before you go — there's something the stars want you to know.")}
            </p>
            {tyPersona === "evelyn" ? (
              <p className="text-purple-200/70 text-sm mb-4">
                {tx("Your reading showed you the <em>what</em>. A conversation with Evelyn tells you the <em>why</em>, the <em>when</em>, and the <em>what now</em>.", { em: (c) => <em>{c}</em> })}
              </p>
            ) : (
              <p className="text-purple-200/70 text-sm mb-4">
                {tx("A general reading tells you the <em>what</em>. A conversation tells you the <em>why</em>, the <em>when</em>, and the <em>what now</em>.", { em: (c) => <em>{c}</em> })}
              </p>
            )}
            <div className="flex items-start gap-3 mb-4">
              <MessageCircle className="w-5 h-5 text-purple-300 mt-0.5 flex-shrink-0" />
              {tyPersona === "evelyn" ? (
                <p className="text-white text-sm">
                  {tx("As a welcome gift, we've reserved <gift>15 minutes of free chat</gift> for you to speak directly with <name>Evelyn Cross</name> — the reader who just read for you.", {
                    gift: (c) => <span className="font-semibold text-purple-200">{c}</span>,
                    name: (c) => <span className="font-semibold">{c}</span>,
                  })}
                </p>
              ) : (
                <p className="text-white text-sm">
                  {tx("As a welcome gift, we've reserved <gift>30 minutes of free chat (a $50 value)</gift> for you to speak directly with <name>Astrologer Luna Voss</name> — one of our most sought-after readers, known for cutting straight to the truth others tip-toe around.", {
                    gift: (c) => <span className="font-semibold text-purple-200">{c}</span>,
                    name: (c) => <span className="font-semibold">{c}</span>,
                  })}
                </p>
              )}
            </div>
            <p className="text-purple-200/70 text-sm mb-4">
              {tyPersona === "evelyn"
                ? tyRetarget
                  ? t("She knows what you came back for, so you won't have to start from the beginning.")
                  : t("She already knows your reading, so you can pick up right where you left off.")
                : t("Bring her your real question. The one you didn't put into a form.")}
            </p>

            {/* $50 gift-voucher visual (pure CSS ticket — no image asset). */}
            <div className="mb-5 flex items-stretch rounded-xl overflow-hidden border border-amber-300/50 bg-gradient-to-br from-amber-400/20 via-yellow-300/10 to-amber-500/20 shadow-lg shadow-amber-900/20">
              {/* Amount stub */}
              <div className="flex flex-col items-center justify-center px-5 py-4 bg-gradient-to-br from-amber-400/25 to-yellow-500/15">
                <span className="text-[10px] uppercase tracking-[0.2em] text-amber-200/80">
                  {tyPersona === "evelyn" ? t("Free") : t("Value")}
                </span>
                <span className="font-serif text-4xl font-bold text-amber-100 leading-none drop-shadow-sm">
                  {tyPersona === "evelyn" ? t("15 min") : "$50"}
                </span>
              </div>
              {/* Perforated divider */}
              <div className="relative flex flex-col items-center">
                <span className="w-3 h-3 rounded-full bg-slate-900 -mt-1.5" />
                <span className="flex-1 border-l-2 border-dashed border-amber-200/50" />
                <span className="w-3 h-3 rounded-full bg-slate-900 -mb-1.5" />
              </div>
              {/* Details stub */}
              <div className="flex-1 px-4 py-3 text-left">
                <div className="flex items-center gap-1.5 mb-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span className="text-[10px] uppercase tracking-[0.2em] text-amber-200/80">
                    {t("Gift Voucher")}
                  </span>
                </div>
                <p className="text-white font-semibold text-sm leading-tight">
                  {tyPersona === "evelyn" ? t("15 Minutes of Free Chat") : t("30 Minutes of Free Chat")}
                </p>
                <p className="text-amber-100/70 text-xs mt-0.5">
                  {tyPersona === "evelyn" ? t("with Evelyn Cross") : t("with Astrologer Luna Voss")}
                </p>
              </div>
            </div>

            <a
              href={lunaHref}
              data-testid={tyPersona === "evelyn" ? "link-evelyn-offer" : "link-luna-offer"}
              className="block w-full text-center bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              {tyPersona === "evelyn"
                ? t("Continue My Conversation with Evelyn →")
                : t("Start My Conversation with Luna →")}
            </a>
            <p className="text-purple-200/50 text-xs text-center mt-3">
              {tyPersona === "evelyn"
                ? t("Your 15 free minutes with Evelyn are ready whenever you are.")
                : t("Your 30 free minutes with Luna are reserved for the next 24 hours. Verify your email to lock them in.")}
            </p>
          </div>

          <p className="text-purple-200/60 text-sm mb-4">
            {t("The universe is already responding to your commitment.")}
          </p>

          <Link href="/">
            <button
              className="text-purple-400 hover:text-purple-300 font-medium transition-colors"
              data-testid="button-return-home"
            >
              {t("Return Home")}
            </button>
          </Link>
        </div>
      </div>

      <footer className="mt-8 text-white/30 text-xs text-center relative z-10">
        {t("© {getFullYear} The Seer Within. For Entertainment Purposes Only.", { getFullYear: new Date().getFullYear() })}
      </footer>
    </div>
  );
}
