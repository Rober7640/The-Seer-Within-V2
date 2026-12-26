import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import type { Bucket } from "@shared/types";
import { calculateTypingDelay, sleep, generateId } from "@/lib/typing";
import { t } from "@/lib/i18n";

import {
  Upsell2Stage,
  QuickReply,
  personalizeMessages,
  personalizeMessage,
} from "@/lib/upsell2Messages";
// Questions 1, 2 and 3, their buttons, their AFTER branches and the typed-answer matching
// come from the resolved copy, falling back to V1's shared constants when the copy sets none
// (V1, the retarget copy and every backend offer). Only the /fb Upsell 2 copy test's arm B
// (v1_fb_u2_copy_2026) asks its own.
import {
  upsell2Question1,
  upsell2Question2,
  upsell2Question3,
  upsell2Intent,
} from "@/lib/upsellCopy/questions";
// The buy step, the two AI fallback lines and the reading request read the copy too, with
// today's text and today's request body as the defaults (lib/upsellCopy/upsell2Fields.ts).
import {
  buyStepLines,
  upsell2ReadingBody,
  UPSELL2_ACCEPT_BUBBLE,
  UPSELL2_PERSONALIZE_FALLBACK,
  UPSELL2_REVEAL_FALLBACK,
} from "@/lib/upsellCopy/upsell2Fields";
import {
  upsell2Copy,
  displayName,
  type Upsell2Chain,
  type Upsell2Copy,
} from "@/lib/backendOffers";
import { reusableUpsellShipping } from "@/lib/upsellShipping";
import { upsell2BackendProduct, upsell2PhProduct } from "@/lib/upsell2Product";
import { backendOfferFunnel, currentFunnel, getPostHogFunnel, isTwinFlameOffer } from "@/lib/funnel";
import type { BackendOfferKey } from "@shared/backendOffers";
import { track as trackPH } from "@/lib/posthog";
import { tarotEventProps } from "@/lib/tarotAttribution";
import { laneEventProps } from "@/lib/laneAttribution";
import { getTrackdeskClickId } from "@/lib/facebook";

// Fire the Trackdesk upsell-2 affiliate conversion from the browser. Backup to
// the server-side fire in /api/upsell2/charge — same externalId so Trackdesk
// dedups the pair down to one conversion.
function fireTrackdeskUpsell2(sessionId: string, dollars: number, email?: string) {
  if (typeof window.trackdesk !== "function") return;
  window.trackdesk("the-seer-within", "conversion", {
    conversionType: "upsell2",
    amount: { value: String(dollars) },
    externalId: `${sessionId}_upsell2`,
    customerId: email,
    currencyCode: "USD",
  });
}

export interface Message {
  id: string;
  role: "user" | "bot" | "image";
  content: string;
}

interface ShippingAddress {
  name: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postal: string;
  country: string;
}

interface UserData {
  firstName: string;
  email: string;
  bucket: Bucket;
  concern: string;
  personName: string | null;
  upsellPurchased: boolean;
  hasShipping: boolean;
  shipping: ShippingAddress | null;
  // 14's own U2 product. Absent for every other offer and for V1.
  upsell2Product?: string;
}

interface UseUpsell2ChatProps {
  userData: UserData | null;
  sessionId: string | null;
  enabled: boolean;
  braceletImage?: string;
  // Injected copy/backend-mode for shared /offers/upsell/ pages. Both default to
  // undefined, which preserves today's URL-based resolution exactly (V1 + 02).
  copyOverride?: Upsell2Copy;
  backendOverride?: boolean;
  // The booking-session offer, so PostHog events carry the RIGHT funnel derived from
  // the offer (not the URL path). Shared /offers/upsell/ pages pass this; V1/legacy
  // callers omit it and fall back to path-based resolution.
  offer?: BackendOfferKey;
}

