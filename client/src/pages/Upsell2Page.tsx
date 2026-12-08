import { dateLocale, purchaseCurrency } from "@/lib/locale";
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearch, useLocation } from 'wouter';
import { CosmicBackground } from '../components/CosmicBackground';
import { BackgroundMusic } from '../components/BackgroundMusic';
import { Upsell2CTA, Upsell2DownsellCTA, ShippingForm, QuickReplies } from '../components/upsell';
import { useUpsell2Chat, Message } from '../hooks/useUpsell2Chat';
import { trackUpsellPurchase } from '../lib/facebook';
import { trackGAdsPurchase } from '../lib/gtm';
import { funnelPath, isTwinFlameOffer } from '../lib/funnel';
import { Volume2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Bucket } from '@shared/types';
import { upsell2CopyOverrideFor } from '../lib/upsellCopy/retargetUpsell2';
import type { Upsell2Copy } from '@/lib/upsellCopy/types';
import { fbU2CopyFor, fbU2CopyPreview, isFbU2CopyRoute } from '../lib/fbU2Copy';
import {
  FB_U2_STONE_ORIGINAL,
  fbU2StoneCopyFor,
  fbU2StonePreview,
  fetchFbU2Stone,
} from '../lib/fbU2Stone';
import { t } from "@/lib/i18n";

interface UserData {
  firstName: string;
  email: string;
  bucket: Bucket;
  concern: string;
  personName: string | null;
  upsellPurchased: boolean;
  hasShipping: boolean;
  shipping: {
    name: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postal: string;
    country: string;
  } | null;
  // /fb-tarot RETARGETING buyers only (2026-10-16): set by /api/upsell2/user-data from
  // the order's Stripe session. ABSENT for every other buyer.
  retarget?: boolean;
  retargetBucket?: 'love' | 'money' | null;
}

