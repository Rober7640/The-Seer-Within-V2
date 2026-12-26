import { useEffect, useRef, useState } from "react";
import { useSearch, useLocation } from "wouter";
import { CosmicBackground } from "../../components/CosmicBackground";
import { BackgroundMusic } from "../../components/BackgroundMusic";
import {
  UpsellCTA,
  Upsell2DownsellCTA,
  ShippingForm,
  QuickReplies,
  EvelynChatHeader,
  EvelynAvatarSlot,
  endsEvelynRun,
} from "../../components/upsell";
import { STRIPE_CHECKOUT_SHIPPING_COUNTRIES } from "@shared/shippingCountries";
import { useUpsellChat } from "../../hooks/useUpsellChat";
import { upsell1CopyForOffer } from "../../lib/backendOffers";
import { isBackendOfferKey, type BackendOfferKey } from "@shared/backendOffers";
import { track as trackPH } from "../../lib/posthog";
import { backendOfferFunnel } from "../../lib/funnel";
import { trackPurchase } from "../../lib/facebook";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Bucket } from "@shared/types";
import lavaStoneImage from "../../assets/images/lava-stone.jpg";

// The shared, session-driven /offers/upsell/welcome1 — the counterpart to
// UpsellPage.tsx (which resolves its copy from the URL prefix). This page
// resolves BOTH the offer and its Upsell-1 pitch from the booking session
// itself, so one route serves every backend offer in the deck (02, 03, …)
// without a per-offer prefix mount. It therefore ALWAYS runs backend-mode
// (`/api/backend/upsell/*`, `backendOverride: true`) and fires no V1 tracking —
// mirroring the beFunnel branch UpsellPage takes for a twin-flame URL, just
// without the URL telling it which offer that is.

interface UserData {
  firstName: string;
  email: string;
  bucket: Bucket;
  personName: string | null;
  stripeCustomerId?: string | null;
  upsell1PriceCents?: number;
  // 12's own U1 product and its downsell price. Absent for every other offer.
  upsell1Product?: string;
  upsell1DownsellCents?: number | null;
  bumpAmountCents?: number;
  // ⭐ Task 11 (spec §7): the ONLY booking session that sets this is Evelyn VSL
  // (soulmate-initials) — every other be_ offer's session has no `funnel` key, so
  // `/api/backend/upsell/user-data` reports it as null. The main-$19 Purchase fire
  // below is gated on this being exactly 'evelyn_vsl' — never broaden that check.
  funnel?: string | null;
  // Evelyn VSL's main reading price, for that same gated Purchase fire.
  mainPriceCents?: number;
  // The booking checkout's own address on a physical offer (09, 06) — what lets the
  // chat skip the shipping form. /api/backend/upsell/user-data already returns it.
  shipping?: {
    name: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postal: string;
    country: string;
  } | null;
}