export function useUpsell2Chat({
  userData,
  sessionId,
  enabled,
  braceletImage,
  copyOverride,
  backendOverride,
  offer,
}: UseUpsell2ChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [stage, setStage] = useState<Upsell2Stage>("INIT");
  const [isTyping, setIsTyping] = useState(false);
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>([]);
  const [inputEnabled, setInputEnabled] = useState(false);
  const [showCTA, setShowCTA] = useState(false);
  const [showDownsellCTA, setShowDownsellCTA] = useState(false);
  const [showShippingForm, setShowShippingForm] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [upsell2Bought, setUpsell2Bought] = useState(false);
  // The backend charge's PaymentIntent id, so the BE shipping call can stamp the
  // address onto it. Null on the V1 path (V1 saves shipping by session id instead).
  const [upsell2PaymentId, setUpsell2PaymentId] = useState<string | null>(null);
  const [objectionCount, setObjectionCount] = useState(0);

  const [showContinue, setShowContinue] = useState(false);
  const [continueLabel, setContinueLabel] = useState("");
  const pendingStageRef = useRef<Upsell2Stage | null>(null);

  const hasStartedRef = useRef(false);

  // Which funnel's path opens this page is running — V1's everywhere except the
  // backend deck's offer 02. Everything from UPSELL2_GAP onward is V1's in both
  // cases. Resolved once; the URL cannot change mid-chat.
  const copy = useMemo(
    () => copyOverride ?? upsell2Copy(),
    [copyOverride],
  );
  const isPathA = userData?.upsellPurchased === true;
  // /fb Upsell 2 stone test (v1_fb_u2_stone_2026): the bracelet this script sells rides every
  // V1 charge request, so she is charged for and shipped the bracelet she saw. Every other
  // copy sets none ⇒ no key at all, and the request bodies are byte-identical to today's.
  const braceletBody = useMemo(
    () => (copy.bracelet ? { bracelet: copy.bracelet } : {}),
    [copy],
  );
  // The same, on the PostHog events (stone arms only; every other event is unchanged).
  const braceletProps = braceletBody;
  // The photo after INTRODUCE: the stone's own, else the page's (today's eight-stone photo).
  const introImage = copy.braceletImage ?? braceletImage;
  // The backend product this page charges, and its PostHog name. `be_bracelet` /
  // `manifestation_bracelet` unless the offer has its own U2 product (14).
  const beProduct = upsell2BackendProduct(userData);
  const phProduct = upsell2PhProduct(userData);

  // "Friend" is the placeholder /api/upsell/user-data stamps when checkout
  // carried no name — every offer-02 order. "dear" is the better fallback.
  const firstName = displayName(userData?.firstName, copy.placeholderNames);

  const p = useCallback(
    (msgs: string[]) =>
      personalizeMessages(
        msgs,
        firstName,
        userData?.personName || undefined,
      ),
    [firstName, userData],
  );

  const pMsg = useCallback(
    (msg: string) =>
      personalizeMessage(
        msg,
        firstName,
        userData?.personName || undefined,
      ),
    [firstName, userData],
  );

  const sendBotMessage = useCallback(async (content: string) => {
    setIsTyping(true);
    await sleep(calculateTypingDelay(content));
    setIsTyping(false);
    setMessages((prev) => [
      ...prev,
      { id: generateId(), role: "bot", content },
    ]);
    await sleep(800 + Math.random() * 400);
  }, []);

  const sendBotMessages = useCallback(
    async (contents: string[]) => {
      for (const content of contents) {
        await sendBotMessage(content);
      }
    },
    [sendBotMessage],
  );

  const sendImageMessage = useCallback(async (src: string) => {
    setIsTyping(true);
    await sleep(1200);
    setIsTyping(false);
    setMessages((prev) => [
      ...prev,
      { id: generateId(), role: "image", content: src },
    ]);
    await sleep(800);
  }, []);

  const addUserMessage = useCallback((content: string) => {
    setMessages((prev) => [
      ...prev,
      { id: generateId(), role: "user", content },
    ]);
  }, []);

  const resetUI = useCallback(() => {
    setShowContinue(false);
    setShowQuickReplies(false);
    setInputEnabled(false);
    setShowCTA(false);
    setShowDownsellCTA(false);
    setShowShippingForm(false);
  }, []);

  const fetchClaudeReading = useCallback(
    async (
      type: "manifest_reveal" | "manifest_personalize",
    ): Promise<string[]> => {
      if (!userData) return [];
      try {
        const response = await fetch("/api/upsell2/reading", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // The /fb Upsell 2 copy test's arm B asks for its own prompt pair. Unset (every
          // other buyer) ⇒ no `copy` key at all, so the body is byte-identical to today's.
          body: upsell2ReadingBody(type, userData, copy.aiPrompts),
        });
        const data = await response.json();
        return data.messages || [];
      } catch (error) {
        console.error("Claude reading error:", error);
        return [];
      }
    },
    [userData, copy],
  );

  const processStage = useCallback(
    async (targetStage: Upsell2Stage, responseKey?: string) => {
      if (!userData) return;

      setStage(targetStage);
      resetUI();

      // Move on from `from` — unless the copy marks it as a pause, in which case
      // hold and show a one-button CONTINUE tap. It asks nothing and branches
      // nowhere; it exists so a ~50-message flow doesn't arrive as one broadcast.
      const advance = (from: keyof Upsell2Chain) => {
        const next = copy.chain[from];
        const pause = copy.pauses[from];
        if (pause) {
          pendingStageRef.current = next;
          setContinueLabel(pause);
          setShowContinue(true);
          return;
        }
        processStage(next);
      };

      switch (targetStage) {
        case "PATH_A_OPEN":
          await sendBotMessages(p(copy.PATH_A_OPEN));
          advance("PATH_A_OPEN");
          break;

        case "PATH_B_OPEN":
          await sendBotMessages(p(copy.PATH_B_OPEN));
          advance("PATH_B_OPEN");
          break;

        // ⚠ Offer 02 ships STATIC copy here instead of calling Claude. The
        // prompt interpolates her stated desire, a field 02 never collects — it
        // would go out as an empty string with the model left to invent one, and
        // the prompt's own framing ("the clearing ritual she purchased") is
        // wrong for a tarot buyer. Its reveal comes from the fixed spread.
        case "MANIFEST_REVEAL": {
          setStage("WAITING_REVEAL");
          if (copy.REVEAL) {
            await sendBotMessages(p(copy.REVEAL));
          } else {
            const revealMsgs = await fetchClaudeReading("manifest_reveal");
            if (revealMsgs.length > 0) {
              await sendBotMessages(p(revealMsgs));
            } else {
              await sendBotMessage(
                pMsg(
                  copy.revealFallback ?? UPSELL2_REVEAL_FALLBACK,
                ),
              );
            }
          }
          advance("MANIFEST_REVEAL");
          break;
        }

        case "GAP":
          await sendBotMessages(p(copy.GAP));
          advance("GAP");
          break;

        case "QUESTION_1":
          await sendBotMessage(pMsg(upsell2Question1(copy).question));
          setQuickReplies(upsell2Question1(copy).replies);
          setShowQuickReplies(true);
          setInputEnabled(true);
          setStage("WAITING_Q1");
          break;

        case "AFTER_Q1": {
          const after1 = upsell2Question1(copy).after;
          const q1Response = after1[responseKey || "default"] || after1.default;
          await sendBotMessages(p(q1Response));
          advance("AFTER_Q1");
          break;
        }

        case "INTRODUCE":
          await sendBotMessages(p(copy.INTRODUCE));
          if (introImage) {
            await sendImageMessage(introImage);
          }
          advance("INTRODUCE");
          break;

        case "STONES":
          await sendBotMessages(p(copy.STONES));
          advance("STONES");
          break;

        case "QUESTION_2":
          await sendBotMessage(pMsg(upsell2Question2(copy).question));
          setQuickReplies(upsell2Question2(copy).replies);
          setShowQuickReplies(true);
          setInputEnabled(true);
          setStage("WAITING_Q2");
          break;

        case "AFTER_Q2": {
          const after2 = upsell2Question2(copy).after;
          const q2Response = after2[responseKey || "default"] || after2.default;
          await sendBotMessages(p(q2Response));
          advance("AFTER_Q2");
          break;
        }

        case "MANIFEST_PERSONALIZE": {
          setStage("WAITING_PERSONALIZE");
          if (copy.PERSONALIZE) {
            await sendBotMessages(p(copy.PERSONALIZE));
          } else {
            const personalizeMsgs = await fetchClaudeReading(
              "manifest_personalize",
            );
            if (personalizeMsgs.length > 0) {
              await sendBotMessages(p(personalizeMsgs));
            } else {
              await sendBotMessage(
                pMsg(
                  copy.personalizeFallback ?? UPSELL2_PERSONALIZE_FALLBACK,
                ),
              );
            }
          }
          advance("MANIFEST_PERSONALIZE");
          break;
        }

        case "RITUAL_INSTRUCTION":
          await sendBotMessages(p(copy.RITUAL_INSTRUCTION));
          if (isPathA) {
            await sendBotMessage(pMsg(copy.RITUAL_PATH_A_EXTRA));
          }
          advance("RITUAL_INSTRUCTION");
          break;

        case "WHAT_RECEIVE":
          await sendBotMessages(p(copy.WHAT_RECEIVE));
          advance("WHAT_RECEIVE");
          break;

        case "QUESTION_3":
          await sendBotMessage(pMsg(upsell2Question3(copy).question));
          setQuickReplies(upsell2Question3(copy).replies);
          setShowQuickReplies(true);
          setInputEnabled(true);
          setStage("WAITING_Q3");
          break;

        case "AFTER_Q3": {
          const after3 = upsell2Question3(copy).after;
          const q3Response = after3[responseKey || "default"] || after3.default;
          await sendBotMessages(p(q3Response));
          advance("AFTER_Q3");
          break;
        }

        case "SOCIAL_PROOF":
          await sendBotMessages(p(copy.SOCIAL_PROOF));
          advance("SOCIAL_PROOF");
          break;

        case "PRICE":
          await sendBotMessages(p(copy.PRICE));
          advance("PRICE");
          break;

        case "URGENCY":
          await sendBotMessages(p(copy.URGENCY));
          await sleep(800);
          setShowCTA(true);
          setStage("CTA");
          break;

        case "OBJECTION_1":
          setObjectionCount(1);
          await sendBotMessages(p(copy.DOWNSELL));
          await sleep(800);
          setShowDownsellCTA(true);
          setStage("DOWNSELL_CTA");
          break;

        case "DECLINED":
          await sendBotMessages(p(copy.SOFT_DECLINE));
          setIsComplete(true);
          break;

        case "COMPLETE":
          await sendBotMessages(p(copy.SHIPPING_CONFIRMED));
          setIsComplete(true);
          break;
      }
    },
    [
      userData,
      copy,
      p,
      pMsg,
      sendBotMessage,
      sendBotMessages,
      sendImageMessage,
      resetUI,
      fetchClaudeReading,
      isPathA,
      introImage,
    ],
  );

  const handleUserInput = useCallback(
    async (input: string) => {
      addUserMessage(input);
      resetUI();

      if (stage === "WAITING_Q1") {
        const intent = upsell2Intent(copy, 1)(input);
        await processStage("AFTER_Q1", intent);
      } else if (stage === "WAITING_Q2") {
        const intent = upsell2Intent(copy, 2)(input);
        await processStage("AFTER_Q2", intent);
      } else if (stage === "WAITING_Q3") {
        const intent = upsell2Intent(copy, 3)(input);
        await processStage("AFTER_Q3", intent);
      }
    },
    [stage, copy, addUserMessage, resetUI, processStage],
  );

  // The CONTINUE tap — see useUpsellChat. Asks nothing, branches nowhere.
  const handleContinue = useCallback(async () => {
    const next = pendingStageRef.current;
    if (!next) return;
    pendingStageRef.current = null;
    setShowContinue(false);
    addUserMessage(continueLabel);
    await processStage(next);
  }, [continueLabel, addUserMessage, processStage]);

  const handleQuickReply = useCallback(
    (reply: QuickReply) => {
      handleUserInput(reply.text);
    },
    [handleUserInput],
  );

  const handleAccept = useCallback(async () => {
    if (!sessionId || !userData) return;

    setShowCTA(false);
    setIsProcessing(true);
    addUserMessage(copy.acceptLabel ?? t(UPSELL2_ACCEPT_BUBBLE));

    // Tab-scoped tarot attribution, gated on the funnel so a palm/fb upsell in the
    // same tab can never pick up tarot properties. No-op for every other funnel.
    const tarot = getPostHogFunnel() === "tarot" ? tarotEventProps() : undefined;

    trackPH("upsell_accepted", {
      funnel: offer ? backendOfferFunnel(offer) : (getPostHogFunnel() ?? "unknown"),
      // Belief lane for the tab (/fb?lane=<id>); empty for every other funnel.
      ...laneEventProps(),
      step: "upsell2",
      product: phProduct,
      ...braceletProps,
      // U2 has two prices ($47 full / $30 downsell) that were previously
      // indistinguishable on this event. The downsell accept fired nothing at all.
      price_tier: "full",
      sign: tarot?.deck,
      ...(tarot ?? {}),
    });

    // Backend charges its OWN endpoint (be_bracelet → list 6972556, no tracking),
    // NO trackdeskClickId. V1's path/body is byte-identical.
    const beFunnel = backendOverride ?? isTwinFlameOffer();

    try {
      const response = await fetch(
        beFunnel ? "/api/backend/upsell/charge" : "/api/upsell2/charge",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            beFunnel
              ? {
                  checkoutSessionId: sessionId,
                  email: userData.email,
                  product: beProduct,
                  tier: "full",
                }
              : {
                  checkoutSessionId: sessionId,
                  email: userData.email,
                  firstName: userData.firstName,
                  type: "full",
                  funnel: currentFunnel(),
                  trackdeskClickId: getTrackdeskClickId(),
                  ...braceletBody,
                },
          ),
        },
      );

      const result = await response.json();

      if (result.success) {
        setUpsell2Bought(true);
        setUpsell2PaymentId(result.paymentIntentId ?? null);
        if (!beFunnel) fireTrackdeskUpsell2(sessionId, 47, userData.email);
        // ⭐ Two ways she already has an address on file: V1's Path A (she gave one on
        // Upsell 1), or a physical backend offer whose checkout took one before she paid
        // (09, 06). Either way, do not ask again (Joel, 2026-09-16: "skip"). Neither ⇒
        // the shipping form, exactly as before.
        const reuse = reusableUpsellShipping({
          backend: beFunnel,
          offer,
          shipping: userData.shipping,
        });
        if (reuse || (isPathA && userData.hasShipping)) {
          // Backend Path A: she reused her Upsell 1 address, so no form showed —
          // stamp it on THIS (bracelet) PaymentIntent too, so the shipper reads it
          // off both payments. V1 keeps shipping in its DB, so it needs nothing here.
          // Non-fatal: she has paid, and Upsell 1 already carries the address.
          if (beFunnel && userData.shipping && result.paymentIntentId) {
            await fetch("/api/backend/upsell/shipping", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                paymentIntentId: result.paymentIntentId,
                address: userData.shipping,
              }),
            }).catch(() => {});
          }
          // $47 accept: arm B of the /fb Upsell 2 copy test adds one bubble after bubble 1
          // (copy.fullPriceSuccessExtra). Unset ⇒ the very same lines as before.
          await sendBotMessages(p(buyStepLines(copy.SUCCESS_HAS_SHIPPING, copy, "full")));
          setIsProcessing(false);
          await processStage("COMPLETE");
        } else {
          await sendBotMessages(p(buyStepLines(copy.SUCCESS_NEEDS_SHIPPING, copy, "full")));
          setIsProcessing(false);
          setShowShippingForm(true);
          setStage("SHIPPING");
        }
      } else if (result.fallback && beFunnel) {
        // Off-session charge on her saved card was declined (Indian/3DS cards) → send
        // her to a HOSTED Stripe checkout for the SAME be_bracelet upsell, where she can
        // authenticate and pay (A7). Webhook records + fires PostHog on success.
        trackPH("upsell_fallback_redirect", {
          funnel: offer ? backendOfferFunnel(offer) : (getPostHogFunnel() ?? "unknown"),
          // Belief lane for the tab (/fb?lane=<id>); empty for every other funnel.
          ...laneEventProps(),
          step: "upsell2",
          product: beProduct,
        });
        await sendBotMessage(t("Let me set up a secure payment page for you..."));
        const fallbackResponse = await fetch("/api/backend/upsell/fallback-checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ checkoutSessionId: sessionId, email: userData.email, product: beProduct }),
        });
        const { url } = await fallbackResponse.json().catch(() => ({}) as { url?: string });
        if (url) {
          window.location.href = url;
        } else {
          await sendBotMessage(
            "That didn't go through, dear. Give it a moment and try once more.",
          );
          setIsProcessing(false);
          setShowCTA(true);
        }
      } else if (result.fallback) {
        // 1-click off-session charge declined → hosted Stripe checkout. See the
        // matching event in useUpsellChat: this is where a payment failure becomes
        // distinguishable from an abandoned page.
        trackPH("upsell_fallback_redirect", {
          funnel: offer ? backendOfferFunnel(offer) : (getPostHogFunnel() ?? "unknown"),
          // Belief lane for the tab (/fb?lane=<id>); empty for every other funnel.
          ...laneEventProps(),
          step: "upsell2",
          product: "manifestation_bracelet",
          ...braceletProps,
          price_tier: "full",
          sign: tarot?.deck,
          ...(tarot ?? {}),
        });

        await sendBotMessage(t("Let me set up a secure payment page for you..."));

        const fallbackResponse = await fetch("/api/upsell2/fallback-checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: userData.email,
            firstName: userData.firstName,
            bucket: userData.bucket,
            originalSessionId: sessionId,
            type: "full",
            funnel: currentFunnel(),
            trackdeskClickId: getTrackdeskClickId(),
            ...braceletBody,
          }),
        });

        const { url } = await fallbackResponse.json();
        if (url) {
          window.location.href = url;
        }
      }
    } catch (error) {
      console.error("Upsell2 error:", error);
      await sendBotMessage(t("Something went wrong. Let me try another way..."));
      setIsProcessing(false);
      setShowCTA(true);
    }
  }, [
    sessionId,
    userData,
    addUserMessage,
    sendBotMessage,
    sendBotMessages,
    p,
    processStage,
    isPathA,
    copy,
    backendOverride,
    offer,
    braceletBody,
    beProduct,
    phProduct,
  ]);

  const handleDecline = useCallback(async () => {
    setShowCTA(false);

    if (objectionCount === 0) {
      addUserMessage(t("Not right now"));
      await processStage("OBJECTION_1");
    } else {
      addUserMessage(t("No thanks"));
      const tarot = getPostHogFunnel() === "tarot" ? tarotEventProps() : undefined;
      trackPH("upsell_declined", {
        funnel: offer ? backendOfferFunnel(offer) : (getPostHogFunnel() ?? "unknown"),
        // Belief lane for the tab (/fb?lane=<id>); empty for every other funnel.
        ...laneEventProps(),
        step: "upsell2",
        product: phProduct,
        ...braceletProps,
        price_tier: "full",
        sign: tarot?.deck,
        ...(tarot ?? {}),
      });
      await processStage("DECLINED");
    }
  }, [addUserMessage, processStage, objectionCount, braceletProps, phProduct]);

  const handleDownsellAccept = useCallback(async () => {
    if (!sessionId || !userData) return;

    setShowDownsellCTA(false);
    setIsProcessing(true);
    addUserMessage(t("Yes, send me the bracelet for $30"));

    // The $30 downsell accept previously fired NOTHING — the buyer vanished from the
    // client funnel and only reappeared on the server-side purchase_completed, so the
    // full-vs-downsell take-rate was not measurable before the charge.
    const tarot = getPostHogFunnel() === "tarot" ? tarotEventProps() : undefined;
    trackPH("upsell_accepted", {
      funnel: offer ? backendOfferFunnel(offer) : (getPostHogFunnel() ?? "unknown"),
      // Belief lane for the tab (/fb?lane=<id>); empty for every other funnel.
      ...laneEventProps(),
      step: "upsell2",
      product: phProduct,
      ...braceletProps,
      price_tier: "downsell",
      sign: tarot?.deck,
      ...(tarot ?? {}),
    });

    // Backend: downsell charge on be_bracelet at $30, no tracking / no trackdesk id.
    const beFunnel = backendOverride ?? isTwinFlameOffer();

    try {
      const response = await fetch(
        beFunnel ? "/api/backend/upsell/charge" : "/api/upsell2/charge",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            beFunnel
              ? {
                  checkoutSessionId: sessionId,
                  email: userData.email,
                  product: beProduct,
                  tier: "downsell",
                }
              : {
                  checkoutSessionId: sessionId,
                  email: userData.email,
                  firstName: userData.firstName,
                  type: "downsell",
                  funnel: currentFunnel(),
                  trackdeskClickId: getTrackdeskClickId(),
                  ...braceletBody,
                },
          ),
        },
      );

      const result = await response.json();

      if (result.success) {
        setUpsell2Bought(true);
        setUpsell2PaymentId(result.paymentIntentId ?? null);
        if (!beFunnel) fireTrackdeskUpsell2(sessionId, 30, userData.email);
        // See the matching branch in handleAccept — the downsell ships the same object to
        // the same woman, so it must not ask for an address she has already given.
        const reuse = reusableUpsellShipping({
          backend: beFunnel,
          offer,
          shipping: userData.shipping,
        });
        if (reuse || (isPathA && userData.hasShipping)) {
          // Backend Path A: she reused her Upsell 1 address, so no form showed —
          // stamp it on THIS (bracelet) PaymentIntent too, so the shipper reads it
          // off both payments. V1 keeps shipping in its DB, so it needs nothing here.
          // Non-fatal: she has paid, and Upsell 1 already carries the address.
          if (beFunnel && userData.shipping && result.paymentIntentId) {
            await fetch("/api/backend/upsell/shipping", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                paymentIntentId: result.paymentIntentId,
                address: userData.shipping,
              }),
            }).catch(() => {});
          }
          // $30 accept: never arm B's extra "I'll set it tonight" bubble (the downsell
          // bracelet is not set to her wish tonight). Same lines as before for every copy.
          await sendBotMessages(p(buyStepLines(copy.SUCCESS_HAS_SHIPPING, copy, "downsell")));
          setIsProcessing(false);
          await processStage("COMPLETE");
        } else {
          await sendBotMessages(p(buyStepLines(copy.SUCCESS_NEEDS_SHIPPING, copy, "downsell")));
          setIsProcessing(false);
          setShowShippingForm(true);
          setStage("SHIPPING");
        }
      } else if (result.fallback && beFunnel) {
        // Off-session charge declined (Indian/3DS cards) → hosted Stripe checkout for the
        // be_bracelet DOWNSELL, where she can authenticate and pay (A7).
        trackPH("upsell_fallback_redirect", {
          funnel: offer ? backendOfferFunnel(offer) : (getPostHogFunnel() ?? "unknown"),
          // Belief lane for the tab (/fb?lane=<id>); empty for every other funnel.
          ...laneEventProps(),
          step: "upsell2",
          product: beProduct,
          price_tier: "downsell",
        });
        await sendBotMessage(t("Let me set up a secure payment page for you..."));
        const fallbackResponse = await fetch("/api/backend/upsell/fallback-checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ checkoutSessionId: sessionId, email: userData.email, product: beProduct, tier: "downsell" }),
        });
        const { url } = await fallbackResponse.json().catch(() => ({}) as { url?: string });
        if (url) {
          window.location.href = url;
        } else {
          await sendBotMessage(
            "That didn't go through, dear. Give it a moment and try once more.",
          );
          setIsProcessing(false);
          setShowCTA(true);
        }
      } else if (result.fallback) {
        trackPH("upsell_fallback_redirect", {
          funnel: offer ? backendOfferFunnel(offer) : (getPostHogFunnel() ?? "unknown"),
          // Belief lane for the tab (/fb?lane=<id>); empty for every other funnel.
          ...laneEventProps(),
          step: "upsell2",
          product: "manifestation_bracelet",
          ...braceletProps,
          price_tier: "downsell",
          sign: tarot?.deck,
          ...(tarot ?? {}),
        });

        await sendBotMessage(t("Let me set up a secure payment page for you..."));

        const fallbackResponse = await fetch("/api/upsell2/fallback-checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: userData.email,
            firstName: userData.firstName,
            bucket: userData.bucket,
            originalSessionId: sessionId,
            type: "downsell",
            funnel: currentFunnel(),
            trackdeskClickId: getTrackdeskClickId(),
            ...braceletBody,
          }),
        });

        const { url } = await fallbackResponse.json();
        if (url) {
          window.location.href = url;
        }
      }
    } catch (error) {
      console.error("Upsell2 downsell error:", error);
      await sendBotMessage(t("Something went wrong. Let me try another way..."));
      setIsProcessing(false);
      setShowDownsellCTA(true);
    }
  }, [
    sessionId,
    userData,
    addUserMessage,
    sendBotMessage,
    sendBotMessages,
    p,
    processStage,
    isPathA,
    copy,
    backendOverride,
    offer,
    braceletBody,
    beProduct,
    phProduct,
  ]);

  const handleDownsellDecline = useCallback(async () => {
    setShowDownsellCTA(false);
    addUserMessage(t("No thanks"));
    // Final refusal of the funnel's last offer — the terminal node. Also previously
    // untracked, so the funnel just ended with no event.
    const tarot = getPostHogFunnel() === "tarot" ? tarotEventProps() : undefined;
    trackPH("upsell_declined", {
      funnel: offer ? backendOfferFunnel(offer) : (getPostHogFunnel() ?? "unknown"),
      // Belief lane for the tab (/fb?lane=<id>); empty for every other funnel.
      ...laneEventProps(),
      step: "upsell2",
      product: phProduct,
      ...braceletProps,
      price_tier: "downsell",
      sign: tarot?.deck,
      ...(tarot ?? {}),
    });
    await processStage("DECLINED");
  }, [addUserMessage, processStage, braceletProps, phProduct]);

  const handleShippingSubmit = useCallback(
    async (address: ShippingAddress) => {
      if (!sessionId || !userData) return;

      setShowShippingForm(false);

      try {
        // Backend stamps the address onto the upsell PaymentIntent (manual shipper
        // reads it off Stripe); V1 saves by session id. Byte-identical for V1.
        if (backendOverride ?? isTwinFlameOffer()) {
          await fetch("/api/backend/upsell/shipping", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ paymentIntentId: upsell2PaymentId, address }),
          });
        } else {
          await fetch("/api/upsell2/shipping", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId, address }),
          });
        }

        await processStage("COMPLETE");
      } catch (error) {
        console.error("Shipping error:", error);
        await sendBotMessage(t("Address saved. We'll confirm details via email."));
        setIsComplete(true);
      }
    },
    [sessionId, userData, processStage, sendBotMessage, upsell2PaymentId, backendOverride],
  );

  useEffect(() => {
    if (enabled && userData && !hasStartedRef.current) {
      hasStartedRef.current = true;
      setTimeout(() => {
        if (userData.upsellPurchased) {
          processStage("PATH_A_OPEN");
        } else {
          processStage("PATH_B_OPEN");
        }
      }, 500);
    }
  }, [enabled, userData, processStage]);

  return {
    messages,
    // undefined ⇒ Upsell2CTA renders today's button text.
    acceptLabel: copy.acceptLabel,
    downsellDeclineLabel: copy.downsellDeclineLabel,
    downsellReassurance: copy.downsellReassurance,
    // undefined ⇒ the buy cards and the shipping form render today's text.
    ctaHeadline: copy.ctaHeadline,
    ctaPriceNote: copy.ctaPriceNote,
    downsellPriceNote: copy.downsellPriceNote,
    shippingLabel: copy.shippingLabel,
    showContinue,
    continueLabel,
    handleContinue,
    stage,
    isTyping,
    showQuickReplies,
    quickReplies,
    inputEnabled,
    showCTA,
    showDownsellCTA,
    showShippingForm,
    isProcessing,
    isComplete,
    upsell2Bought,
    handleUserInput,
    handleQuickReply,
    handleAccept,
    handleDecline,
    handleDownsellAccept,
    handleDownsellDecline,
    handleShippingSubmit,
  };
}