export default function Upsell2Page() {
  const searchString = useSearch();
  const [, navigate] = useLocation();
  const scrollRef = useRef<HTMLDivElement>(null);

  const [userData, setUserData] = useState<UserData | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');

  // /fb Upsell 2 copy test (v1_fb_u2_copy_2026). Only /fb/welcome2 asks, and the chat
  // waits for the answer (at most FB_U2_COPY_TIMEOUT_MS) because the server logs the
  // exposure as it answers. Every other funnel is ready at once with no override, so its
  // chat starts exactly as before. undefined ⇒ today's V1_UPSELL2.
  const [fbU2Route] = useState(() => isFbU2CopyRoute());
  const [fbU2Override, setFbU2Override] = useState<Upsell2Copy | undefined>(undefined);
  const [copyReady, setCopyReady] = useState(() => !fbU2Route);

  // ⚠ See UpsellPage.tsx: these chat pages never scroll internally, so past
  // roughly the eighth message everything — including the footer's buttons —
  // sits below the fold. Offer 02 opts into the fix; rolling it out to the six
  // live funnels changes what real buyers see and is an operator decision.
  const pinnedShell = isTwinFlameOffer();

  useEffect(() => {
    const params = new URLSearchParams(searchString);
    const sid = params.get('session_id');
    const demo = params.get('demo');
    const declined = params.get('declined');
    const fallbackSessionId = params.get('fallback_session_id');

    if (demo === 'true' || sid === 'demo') {
      setSessionId('demo_session');
      setUserData({
        firstName: t("Sarah"),
        email: 'demo@example.com',
        bucket: 'love',
        concern: t("finding my soulmate"),
        personName: null,
        upsellPurchased: true,
        hasShipping: true,
        shipping: {
          name: 'Sarah Demo',
          line1: t("123 Demo St"),
          city: t("Demo City"),
          state: 'CA',
          postal: '90210',
          country: 'US',
        },
      });
      // /fb demo: only the ?u2stone= or ?u2copy= preview can switch the script (u2stone
      // first). No server call.
      if (fbU2Route) {
        const stonePreview = fbU2StonePreview(searchString);
        const preview = fbU2CopyPreview(searchString);
        setFbU2Override(
          stonePreview
            ? fbU2StoneCopyFor(stonePreview, 'love')
            : preview
              ? fbU2CopyFor(preview, 'love')
              : undefined,
        );
        setCopyReady(true);
      }
      setIsLoading(false);
      return;
    }

    if (!sid) {
      setError(t("Missing session"));
      setIsLoading(false);
      return;
    }

    setSessionId(sid);

    async function fetchUserData() {
      try {
        // ⛔ Backend (twin-flame) fallbacks are recorded by the webhook, not this V1
        // endpoint — /api/upsell/confirm-fallback hard-checks product==='protection_ritual'
        // and always 403s for a `be_` order, burning ~3s of retries. Skip it for BE.
        if (fallbackSessionId && !isTwinFlameOffer()) {
          const confirmFallback = async (attempt = 1): Promise<boolean> => {
            try {
              const res = await fetch('/api/upsell/confirm-fallback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  originalSessionId: sid,
                  fallbackSessionId: fallbackSessionId,
                }),
              });
              if (res.ok) {
                console.log('Upsell 1 fallback purchase confirmed');
                return true;
              }
              console.warn(`Confirm fallback attempt ${attempt} failed:`, res.status);
              return false;
            } catch (err) {
              console.error(`Confirm fallback attempt ${attempt} error:`, err);
              return false;
            }
          };

          let confirmed = await confirmFallback(1);
          if (!confirmed) {
            await new Promise(r => setTimeout(r, 1000));
            confirmed = await confirmFallback(2);
          }
          if (!confirmed) {
            await new Promise(r => setTimeout(r, 2000));
            confirmed = await confirmFallback(3);
          }
        }

        // The backend funnel reads its own Stripe-direct endpoint and fires NONE of
        // the V1 ad/affiliate tracking below. V1's path is unchanged.
        const beFunnel = isTwinFlameOffer();
        const userDataUrl = beFunnel
          ? `/api/backend/upsell/user-data?session_id=${sid}`
          : `/api/upsell2/user-data?session_id=${sid}`;

        let response = await fetch(userDataUrl);

        // Retry once after 2s if first attempt fails (handles brief server delays)
        if (!response.ok) {
          await new Promise(r => setTimeout(r, 2000));
          response = await fetch(userDataUrl);
        }

        if (!response.ok) {
          throw new Error('Order not found');
        }

        const data = await response.json();
        setUserData(data);

        // Track Upsell 1 event on /welcome2 load (fires once per session).
        // Use the actual charged amount (varies by price-test variant); fall
        // back to $47 for pre-test conversations where it isn't recorded.
        if (data.upsellPurchased && !beFunnel) {
          const upsell1Dollars = (data.upsellAmountCents ?? 4700) / 100;
          trackUpsellPurchase(upsell1Dollars, purchaseCurrency(), data.email, "Protection Ritual + Volcanic Stone", sid ?? undefined, 'u1', { skipServerRelay: true });
          trackGAdsPurchase("upsell1", upsell1Dollars, sid);

          // Trackdesk affiliate conversion tracking - upsell 1
          if (typeof window.trackdesk === "function") {
            window.trackdesk("the-seer-within", "conversion", {
              conversionType: "upsell1",
              amount: { value: String(upsell1Dollars) },
              externalId: `${sid}_upsell1`,
              customerId: data.email,
              currencyCode: "USD",
            });
          }
        }

        if (declined === 'true') {
          setError('declined');
        }

        // /fb Upsell 2 stone test (v1_fb_u2_stone_2026): decided before the first bubble.
        // It follows the copy test, which ended on A, so only /api/fb/u2-stone is asked,
        // never both. The ?u2stone= and ?u2copy= previews never call the server (never
        // logged); u2stone wins when both are on the URL. A buyer back from a declined
        // fallback (no chat runs) or a /fb-tarot retarget buyer (her own fixed copy) is
        // never asked: both can only be A.
        if (fbU2Route) {
          const stonePreview = fbU2StonePreview(searchString);
          const copyPreview = stonePreview ? null : fbU2CopyPreview(searchString);
          if (copyPreview) {
            setFbU2Override(fbU2CopyFor(copyPreview, data?.bucket));
          } else {
            const arm =
              stonePreview ??
              (declined !== 'true' && data?.retarget !== true && sid
                ? await fetchFbU2Stone(sid)
                : FB_U2_STONE_ORIGINAL);
            setFbU2Override(fbU2StoneCopyFor(arm, data?.bucket));
          }
          setCopyReady(true);
        }
      } catch (err) {
        setError(t("Could not load your session"));
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }

    fetchUserData();
  }, [searchString]);

  // Retarget buyers never chatted, so the two AI-written beats (manifest reveal + stone
  // personalisation) are FIXED copy for them (lib/upsellCopy/retargetUpsell2.ts).
  // `undefined` for every other buyer ⇒ the hook resolves its copy exactly as before.
  // The retarget copy always wins; the /fb Upsell 2 copy test's arm B only ever applies
  // on /fb/welcome2, where no retarget buyer is asked (see above).
  const copyOverride = useMemo(
    () => upsell2CopyOverrideFor(userData) ?? fbU2Override,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userData?.retarget, userData?.retargetBucket, userData?.bucket, fbU2Override],
  );

  const {
    messages,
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
    acceptLabel,
    downsellDeclineLabel,
    downsellReassurance,
    ctaHeadline,
    ctaPriceNote,
    downsellPriceNote,
    shippingLabel,
    showContinue,
    continueLabel,
    handleContinue,
    handleUserInput,
    handleQuickReply,
    handleAccept,
    handleDecline,
    handleDownsellAccept,
    handleDownsellDecline,
    handleShippingSubmit,
  } = useUpsell2Chat({
    userData,
    sessionId,
    enabled: !!userData && !error && copyReady,
    braceletImage: '/manifestation_bracelet.png',
    copyOverride,
  });
  // The photo's alt text: the stone test's own bracelet, else today's.
  const braceletAlt = shippingLabel ?? t("Manifestation bracelet");

  // Auto-scroll to bottom. The footer flags are deps on purpose: when the quick
  // replies / continue tap, CTA, downsell CTA or shipping form appear the footer
  // grows and eats height off the message list, which would otherwise clip the
  // newest bubble.
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, isTyping, showQuickReplies, showContinue, showCTA, showDownsellCTA, showShippingForm]);

  useEffect(() => {
    if (isComplete && sessionId) {
      // Pass upsell flags so the success page can show products immediately
      // even before the DB is updated (belt-and-suspenders approach)
      const upsell1Flag = userData?.upsellPurchased ? '&upsell=true' : '';
      const upsell2Flag = upsell2Bought ? '&upsell2=true' : '';
      navigate(`${funnelPath("/success")}?session_id=${sessionId}${upsell1Flag}${upsell2Flag}`);
    }
  }, [isComplete, sessionId, navigate, userData?.upsellPurchased, upsell2Bought]);

  const handleSubmitInput = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim() && inputEnabled) {
      handleUserInput(inputValue.trim());
      setInputValue('');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen relative flex items-center justify-center">
        <CosmicBackground />
        <div className="text-white/60 animate-pulse flex items-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          {t("Loading your session...")}
        </div>
      </div>
    );
  }

  if (error && error !== 'declined') {
    return (
      <div className="min-h-screen relative flex items-center justify-center">
        <CosmicBackground />
        <div className="text-center">
          <p className="text-white/60 mb-4">{error}</p>
          <button
            onClick={() => navigate(funnelPath('/'))}
            className="text-purple-400 hover:text-purple-300 transition-colors"
            data-testid="link-return-home"
          >
            {t("Return home")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-dvh relative flex flex-col" data-testid="page-upsell2">
      <CosmicBackground />
      <BackgroundMusic
        // Offer 02 moves the toggle to the TOP right, beside the "Sound on"
        // notice it belongs with. A bottom offset cannot work: the footer is
        // ~134px at the CTA and ~400px with the shipping form open, so no fixed
        // value clears both. Up here it can never steal a tap from the decline
        // button or the form's submit. Every other funnel keeps the
        // viewport-pinned default — the same pre-existing overlap they have
        // always had, which is not ours to change on live pages.
        positionClass={pinnedShell ? "absolute top-2 right-3" : undefined}
      />

      <div className="relative z-10 p-4 text-center border-b border-white/10 bg-black/20 backdrop-blur-sm">
        <div className="flex items-center justify-center gap-2 text-sm text-white/60">
          <Volume2 className="w-4 h-4" data-testid="icon-volume-upsell2" />
          <span>{t("Sound on for best experience")}</span>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="relative z-10 flex-1 min-h-0 overflow-y-auto px-4 py-6 space-y-4 scroll-smooth"
        data-testid="container-chat-upsell2"
      >
        <div className="max-w-lg mx-auto space-y-4">
          <div className="text-center text-xs text-gray-400 my-4">
            {new Date().toLocaleDateString(dateLocale(), { weekday: 'long', hour: 'numeric', minute: 'numeric' })}
          </div>

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              data-testid={`message-${msg.role}-${msg.id}`}
            >
              {msg.role === 'image' ? (
                <div className="max-w-[70%] rounded-2xl overflow-hidden shadow-lg border border-purple-200/30">
                  <img 
                    src={msg.content} 
                    alt={braceletAlt} 
                    className="w-full h-auto"
                  />
                </div>
              ) : (
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm text-sm md:text-base leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-purple-600 text-white rounded-br-none'
                      : 'bg-white text-gray-800 border border-gray-100 rounded-bl-none'
                  }`}
                >
                  {msg.content}
                </div>
              )}
            </div>
          ))}

          {isTyping && (
            <div className="flex justify-start w-full animate-fade-in" data-testid="indicator-typing-upsell2">
              <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-none px-4 py-3 shadow-sm flex items-center gap-1">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
              </div>
            </div>
          )}
        </div>
      </div>

      {(showQuickReplies || showContinue || (inputEnabled && !showCTA && !showDownsellCTA && !showShippingForm) || showCTA || showDownsellCTA || showShippingForm) && (
      <div className="relative z-10 shrink-0 bg-black/30 backdrop-blur-sm border-t border-white/10">
        {/* Continue tap — offer 02 only. One button, no branch, nothing captured. */}
        {showContinue && (
          <QuickReplies
            replies={[{ text: continueLabel, value: 'continue' }]}
            onSelect={handleContinue}
            disabled={isTyping}
          />
        )}

        {showQuickReplies && (
          <QuickReplies
            replies={quickReplies}
            onSelect={handleQuickReply}
            disabled={isTyping}
          />
        )}

        {inputEnabled && !showCTA && !showDownsellCTA && !showShippingForm && (
          <form onSubmit={handleSubmitInput} className="p-4 pt-0" data-testid="form-chat-input-upsell2">
            <div className="flex gap-2 max-w-lg mx-auto">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={t("Or type your response...")}
                disabled={isTyping}
                className="flex-1 bg-white/10 border-white/20 text-white placeholder:text-white/40"
                data-testid="input-chat-upsell2"
              />
              <Button 
                type="submit" 
                disabled={isTyping || !inputValue.trim()}
                size="sm"
                data-testid="button-send-upsell2"
              >
                {t("Send")}
              </Button>
            </div>
          </form>
        )}

        {showCTA && (
          <div className="max-w-lg mx-auto">
            <Upsell2CTA
              onAccept={handleAccept}
              onDecline={handleDecline}
              isProcessing={isProcessing}
              acceptLabel={acceptLabel}
              headline={ctaHeadline}
              priceNote={ctaPriceNote}
            />
          </div>
        )}

        {showDownsellCTA && (
          <div className="max-w-lg mx-auto">
            <Upsell2DownsellCTA
              onAccept={handleDownsellAccept}
              onDecline={handleDownsellDecline}
              isProcessing={isProcessing}
              declineLabel={downsellDeclineLabel}
              reassurance={downsellReassurance}
              priceNote={downsellPriceNote}
            />
          </div>
        )}

        {showShippingForm && (
          <div className="max-w-lg mx-auto p-4">
            <ShippingForm
              defaultName={userData?.firstName || ''}
              productLabel={shippingLabel ?? t("manifestation bracelet")}
              onSubmit={handleShippingSubmit}
            />
          </div>
        )}
      </div>
      )}
    </div>
  );
}