export default function OffersUpsell1() {
  const searchString = useSearch();
  const [, navigate] = useLocation();
  const scrollRef = useRef<HTMLDivElement>(null);

  const [userData, setUserData] = useState<UserData | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [offer, setOffer] = useState<BackendOfferKey | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");

  // Parse URL params + fetch the booking session.
  useEffect(() => {
    const params = new URLSearchParams(searchString);
    const sid = params.get("session_id");

    if (!sid) {
      setError("Missing session");
      setIsLoading(false);
      return;
    }

    setSessionId(sid);

    async function fetchUserData() {
      try {
        const response = await fetch(
          `/api/backend/upsell/user-data?session_id=${encodeURIComponent(sid as string)}`,
        );

        if (!response.ok) {
          throw new Error("Order not found");
        }

        const data = await response.json();

        if (!isBackendOfferKey(data.offer)) {
          throw new Error("Unknown offer");
        }

        setOffer(data.offer);
        // Offer-aware lander_view: this shared page only knows its funnel once the
        // session resolves, so it fires here (App.tsx's path-based tracker can't).
        trackPH("lander_view", {
          funnel: backendOfferFunnel(data.offer),
          step: "upsell1",
          path: "/offers/upsell/welcome1",
        });
        setUserData(data);
      } catch (err) {
        setError("Could not load your session");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }

    fetchUserData();
  }, [searchString]);

  // ⭐ Main $19 Purchase (Task 11, spec §7) — fired HERE, not at /evelyn/checkout,
  // because the booking checkout's success_url for an offer with an upsell chain
  // redirects straight to THIS page (offer.upsellEntryPath) without a Purchase fire
  // of its own; this is the first client render after the money moved.
  //
  // ⛔ GATED to `userData.funnel === 'evelyn_vsl'` — the ONLY booking session that
  // sets that metadata key (server/routes/backendOffers.ts, the `piiOutOfStripe`
  // branch). Every other be_ offer's session reports `funnel: null` from
  // /api/backend/upsell/user-data, so this effect is a no-op for them — per the
  // controller ruling, broadening this check would fire a Purchase for every other
  // backend offer and must never happen.
  //
  // skipServerRelay: true (spec §7's literal instruction, SoulmateUpsellPage.tsx's
  // idiom) — safe now because server/lib/facebook.ts's resolveStripeEventName was
  // extended (this task) to resolve `be_soulmate_initials` → Purchase ONLY when
  // `metadata.funnel === 'evelyn_vsl'` (every other be_ offer still resolves to
  // null and stays walled off). The webhook's checkout.session.completed handler
  // fires that CAPI Purchase with the same deterministic `purchase_<sessionId>`
  // event id this browser fire uses, so the two dedup cleanly.
  //
  // pixelFunnel: 'evelyn' because this page is shared across every be_ offer at
  // ONE url (/offers/upsell/welcome1) — the default path-based pixel lookup
  // would resolve to 'default', not the Evelyn pixel entry, once the operator
  // supplies a pixel id distinct from default's (see fbPixelConfig.ts's TODO).
  // Passing the funnel explicitly keeps this fire on the right pixel regardless.
  useEffect(() => {
    if (!userData || !sessionId) return;
    if (userData.funnel !== "evelyn_vsl") return;

    const dedupKey = `evelyn_vsl_purchase_fired_${sessionId}`;
    if (sessionStorage.getItem(dedupKey)) return;
    sessionStorage.setItem(dedupKey, "1");

    const mainCents = userData.mainPriceCents ?? 1900;
    const bumpCents = userData.bumpAmountCents ?? 0;
    trackPurchase(
      (mainCents + bumpCents) / 100,
      "USD",
      userData.email,
      "Soulmate Initials Reading",
      sessionId,
      { skipServerRelay: true, pixelFunnel: "evelyn" },
    );
  }, [userData, sessionId]);

  const copy = offer ? upsell1CopyForOffer(offer) : null;

  // Use the upsell chat hook — pinned to backend-mode + this offer's pitch, so
  // it always hits /api/backend/upsell/* and never the V1 endpoints.
  const {
    messages,
    isTyping,
    showQuickReplies,
    quickReplies,
    inputEnabled,
    showCTA,
    showShippingForm,
    isProcessing,
    isComplete,
    upsellPriceLabel,
    acceptLabel,
    ctaReassurance,
    showDownsellCTA,
    downsellPriceLabel,
    downsellAcceptLabel,
    downsellDeclineLabel,
    downsellReassurance,
    handleDownsellAccept,
    handleDownsellDecline,
    showContinue,
    continueLabel,
    handleContinue,
    handleUserInput,
    handleQuickReply,
    handleAccept,
    handleDecline,
    handleShippingSubmit,
  } = useUpsellChat({
    userData,
    sessionId,
    enabled: !!userData && !!copy && !error,
    lavaStoneImage,
    copyOverride: copy ?? undefined,
    backendOverride: true,
    offer: offer ?? undefined, // so PostHog events carry funnel = this offer, not the URL path
  });

  // Auto-scroll to bottom. Same footer-grower deps as UpsellPage.tsx.
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, isTyping, showQuickReplies, showContinue, showCTA, showDownsellCTA, showShippingForm]);

  // On completion (accept-and-shipped OR decline, the hook sets isComplete for
  // both — see useUpsellChat's DECLINED/COMPLETE stages), carry the session
  // into Upsell 2's shared page. The offer travels implicitly: welcome2 re-reads
  // it from the same booking session.
  useEffect(() => {
    if (isComplete && sessionId) {
      navigate(`/offers/upsell/welcome2?session_id=${encodeURIComponent(sessionId)}`);
    }
  }, [isComplete, sessionId, navigate]);

  // Handle free text input
  const handleSubmitInput = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim() && inputEnabled) {
      handleUserInput(inputValue.trim());
      setInputValue("");
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen relative flex items-center justify-center">
        <CosmicBackground />
        <div className="text-white/60 animate-pulse flex items-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          Loading your session...
        </div>
      </div>
    );
  }

  // Error state — missing/invalid session, unpaid order, or an unrecognised
  // offer key. Mirrors UpsellPage.tsx's error branch.
  if (error) {
    return (
      <div className="min-h-screen relative flex items-center justify-center">
        <CosmicBackground />
        <div className="text-center">
          <p className="text-white/60 mb-4">{error}</p>
          <button
            onClick={() => navigate("/")}
            className="text-purple-400 hover:text-purple-300 transition-colors"
          >
            Return home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-dvh relative flex flex-col" data-testid="page-upsell">
      <CosmicBackground />
      {/* Pinned top-right, ALWAYS. These /offers/upsell/ pages always render in
          the pinned h-dvh shell, so the toggle must sit clear of the footer —
          at the default `fixed bottom-4 right-4` it overlaps and wins the tap on
          the last ~11-13% of the decline / shipping-submit buttons (see
          BackgroundMusic.tsx's doc comment). Unlike UpsellPage.tsx this is not
          derived from isTwinFlameOffer(), which cannot resolve on a
          prefix-agnostic route — the pinned shell is unconditional here. */}
      <BackgroundMusic positionClass="absolute top-2 right-3" />

      {/* Header — Evelyn's face, so the buyer sees who's talking. */}
      <EvelynChatHeader volumeTestId="icon-volume" />

      {/* Chat Container */}
      <div
        ref={scrollRef}
        className="relative z-10 flex-1 min-h-0 overflow-y-auto px-4 py-6 space-y-4 scroll-smooth"
        data-testid="container-chat"
      >
        <div className="max-w-lg mx-auto space-y-4">
          {/* Date */}
          <div className="text-center text-xs text-gray-400 my-4">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              hour: "numeric",
              minute: "numeric",
            })}
          </div>

          {/* Messages */}
          {messages.map((msg, i) => (
            <div
              key={msg.id}
              className={`flex w-full ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              data-testid={`message-${msg.role}-${msg.id}`}
            >
              {msg.role !== "user" && <EvelynAvatarSlot show={endsEvelynRun(messages, i, isTyping)} />}
              {msg.role === "image" ? (
                <div className="max-w-[70%] rounded-2xl overflow-hidden shadow-lg border border-purple-200/30">
                  <img
                    src={msg.content}
                    alt={copy?.shippingLabel ?? "Volcanic lava stone bracelet"}
                    className="w-full h-auto"
                  />
                </div>
              ) : (
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm text-sm md:text-base leading-relaxed ${
                    msg.role === "user"
                      ? "bg-purple-600 text-white rounded-br-none"
                      : "bg-white text-gray-800 border border-gray-100 rounded-bl-none"
                  }`}
                >
                  {msg.content}
                </div>
              )}
            </div>
          ))}

          {/* Typing Indicator */}
          {isTyping && (
            <div
              className="flex justify-start w-full animate-fade-in"
              data-testid="indicator-typing"
            >
              <EvelynAvatarSlot show />
              <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-none px-4 py-3 shadow-sm flex items-center gap-1">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Elements — only render footer when something inside it is visible.
          showDownsellCTA is only ever true on an offer with a U1 downsell (12). */}
      {(showQuickReplies || showContinue || (inputEnabled && !showCTA && !showShippingForm) || showCTA || showDownsellCTA || showShippingForm) && (
      <div className="relative z-10 shrink-0 bg-black/30 backdrop-blur-sm border-t border-white/10">
        {/* Continue tap — one button, no branch, nothing captured. */}
        {showContinue && (
          <QuickReplies
            replies={[{ text: continueLabel, value: "continue" }]}
            onSelect={handleContinue}
            disabled={isTyping}
          />
        )}

        {/* Quick Replies */}
        {showQuickReplies && (
          <QuickReplies
            replies={quickReplies}
            onSelect={handleQuickReply}
            disabled={isTyping}
          />
        )}

        {/* Free Text Input */}
        {inputEnabled && !showCTA && !showShippingForm && (
          <form
            onSubmit={handleSubmitInput}
            className="p-4 pt-0"
            data-testid="form-chat-input"
          >
            <div className="flex gap-2 max-w-lg mx-auto">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Or type your response..."
                disabled={isTyping}
                className="flex-1 bg-white/10 border-white/20 text-white placeholder:text-white/40"
                data-testid="input-chat"
              />
              <Button
                type="submit"
                disabled={isTyping || !inputValue.trim()}
                size="sm"
                data-testid="button-send"
              >
                Send
              </Button>
            </div>
          </form>
        )}

        {/* CTA Buttons */}
        {showCTA && (
          <div className="max-w-lg mx-auto">
            <UpsellCTA
              onAccept={handleAccept}
              onDecline={handleDecline}
              isProcessing={isProcessing}
              priceLabel={upsellPriceLabel}
              acceptLabel={acceptLabel}
              reassurance={ctaReassurance}
              priceNoteItem={copy?.priceNoteItem}
            />
          </div>
        )}

        {/* The optional U1 downsell (12). Never shown for an offer without one. */}
        {showDownsellCTA && (
          <div className="max-w-lg mx-auto">
            <Upsell2DownsellCTA
              onAccept={handleDownsellAccept}
              onDecline={handleDownsellDecline}
              isProcessing={isProcessing}
              acceptLabel={downsellAcceptLabel}
              declineLabel={downsellDeclineLabel}
              reassurance={downsellReassurance}
              priceNote={`${downsellPriceLabel} includes ${copy?.priceNoteItem ?? 'charged stone'} + free shipping`}
            />
          </div>
        )}

        {/* Shipping Form */}
        {showShippingForm && (
          <div className="max-w-lg mx-auto p-4">
            <ShippingForm
              defaultName={userData?.firstName || ""}
              productLabel={copy?.shippingLabel}
              countries={STRIPE_CHECKOUT_SHIPPING_COUNTRIES}
              onSubmit={handleShippingSubmit}
            />
          </div>
        )}
      </div>
      )}
    </div>
  );
}
