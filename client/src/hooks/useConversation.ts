// /client/src/hooks/useConversation.ts

import { useState, useCallback, useEffect, useRef } from 'react'
import type { ChatState, Message, Bucket, UserData } from '@/types/chat'
import { BUCKET_LABELS } from '@/types/chat'
import { calculateTypingDelay, sleep, generateId } from '@/lib/typing'
import { getGeoData, getTimeMessage } from '@/lib/geolocation'
import { parsePalmParams, greetingA, openerB, openerCStart, palmReflectFallback, hookToBucket, SIGNS } from '@/content/palmReads'
import {
  parseReadParams,
  greetingA as readGreetingA,
  openerB as readOpenerB,
  openerCStart as readOpenerCStart,
  readReflectFallback,
  revealArtFor as readRevealArtFor,
  hookToBucket as readHookToBucket,
} from '@/content/readReads'
import {
  parseTarotParams,
  greetingA as tarotGreetingA,
  openerB as tarotOpenerB,
  openerCStart as tarotOpenerCStart,
  tarotReflectFallback,
  cardArtFor as tarotCardArtFor,
  hookToBucket as tarotHookToBucket,
} from '@/content/tarotReads'
import {
  detectIntent,
  sanitizeInput,
  getAIDeflectionResponse,
  getGibberishResponse,
  getInappropriateResponse,
  getClarificationResponse,
  getCrisisSafetyResponse,
  getTooShortResponse,
  getPriceQuestionResponse
} from '@/lib/intent'
import { trackLead, trackInitiateCheckout, getTrackdeskClickId } from '@/lib/facebook'
import { purchaseCurrency } from '@/lib/locale'
import { currentFunnel, funnelPath, getPostHogFunnel, linkParams, skipEmail } from '@/lib/funnel'
import { isSupportReferral } from '@shared/supportReferral'
import { fetchAssignedFbChatFlow, fetchAssignedFbChatFlowAndOpener, fetchAssignedHomeChatFlow, fbBEarlier } from '@/lib/fbChatFlow'
import { fbBNameLines, fbBTopicLines, fbBPersonLines } from '@/content/fbChatFlowB'
import type { FbOpener } from '@shared/fbOpener'
import { goToPaiCheckout } from '@/lib/paiCheckout'
import { track as trackPH, identifyUser as identifyPH, getDistinctId } from '@/lib/posthog'
import { trackCheckoutViewed } from '@/lib/checkoutSteps'
import {
  tarotEventProps,
  fetchAssignedTarotArm,
  rememberTarotVersion,
  rememberTarotMethod,
} from '@/lib/tarotAttribution'
import { trackGAdsLead, trackGAdsCheckout, getGclid } from '@/lib/gtm'
import { getLane, laneOpenerBeforeName, laneOpenerAfterName, laneQuestion } from '@shared/beliefLanes'
import { resolveLane, laneEventProps } from '@/lib/laneAttribution'
import { isSlidingCloseVariant } from '@shared/types'
import { pairedBumpBucket, isBumpCopyVariant, resolveBumpCents, V1_BUMP_CENTS, type BumpTier } from '@shared/orderBump'
import { t, pick } from "@/lib/i18n";
import { nameFromAnswer } from "@/lib/langPack";

const STORAGE_KEY = 'seer_conversation'
const SESSION_EXPIRY_HOURS = 24

interface StoredSession {
  state: ChatState
  timestamp: number
}

function saveSession(chatState: ChatState): void {
  try {
    const session: StoredSession = {
      state: chatState,
      timestamp: Date.now(),
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch (e) {
    console.error('Failed to save session:', e)
  }
}

function loadSession(): StoredSession | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return null

    const session: StoredSession = JSON.parse(stored)

    // Check if session is expired
    const hoursSinceSession = (Date.now() - session.timestamp) / (1000 * 60 * 60)
    if (hoursSinceSession > SESSION_EXPIRY_HOURS) {
      localStorage.removeItem(STORAGE_KEY)
      return null
    }

    return session
  } catch (e) {
    console.error('Failed to load session:', e)
    return null
  }
}

function clearSession(): void {
  localStorage.removeItem(STORAGE_KEY)
}

function createInitialState(): ChatState {
  return {
    state: 'INIT',
    messages: [],
    userData: {
      firstName: null,
      email: null,
      bucket: null,
      subBucket: null,
      personName: null,
      concern: null,
      desires: null,
      deeperResponse: null,
      emotionalResponse: null,
      blockSource: null,
      commitmentResponse: null,
      location: null,
      timeOfDay: null,
      objectionCount: 0,
    },
    isTyping: false,
    inputEnabled: false,
    inputPlaceholder: t("Waiting for Evelyn..."),
    inputType: 'text',
    showBucketButtons: false,
    showPermissionButton: false,
    showPurchaseCTA: false,
    showDownsellCTA: false,
    showBumpOffer: false,
    // Upsell state
    showUpsellCTA: false,
    showShippingForm: false,
    isUpsellProcessing: false,
    checkoutSessionId: null,
    upsellPaymentId: null,
    shippingAddress: null,
  }
}

export function useConversation() {
  // Check for saved session BEFORE initial state
  const savedSession = useRef<StoredSession | null>(null)
  const [isRestored, setIsRestored] = useState(false)

  // Emailed recovery link: /chat?resume=<conversation id>. The reading lives on
  // the server, so we can rebuild it on a device that never held the localStorage
  // session (or held one that has since expired). Until the fetch settles we hold
  // the greeting back, otherwise she'd be asked her name again mid-restore.
  //
  // Read through linkParams, NOT URLSearchParams — an emailed link can arrive with
  // its `&` still written as the entity `&amp;`. See the note on linkParams.
  const resumeId = useRef<string | null>(linkParams().get('resume'))
  const [resumeSettled, setResumeSettled] = useState(false)

  // `&src=recovery` off the same emailed link — forwarded to /api/checkout so the
  // purchase carries a `src` marker into Stripe (description column + metadata) and
  // the recovery sequence finally has a revenue number of its own.
  //
  // Captured at mount rather than read at checkout time. The chat never navigates
  // (it is one SPA route, and nothing rewrites the URL), so reading it later would
  // work today — but a ref makes that independent of anything that adds a
  // replaceState later, and mirrors how `resume` itself is captured above.
  //
  // Not persisted deliberately: if she clicks the email link, leaves, and returns
  // days later by typing the address in, that sale books as ordinary traffic. The
  // marker means "arrived from the recovery email THIS visit", which is the claim
  // the number should be making.
  //
  // 🔴 linkParams, not URLSearchParams. `src` sits AFTER `resume` in the emailed
  // URL, which makes it the first casualty of an un-decoded `&amp;` — the query
  // then carries a param called `amp;src` and this reads null while the reading
  // still resumes normally. That combination cost a live test run on 2026-08-17
  // and is invisible without inspecting the raw query.
  const srcParam = useRef<string | null>(linkParams().get('src'))

  // Initialize from saved session if available. A resume link wins over
  // localStorage — the server copy is the authoritative one.
  const [chat, setChat] = useState<ChatState>(() => {
    if (resumeId.current) return createInitialState()

    const session = loadSession()
    if (session && session.state.userData.firstName) {
      savedSession.current = session
      return session.state
    }
    return createInitialState()
  })

  const hasStarted = useRef(false)
  const isRestoring = useRef(false)

  // === HELPER FUNCTIONS ===

  const addMessage = useCallback(
    (type: Message['type'], content: string, cardArt?: Message['cardArt']) => {
      setChat(prev => ({
        ...prev,
        messages: [...prev.messages, { id: generateId(), type, content, ...(cardArt ? { cardArt } : {}) }],
      }))
    },
    [],
  )

  const sendBotMessage = useCallback(
    async (content: string, cardArt?: Message['cardArt']) => {
      setChat(prev => ({ ...prev, isTyping: true }))
      await sleep(calculateTypingDelay(content))
      setChat(prev => ({ ...prev, isTyping: false }))
      addMessage('bot', content, cardArt)
      await sleep(400)
    },
    [addMessage],
  )

  // `cardArt` (when given) rides on the FIRST message only — the tarot opener's
  // card line. Later lines are plain text so the artwork isn't repeated.
  const sendBotMessages = useCallback(
    async (messages: string[], cardArt?: Message['cardArt']) => {
      for (let i = 0; i < messages.length; i++) {
        await sendBotMessage(messages[i], i === 0 ? cardArt : undefined)
      }
    },
    [sendBotMessage],
  )

  const updateState = useCallback((updates: Partial<ChatState>) => {
    setChat(prev => ({ ...prev, ...updates }))
  }, [])

  const updateUserData = useCallback((updates: Partial<UserData>) => {
    setChat(prev => ({
      ...prev,
      userData: { ...prev.userData, ...updates },
    }))
  }, [])

  // === SAVE SESSION ON STATE CHANGES ===

  useEffect(() => {
    // Don't save during restoration or initial state
    if (isRestoring.current || chat.state === 'INIT') return
    saveSession(chat)
  }, [chat])

  // Save to database at key conversation milestones
  const lastSavedSnapshot = useRef<{ state: string; msgCount: number } | null>(null)
  useEffect(() => {
    if (!chat.userData.email) return
    if (isRestoring.current) return
    
    // States where we want to persist to database (data collection milestones)
    const persistStates = [
      'DEEPENING_2',      // After concern collected
      'FUTURE_PACING',    // After deeper response collected
      'FUTURE_VALIDATION', // After desires/vision collected
      'CRISIS_REVEAL',    // After emotional response collected
      'CRISIS_COST',      // After block source collected
      'PERMISSION_ASK',   // After commitment response collected
      'PITCH',            // Final pitch state
      'SUPPORT_TALK',     // Pointed to outside help, talking with no offer
      'END',              // Conversation ended
      'COMPLETE',         // Upsell flow complete
    ]
    
    // Only save if we're in a persist state and something changed (state or messages)
    if (persistStates.includes(chat.state)) {
      const currentSnapshot = { state: chat.state, msgCount: chat.messages.length }
      const lastSnapshot = lastSavedSnapshot.current
      
      // Save if state changed OR message count changed within same state
      if (!lastSnapshot || lastSnapshot.state !== currentSnapshot.state || lastSnapshot.msgCount !== currentSnapshot.msgCount) {
        lastSavedSnapshot.current = currentSnapshot
        
        fetch('/api/save-progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userData: chat.userData,
            conversationState: chat.state,
            messages: chat.messages,
          }),
        }).catch(err => console.error('Failed to save progress:', err))
      }
    }
  }, [chat.state, chat.userData, chat.messages])

  // === RESUME FROM AN EMAILED RECOVERY LINK ===

  useEffect(() => {
    const id = resumeId.current
    if (!id) return

    let cancelled = false

    async function loadFromServer() {
      try {
        // The funnel comes from OUR path — the server can't derive it (there is no
        // funnel column on the conversation) and both V1 UI tests are funnel-scoped,
        // so without this a resumed reader falls out of scope and loses her arm.
        const funnel = currentFunnel()
        const res = await fetch(
          `/api/conversation/resume/${id}${funnel ? `?funnel=${encodeURIComponent(funnel)}` : ''}`,
        )

        // She already paid. Restarting the funnel would pitch a customer the exact
        // reading she has already bought and let her pay for it twice — so send her
        // to her own funnel's thank-you page instead, which tells her the reading is
        // on its way and carries the Luna offer. `replace` so Back doesn't bounce her
        // straight into the same dead link.
        //
        // Keyed on `reason`, not the message text, and only this one value: the other
        // 410 (an expired link) SHOULD fall through to a fresh reading.
        if (res.status === 410) {
          const body = await res.json().catch(() => null)
          if (body?.reason === 'purchased') {
            window.location.replace(funnelPath('/success'))
            return
          }
        }
        if (!res.ok) return // expired / bad link → normal greeting

        const data = await res.json()
        if (cancelled || !data?.conversationState) return

        const base = createInitialState()
        const restored: ChatState = {
          ...base,
          state: data.conversationState,
          messages: data.messages ?? [],
          userData: { ...base.userData, ...data.userData },
          inputEnabled: true,
          inputType: 'text',
        }

        // The two UI arms, validated exactly as they are at email capture rather
        // than trusted — `bumpCopy` is rendered into the offer card and /api/checkout
        // resolves the same arm independently for the Stripe line, so a junk value
        // must fall back to control instead of producing a blank card. Only ever set
        // to true; absent ⇒ the plain CTA straight to Stripe.
        restored.userData.commitmentGate = data.userData?.commitmentGate === true
        restored.userData.orderBump = data.userData?.orderBump === true
        restored.userData.bumpCopy = isBumpCopyVariant(data.userData?.bumpCopy)
          ? data.userData.bumpCopy
          : 'control'
        // Downsell bump price, restored on the same terms and through the same
        // closed-set validation. Dropping it here would redraw the card at the
        // $9.77 default for a resumed session whose checkout still charges her
        // assigned arm — the very mismatch this field exists to close.
        if (typeof data.userData?.bumpCentsDownsell === 'number') {
          restored.userData.bumpCentsDownsell = resolveBumpCents(
            data.userData.bumpCentsDownsell,
            'downsell',
          )
        }

        // Hand it to the welcome-back sequence, which greets her by name and
        // re-opens the input wherever she stopped.
        isRestoring.current = true
        savedSession.current = { state: restored, timestamp: Date.now() }
        setChat(restored)
      } catch {
        // Network failure → fall through to the normal greeting.
      } finally {
        if (!cancelled) setResumeSettled(true)
      }
    }

    loadFromServer()
    return () => {
      cancelled = true
    }
  }, [])

  // === WELCOME BACK SEQUENCE (for restored sessions) ===

  useEffect(() => {
    if (!savedSession.current || isRestored || hasStarted.current) return

    hasStarted.current = true
    setIsRestored(true)
    isRestoring.current = true

    async function showWelcomeBack() {
      const session = savedSession.current!
      const firstName = session.state.userData.firstName

      await sleep(500)

      // Check if they previously declined
      const wasDeclined = session.state.state === 'GRACEFUL_EXIT'
      const wasInPitch = ['PITCH', 'OBJECTION_HANDLING', 'DOWNSELL'].includes(session.state.state)

      if (wasDeclined) {
        // They said "not interested" but came back
        addMessage('system', t("{firstName} has returned", { firstName }))
        await sleep(500)
        await sendBotMessages([
          t("{firstName}... I sensed you might return.", { firstName }),
          t("Something is still weighing on you, isn't it?"),
          t("The door hasn't closed. I'm still here if you're ready."),
        ])
        updateState({
          state: 'PITCH',
          showPurchaseCTA: true,
          // A session saved mid-bump-offer would otherwise restore with BOTH the
          // offer card and the purchase CTA live. Re-offering the CTA is the
          // right resume point: tapping it replays the bump turn from the top.
          showBumpOffer: false,
          inputEnabled: true,
          inputPlaceholder: t("Or type a message..."),
        })
      } else if (wasInPitch) {
        // They were in the pitch flow
        addMessage('system', t("{firstName} has returned", { firstName }))
        await sleep(500)
        await sendBotMessages([
          t("Welcome back, {firstName}...", { firstName }),
          t("I've been holding space for you."),
          t("The offer still stands. Are you ready to begin your clearing?"),
        ])
        updateState({
          showPurchaseCTA: true,
          // Same reason as the GRACEFUL_EXIT branch above — never restore with
          // two live purchase actions on screen.
          showBumpOffer: false,
          inputEnabled: true,
        })
      } else {
        // They were mid-conversation
        addMessage('system', t("{firstName} has returned", { firstName }))
        await sleep(500)
        await sendBotMessage(t("Welcome back, {firstName}... I've been waiting for you.", { firstName }))
        await sendBotMessage(t("Let's continue where we left off..."))
        updateState({ inputEnabled: true })
      }

      isRestoring.current = false
    }

    showWelcomeBack()
  }, [isRestored, resumeSettled, addMessage, sendBotMessage, sendBotMessages, updateState])

  // === /fb CHAT FLOW A/B (v1_fb_chat_flow_2026) ===
  // 'b' ⇒ the reading flow. Assigned in startGreeting (before her name, because B
  // changes the step right after it) and stored on userData so a restored session and
  // every later handler see it. The ref exists for handleNameCapture, which has no
  // chat snapshot; the effect keeps it right after a restore.
  const chatFlowRef = useRef<'b' | undefined>(undefined)
  useEffect(() => {
    chatFlowRef.current = chat.userData.chatFlow
  }, [chat.userData.chatFlow])
  // /fb chat OPENER test (v1_fb_opener_2026): which opener a chat-B visitor gets after
  // her name. Same pattern as chatFlowRef: set in startGreeting, kept on userData so a
  // restored session keeps it, mirrored here for the handlers with no chat snapshot
  // (name and person-name capture). Undefined ⇒ today's candle smoke.
  const openerRef = useRef<FbOpener | undefined>(undefined)
  useEffect(() => {
    openerRef.current = chat.userData.opener
  }, [chat.userData.opener])

  // === GREETING SEQUENCE (for new sessions) ===

  useEffect(() => {
    // Skip if we have a saved session or already started
    if (savedSession.current || chat.state !== 'INIT' || hasStarted.current) return
    // A resume link is still loading — greeting her now would re-ask her name
    // and then get overwritten by the restored session.
    if (resumeId.current && !resumeSettled) return
    hasStarted.current = true

    async function startGreeting() {
      const geo = await getGeoData()
      updateUserData({ location: geo.location, timeOfDay: geo.timeOfDay })
      updateState({ state: 'GREETING' })

      // No-optin A/B: tag the email-gate arm once at session start so chat→
      // checkout conversion is comparable per arm in PostHog. Calling skipEmail()
      // here also primes the sticky (tab-scoped) persistence for this visit.
      trackPH('email_gate_assigned', {
        funnel: getPostHogFunnel() ?? 'v1',
        email_gate: skipEmail() ? 'off' : 'on',
        ...laneEventProps(),
      })

      addMessage('system', t("Evelyn has joined the chat"))
      await sleep(800)

      // Palm "quiz bridge" traffic (/fb-palm): replace the standard intro with a
      // thumb-aware opener that continues the lander, then hand into the SAME
      // name-capture step. Gated on hook+thumb → zero impact on other funnels.
      //   Version A (had the result card) → one brief greeting.
      //   Version B (no card) → deliver the read as messages here.
      const palm = parsePalmParams(window.location.search)
      if (palm) {
        if (palm.version === 'c') {
          // Version C — INTERACTIVE. Open with the mark line + one open question
          // (static, instant), then read HER answer with the LLM in
          // handlePalmReflect. This is what makes C different from B.
          await sendBotMessages(openerCStart(palm.sign, palm.hook, palm.thumb))
          updateState({
            state: 'PALM_REFLECT',
            inputEnabled: true,
            inputPlaceholder: t("Share what's on your heart…"),
          })
          return
        }
        if (palm.version === 'b') {
          await sendBotMessages(openerB(palm.sign, palm.hook, palm.thumb))
        } else {
          await sendBotMessage(greetingA(palm.sign, palm.thumb))
        }
        updateState({
          state: 'NAME_CAPTURE',
          inputEnabled: true,
          inputPlaceholder: t("Your name..."),
        })
        return
      }

      // /fb-read bridge traffic: the device-agnostic quiz bridge. Same three-version
      // shape as palm and tarot, but ONE branch serves every instrument — the device
      // is a registry lookup, not a code path — so adding a device needs no change
      // here. Gated on hook+card+written-reads, so parseReadParams returns null
      // everywhere else and no other funnel is affected.
      const read = parseReadParams(window.location.search)
      if (read) {
        // Versions B and C skip the lander reveal, so without this she is TOLD what
        // is in her cup and never shown it. On tea that matters more than anywhere
        // else: the lander's cup is deliberately unreadable, so this traced version
        // is the first time the shape is visible to her at all.
        const readArt = readRevealArtFor(read.device, read.option)

        if (read.version === 'c') {
          // Version C — INTERACTIVE. Two written lines reach her: the opening
          // bubble (the picture) and the open question. Then the LLM reads HER
          // answer in handleReadReflect. Both of those lines are passed to the
          // model server-side so it never re-describes what she has just read.
          await sendBotMessages(readOpenerCStart(read.device, read.hook, read.option), readArt)
          updateState({
            state: 'READ_REFLECT',
            inputEnabled: true,
            inputPlaceholder: t("Share what's on your heart…"),
          })
          return
        }
        if (read.version === 'b') {
          await sendBotMessages(readOpenerB(read.device, read.hook, read.option), readArt)
        } else {
          await sendBotMessage(readGreetingA(read.device, read.option))
        }
        updateState({
          state: 'NAME_CAPTURE',
          inputEnabled: true,
          inputPlaceholder: t("Your name..."),
        })
        return
      }

      // Tarot "decode-him card" bridge traffic (/fb-tarot): same shape as the palm
      // opener, but the card reveal instead of the thumb read. Gated on hook+card →
      // zero impact on other funnels (parseTarotParams returns null everywhere else).
      const tarot = parseTarotParams(window.location.search)
      if (tarot) {
        // Versions B and C hand straight to chat with no lander reveal, so without
        // this she'd be TOLD which card she drew but never SEE it — and the card art
        // is the whole appeal of a tarot draw. Attach it to the opener's first line.
        // (Version A already shows the card on the lander, so it isn't repeated here.)
        const art = tarotCardArtFor(tarot.deck, tarot.card)

        // === /fb-tarot ARM ASSIGNMENT — two experiments, one call ===
        //   version (v1_tarot_version_bc_2026) — WHICH opener she gets. Decided by the
        //     SERVER, not by the /b vs /c path she clicked; the ad URLs all point at /c.
        //   method  (v1_tarot_shadow_2026) — which READ Version B delivers, natural
        //     (today's) or the Inherited Shadow, split 70/30 across 37 landers.
        //
        // Awaited HERE, immediately before the opener is sent, because the server logs
        // both exposures as it answers: assigned and shown are the same instant, so the
        // log can never claim an arm she did not see. While either experiment is draft
        // that arm comes back as today's value, and the branches below are byte-
        // identical to what they were.
        //
        // rememberTarotVersion / rememberTarotMethod keep the PostHog attribution honest
        // when an arm differs from the URL — without them every downstream event would
        // report the version she clicked and the read she did not get.
        const arm = await fetchAssignedTarotArm(tarot.deck, tarot.hook, tarot.version)
        rememberTarotVersion(arm.version)
        rememberTarotMethod(arm.method)

        if (arm.version === 'c') {
          // Version C — INTERACTIVE. Open with the card line + one open question,
          // then read HER answer with the LLM in handleTarotReflect.
          await sendBotMessages(tarotOpenerCStart(tarot.deck, tarot.hook, tarot.card), art)
          updateState({
            state: 'TAROT_REFLECT',
            inputEnabled: true,
            inputPlaceholder: t("Share what's on your heart…"),
          })
          return
        }
        if (arm.version === 'b') {
          await sendBotMessages(tarotOpenerB(tarot.deck, tarot.hook, tarot.card, arm.method), art)
        } else {
          await sendBotMessage(tarotGreetingA(tarot.deck, tarot.card))
        }
        updateState({
          state: 'NAME_CAPTURE',
          inputEnabled: true,
          inputPlaceholder: t("Your name..."),
        })
        return
      }

      // Belief-lane traffic (/fb/chat?lane=<id>, shared/beliefLanes.ts). Modelled on the
      // /fb-read branch above (parse → skip the topic buttons → set the bucket → carry the
      // identity into userData at name capture), NOT on the tarot branch, which keeps the
      // deep flow generic on purpose. Beat 1 picks up where the page left off and REPLACES
      // the greeting below; beat 2 is today's "What's your first name, dear?". resolveLane
      // is undefined on every non-lane visit, so they fall through to the greeting as before.
      const lane = resolveLane()
      if (lane) {
        // Lanes enrol in the /fb chat-flow test too (v1_fb_chat_flow_2026): same visitor-
        // cookie assignment and exposure as plain /fb. The lane KEEPS its own opener; only
        // the deepening forks on chatFlow (arm B ⇒ fbB1/2/3 + diagnosis), with the belief
        // carried through by laneDirective and the candle device stepped aside server-side.
        // Awaited before the opener so assigned and shown are the same instant; any failure
        // or a draft test answers 'a'.
        const flow = await fetchAssignedFbChatFlow(lane.id)
        if (flow === 'b') {
          chatFlowRef.current = 'b'
          updateUserData({ chatFlow: 'b' })
        }
        await sendBotMessages(laneOpenerBeforeName(lane))
        updateState({
          state: 'NAME_CAPTURE',
          inputEnabled: true,
          inputPlaceholder: t("Your name..."),
        })
        return
      }

      // /fb chat-flow test: plain /fb (lanes enrol in their own branch above). Awaited
      // BEFORE the greeting because the server logs the exposure as it answers, so assigned
      // and shown are the same instant. Any failure, or a draft test, answers 'a'.
      if (currentFunnel() === 'v1-fb') {
        // The same call also answers the opener test (v1_fb_opener_2026) for an English
        // chat-B visitor, so both are assigned and logged before the greeting.
        const { flow, opener } = await fetchAssignedFbChatFlowAndOpener()
        if (flow === 'b') {
          chatFlowRef.current = 'b'
          openerRef.current = opener
          updateUserData({ chatFlow: 'b', ...(opener && { opener }) })
        }
      }

      // Home (base V1) chat-flow test: v1_home_chat_flow_2026 — the SAME reading as /fb,
      // run as its own test on the base storefront. The base funnel has no URL prefix, so
      // currentFunnel() is undefined for it; gate POSITIVELY on getPostHogFunnel() === 'v1'
      // (true only for "/", "/chat", … — NOT /fb2 or /gdn, which have their own names) so
      // only base V1 enrols. Awaited BEFORE the greeting because the server logs the
      // exposure as it answers, so assigned and shown are the same instant. Any failure, or
      // a draft test, answers 'a'. The greeting below is identical in both arms; only the
      // post-name step forks (on chatFlow, already funnel-agnostic).
      else if (getPostHogFunnel() === 'v1') {
        const flow = await fetchAssignedHomeChatFlow()
        if (flow === 'b') {
          chatFlowRef.current = 'b'
          updateUserData({ chatFlow: 'b' })
        }
      }

      await sendBotMessages([
        t("Greetings, dear friend, and welcome."),
        t("My name is Evelyn Cross."),
        t("I've been expecting you..."),
      ])

      if (geo.location) {
        await sendBotMessage(t("From {location}, I can feel your energy reaching me...", { location: geo.location }))
      }

      await sendBotMessage(getTimeMessage(geo.timeOfDay))

      await sendBotMessages([
        t("To open the connection between us, I need to know who I'm speaking with..."),
        t("What's your first name, dear?"),
      ])

      updateState({
        state: 'NAME_CAPTURE',
        inputEnabled: true,
        inputPlaceholder: t("Your name..."),
      })
    }

    startGreeting()
  }, [chat.state, resumeSettled, addMessage, sendBotMessage, sendBotMessages, updateState, updateUserData])

  // === V1 PROMPT A/B (v1_clearing_theme_palm_2026) ===
  // Resolve the assigned arm ONCE and stash it on userData, so BOTH the server
  // prompt builders (shadowSummary / valueExplain) and the client pitch branch on
  // the same arm. Scoped to fb-palm (only this funnel requests the page). When the
  // experiment is draft/OFF, /api/ab/assign returns no arm ⇒ promptVariant stays
  // undefined ⇒ 'control' ⇒ byte-identical to today. Preview: ?clearing=woven or
  // ?clearing=control forces the arm for a live self-test WITHOUT enrolling.
  const promptVariantResolved = useRef(false)
  useEffect(() => {
    if (promptVariantResolved.current) return
    promptVariantResolved.current = true

    const search = window.location.search
    const override = new URLSearchParams(search).get('clearing')
    if (override === 'woven' || override === 'control') {
      updateUserData({ promptVariant: override })
      return
    }

    // Only fb-palm traffic is in scope for this test.
    if (!parsePalmParams(search)) return

    fetch('/api/ab/assign?page=v1_chat_palm')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.assignments?.clearing?.variantId === 'woven') {
          updateUserData({ promptVariant: 'woven' })
        }
        // any other result ⇒ leave undefined ⇒ control
      })
      .catch(() => { /* non-blocking — default to control */ })
  }, [updateUserData])

  // === CLOSE-DEPTH PREVIEW (?close_depth=deep) ===
  // Forces the thickened close (v1_close_depth_2026 arm B) for a live self-test
  // WITHOUT enrolling — mirrors ?clearing=woven. COPY-ONLY: no price, CTA or
  // line item changes, so a preview session is safe to walk to the pitch. It
  // does NOT log an exposure, so it never lands in the test's denominator.
  const closeDepthPreviewResolved = useRef(false)
  useEffect(() => {
    if (closeDepthPreviewResolved.current) return
    closeDepthPreviewResolved.current = true
    if (new URLSearchParams(window.location.search).get('close_depth') === 'deep') {
      updateUserData({ closeDepth: 'deep' })
    }
  }, [updateUserData])

  // === SLIDING-SCALE CLOSE PREVIEW (?close=55) ===
  // Forces the 55-35 pitch copy + CTAs for a live self-test WITHOUT enrolling.
  // COPY-ONLY: the server still charges whatever variant is stored on the
  // conversation row, so never complete a checkout from a preview session.
  const closePreviewResolved = useRef(false)
  useEffect(() => {
    if (closePreviewResolved.current) return
    closePreviewResolved.current = true
    if (new URLSearchParams(window.location.search).get('close') === '55') {
      updateUserData({ priceVariantId: '55-35', priceDollars: 55, downsellDollars: 35 })
    }
  }, [updateUserData])

  // === STATE HANDLERS ===

  // reading1 generation — shared by the normal DEEPENING_1 turn and the woven
  // palm shortcut (which skips the redundant "tell me more" re-ask because the
  // concern was already captured at PALM_REFLECT). Body is identical to the
  // original inline DEEPENING_1 logic, so the control/standard path is unchanged.
  const runReading1 = useCallback(
    async (concern: string, currentChat: ChatState) => {
      updateUserData({ concern })
      updateState({ inputEnabled: false })

      let messages: string[] = []
      let needsClarification = false
      let subBucket: string | undefined
      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            // /fb chat-flow B: step 1 of the reading (what's happening).
            currentChat.userData.chatFlow === 'b'
              ? { action: 'fbB1', userData: { ...currentChat.userData, concern }, input: concern, earlier: fbBEarlier(currentChat) }
              : { action: 'reading1', userData: { ...currentChat.userData, concern }, input: concern },
          ),
        })
        if (!response.ok) throw new Error(`reading1 HTTP ${response.status}`)
        const data = await response.json()
        messages = Array.isArray(data?.messages) ? data.messages : []
        needsClarification = !!data?.needsClarification
        subBucket = data?.subBucket
      } catch (e) {
        // Never freeze the seeker mid-reading: recover to DEEPENING_1 so their next
        // message retries this beat instead of a dead input (freeze class, 2026-07-17).
        console.error('reading1 failed — recovering:', e)
        await sendBotMessages([t("Forgive me, dear — the connection wavered for a breath. Tell me once more what's weighing on you?")])
        updateState({ state: 'DEEPENING_1', inputEnabled: true, inputPlaceholder: t("Share what's in your heart..."), inputType: 'text' })
        return
      }

      if (subBucket) {
        updateUserData({ subBucket })
      }

      await sendBotMessages(messages)

      if (needsClarification) {
        updateState({
          state: 'BUCKET_CLARIFICATION',
          inputEnabled: false,
          showBucketButtons: true,
        })
      } else if (currentChat.userData.chatFlow === 'b') {
        // B skips DEEPENING_2 ("how long?") — step 1 already asked what she wants,
        // and FUTURE_PACING is the handler that stores that answer.
        updateState({
          state: 'FUTURE_PACING',
          inputEnabled: true,
          inputPlaceholder: t("Tell me what you want..."),
          inputType: 'text',
        })
      } else {
        updateState({
          state: 'DEEPENING_2',
          inputEnabled: true,
          inputPlaceholder: t("Take your time..."),
          // The woven arm reaches here straight from EMAIL_CAPTURE, which leaves
          // the input as type="email" — native form validation then rejects any
          // reply that isn't an email address.
          inputType: 'text',
        })
      }
    },
    [sendBotMessages, updateState, updateUserData],
  )

  const handleNameCapture = useCallback(async (input: string) => {
    const capitalized = nameFromAnswer(input, 'self')
    updateUserData({ firstName: capitalized })

    // Palm "quiz bridge" traffic: the ad hook already told us the topic, so skip
    // the bucket picker and go straight into the (love) deepening. Mirrors the
    // non-'someone' path of handleBucketSelect — kept inline to avoid stale
    // firstName state and a use-before-declaration on handleBucketSelect.
    const palm = parsePalmParams(window.location.search)
    if (palm) {
      const bucket = hookToBucket(palm.hook)
      // fb-palm derail fix (improve-v1/04-fb-palm-derail-PROVEN.md): carry the palm
      // identity into userData so the shared reading/crisis builders honor it instead
      // of dropping to the generic love script. Palm-only ⇒ no impact on other funnels.
      const palmCfg = SIGNS[palm.sign]
      updateUserData({
        bucket,
        palmReading: palmCfg.reading[palm.thumb],
        palmMark: palmCfg.mark[palm.thumb],
      })

      await sendBotMessages([
        t("It's lovely to meet you, {capitalized}.", { capitalized }),
        t("Everything we discuss stays between us... our secret."),
      ])
      await sendBotMessages([
        t("I can feel warmth radiating from your heart, {capitalized}...", { capitalized }),
        t("But there's a flicker of shadow there too..."),
      ])
      // no-optin variant: skip the email anchor, go straight into the reading.
      if (skipEmail()) {
        await sendBotMessages([
          t("Let's look deeper together..."),
          t("Tell me more about what's on your mind..."),
        ])
        updateState({
          state: 'DEEPENING_1',
          inputEnabled: true,
          inputPlaceholder: t("Share what's in your heart..."),
          inputType: 'text',
        })
        return
      }

      await sendBotMessages([
        t("Before I look deeper, I need to anchor our connection..."),
        t("Sometimes the visions continue after we speak..."),
        t("Where should I send them if more is revealed?"),
      ])

      updateState({
        state: 'EMAIL_CAPTURE',
        inputEnabled: true,
        inputPlaceholder: t("Your email..."),
        inputType: 'email',
      })
      return
    }

    // Tarot "decode-him card" bridge traffic: same skip-the-bucket-picker shape as
    // palm (love inferred from the hook), but the card identity already lives in the
    // opener, so the deeper flow stays the GENERIC engine — no palm-style identity
    // is written to userData. Tarot-only ⇒ no impact on other funnels.
    const tarot = parseTarotParams(window.location.search)
    if (tarot) {
      updateUserData({ bucket: tarotHookToBucket(tarot.hook) })

      await sendBotMessages([
        t("It's lovely to meet you, {capitalized}.", { capitalized }),
        t("Everything we discuss stays between us... our secret."),
      ])
      await sendBotMessages([
        t("I can feel warmth radiating from your heart, {capitalized}...", { capitalized }),
        t("But there's a flicker of shadow there too..."),
      ])
      // no-optin variant: skip the email anchor, go straight into the reading.
      if (skipEmail()) {
        await sendBotMessages([
          t("Let's look deeper together..."),
          t("Tell me more about what's on your mind..."),
        ])
        updateState({
          state: 'DEEPENING_1',
          inputEnabled: true,
          inputPlaceholder: t("Share what's in your heart..."),
          inputType: 'text',
        })
        return
      }

      await sendBotMessages([
        t("Before I look deeper, I need to anchor our connection..."),
        t("Sometimes the visions continue after we speak..."),
        t("Where should I send them if more is revealed?"),
      ])

      updateState({
        state: 'EMAIL_CAPTURE',
        inputEnabled: true,
        inputPlaceholder: t("Your email..."),
        inputType: 'email',
      })
      return
    }

    // /fb-read bridge traffic: the same skip-the-bucket-picker shape as palm and
    // tarot. Every read hook is a love question — readHookToBucket returns 'love'
    // for all three — so the picker re-asks her the question the ad already asked.
    //
    // 🔴 THIS BRANCH WAS MISSING, AND ONLY A LIVE WALK FOUND IT (2026-09-01).
    // readHookToBucket was imported at the top of this file and never called, so
    // /fb-read fell straight through to the generic base-V1 path below and showed
    // her the four topic cards after the cup. Palm and tarot each had their branch;
    // read's was written as an import and never wired. An unused import is not a
    // type error, and no test covered it, so nothing flagged it.
    //
    // The cost was not only the extra step: her AWeber bucket tag became whatever
    // she clicked rather than what the ad asked, so a woman who came through a love
    // ad could be filed under money.
    //
    // Deliberately IDENTICAL to the tarot branch above, including its two message
    // pairs — Joel asked for /fb-read to behave as the tarot landers do.
    const read = parseReadParams(window.location.search)
    if (read) {
      // 🔴 readHook IS THE DEEP FLOW’S ONLY CLUE. The symbol identity already rides in
      // the opener and the reflect prompt, so nothing was carried past this point. But the
      // base prompt’s SEEKING_LOVE cold reads include "There’s someone who already thinks
      // of you in quiet moments" — the exact sentence still-think’s guard forbids — and
      // every read hook buckets to love, so every read seeker was being offered it. Two of
      // seven of Joel’s persona walks produced it near-verbatim. readDirective() in
      // prompts.ts reads this field. Joel’s fix, taken as he wrote it.
      updateUserData({ bucket: readHookToBucket(read.hook), readHook: read.hook })

      await sendBotMessages([
        t("It's lovely to meet you, {capitalized}.", { capitalized }),
        t("Everything we discuss stays between us... our secret."),
      ])
      await sendBotMessages([
        t("I can feel warmth radiating from your heart, {capitalized}...", { capitalized }),
        t("But there's a flicker of shadow there too..."),
      ])
      // no-optin variant: skip the email anchor, go straight into the reading.
      if (skipEmail()) {
        await sendBotMessages([
          t("Let's look deeper together..."),
          t("Tell me more about what's on your mind..."),
        ])
        updateState({
          state: 'DEEPENING_1',
          inputEnabled: true,
          inputPlaceholder: t("Share what's in your heart..."),
          inputType: 'text',
        })
        return
      }

      await sendBotMessages([
        t("Before I look deeper, I need to anchor our connection..."),
        t("Sometimes the visions continue after we speak..."),
        t("Where should I send them if more is revealed?"),
      ])

      updateState({
        state: 'EMAIL_CAPTURE',
        inputEnabled: true,
        inputPlaceholder: t("Your email..."),
        inputType: 'email',
      })
      return
    }

    // Belief-lane traffic (/fb/chat?lane=<id>): the /fb-read shape — skip the topic
    // buttons (the lane already said the topic), set the bucket, and carry the lane into
    // userData so laneDirective() in the shared reading/crisis builders keeps it alive
    // after the opener (improve-v1/04-fb-palm-derail-PROVEN.md is the failure this
    // guards against). Beats 3–5 replace "It's lovely to meet you" and the warmth lines.
    // The email ask is unchanged (D3). Beat 6, the lane's first question, is asked as the
    // FIRST DEEPENING INPUT: it is the last message before state DEEPENING_1, so her
    // answer becomes userData.concern and feeds reading1 — sent here when the email gate
    // is off, else in handleEmailCapture after "The link is complete.". The "our secret"
    // line is kept (README decision) and sits right before beat 6 on both paths.
    const lane = resolveLane()
    if (lane) {
      updateUserData({ bucket: lane.bucket, lane: lane.id })

      await sendBotMessages(laneOpenerAfterName(lane, capitalized))
      // no-optin variant: no email anchor, so beat 6 opens the deepening right here.
      if (skipEmail()) {
        await sendBotMessages([
          "Everything we discuss stays between us... our secret.",
          laneQuestion(lane, capitalized),
        ])
        updateState({
          state: 'DEEPENING_1',
          inputEnabled: true,
          inputPlaceholder: t("Share what's in your heart..."),
          inputType: 'text',
        })
        return
      }

      await sendBotMessages([
        "Before I look deeper, I need to anchor our connection...",
        "Sometimes the visions continue after we speak...",
        "Where should I send them if more is revealed?",
      ])

      updateState({
        state: 'EMAIL_CAPTURE',
        inputEnabled: true,
        inputPlaceholder: t("Your email..."),
        inputType: 'email',
      })
      return
    }

    // /fb chat-flow B: the name gets a reading (candle + name number) instead of
    // "It's lovely to meet you". Same topic buttons after it.
    await sendBotMessages(
      chatFlowRef.current === 'b'
        ? fbBNameLines(capitalized, openerRef.current)
        : [
            t("It's lovely to meet you, {capitalized}.", { capitalized }),
            t("Everything we discuss stays between us... our secret."),
            t("Now, what's weighing on your heart today, dear?"),
          ],
    )

    updateState({
      state: 'BUCKET_SELECTION',
      inputEnabled: false,
      showBucketButtons: true,
    })
  }, [sendBotMessages, updateState, updateUserData])

  // === PALM VERSION C — read HER answer to the opener question ===
  // The LLM reflects what she just shared (woven with the thumb), then we earn
  // the name → existing love deepening. Her answer becomes userData.concern so
  // it enriches the later reading/shadow steps. Falls back to the static read
  // on any failure (incl. no backend) so the funnel never stalls.
  const handlePalmReflect = useCallback(async (input: string) => {
    const palm = parsePalmParams(window.location.search)
    updateUserData({ concern: input })

    let llm: string[] | null = null
    if (palm) {
      try {
        updateState({ isTyping: true })
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'palmReflect',
            palmSign: palm.sign,
            palmHook: palm.hook,
            palmThumb: palm.thumb,
            userData: chat.userData,
            input,
          }),
        })
        if (res.ok) {
          const data = await res.json()
          if (Array.isArray(data.messages) && data.messages.length) llm = data.messages
        }
      } catch {
        // ignore — fall back below
      }
      updateState({ isTyping: false })
    }

    if (llm) await sendBotMessages(llm)
    else if (palm) await sendBotMessages(palmReflectFallback(palm.sign, palm.hook, palm.thumb))

    await sendBotMessage(t("Before we go deeper, tell me… what should I call you, dear?"))
    updateState({
      state: 'NAME_CAPTURE',
      inputEnabled: true,
      inputPlaceholder: t("Your name..."),
    })
  }, [chat.userData, sendBotMessage, sendBotMessages, updateState, updateUserData])

  // === TAROT VERSION C — read HER answer to the opener question ===
  // Parallel to handlePalmReflect: the LLM reflects what she just shared (woven
  // with the drawn card, reading HIM as a tendency-never-verdict), then earns the
  // name → existing love deepening. Falls back to the static reveal on any failure.
  const handleTarotReflect = useCallback(async (input: string) => {
    const tarot = parseTarotParams(window.location.search)
    updateUserData({ concern: input })

    let llm: string[] | null = null
    if (tarot) {
      try {
        updateState({ isTyping: true })
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'tarotReflect',
            tarotDeck: tarot.deck,
            tarotHook: tarot.hook,
            tarotCard: tarot.card,
            userData: chat.userData,
            input,
          }),
        })
        if (res.ok) {
          const data = await res.json()
          if (Array.isArray(data.messages) && data.messages.length) llm = data.messages
        }
      } catch {
        // ignore — fall back below
      }
      updateState({ isTyping: false })
    }

    if (llm) await sendBotMessages(llm)
    else if (tarot) await sendBotMessages(tarotReflectFallback(tarot.deck, tarot.hook, tarot.card))

    await sendBotMessage(t("Before we go deeper, tell me… what should I call you, dear?"))
    updateState({
      state: 'NAME_CAPTURE',
      inputEnabled: true,
      inputPlaceholder: t("Your name..."),
    })
  }, [chat.userData, sendBotMessage, sendBotMessages, updateState, updateUserData])

  const handleReadReflect = useCallback(async (input: string) => {
    const read = parseReadParams(window.location.search)
    updateUserData({ concern: input })

    let llm: string[] | null = null
    if (read) {
      try {
        updateState({ isTyping: true })
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'readReflect',
            readDevice: read.device,
            readHook: read.hook,
            readCard: read.option,
            userData: chat.userData,
            input,
          }),
        })
        if (res.ok) {
          const data = await res.json()
          if (Array.isArray(data.messages) && data.messages.length) llm = data.messages
        }
      } catch {
        // ignore — fall back below
      }
      updateState({ isTyping: false })
    }

    // Fallback = the rest of the WRITTEN read, minus the opening bubble she has
    // already seen. So a failed model call degrades to Version B's copy rather
    // than to silence — which is why Version C still needs the read written out.
    if (llm) await sendBotMessages(llm)
    else if (read) await sendBotMessages(readReflectFallback(read.device, read.hook, read.option))

    await sendBotMessage(t("Before we go deeper, tell me… what should I call you, dear?"))
    updateState({
      state: 'NAME_CAPTURE',
      inputEnabled: true,
      inputPlaceholder: t("Your name..."),
    })
  }, [chat.userData, sendBotMessage, sendBotMessages, updateState, updateUserData])

  const handlePersonNameCapture = useCallback(async (input: string) => {
    const capitalized = nameFromAnswer(input, 'other')
    updateUserData({ personName: capitalized })

    // no-optin variant: skip the email anchor, go straight into the reading.
    if (skipEmail()) {
      await sendBotMessages([
        `${capitalized}...`,
        t("The moment you typed that name, I felt something shift."),
        t("Tell me... what's happening between you?"),
      ])
      updateState({
        state: 'DEEPENING_1',
        inputEnabled: true,
        inputPlaceholder: t("Share what's in your heart..."),
        inputType: 'text',
      })
      return
    }

    // Opener test arms (v1_fb_opener_2026) answer the name with their own payoff line;
    // control is today's lines, untouched.
    const opener = chatFlowRef.current === 'b' ? openerRef.current : undefined
    await sendBotMessages([
      ...(opener
        ? fbBPersonLines(capitalized, opener)
        : [`${capitalized}...`, t("The moment you typed that name, I felt something shift.")]),
      t("Before I look deeper, I need to anchor our connection..."),
      t("Where should I send any visions that come after we speak?"),
    ])

    updateState({
      state: 'EMAIL_CAPTURE',
      inputEnabled: true,
      inputPlaceholder: t("Your email..."),
      inputType: 'email',
    })
  }, [sendBotMessages, updateState, updateUserData])

  const handleEmailCapture = useCallback(async (input: string, currentChat: ChatState) => {
    if (!input.includes('@') || !input.includes('.')) {
      await sendBotMessage(t("I need a way to reach you, dear... please share your email."))
      updateState({ inputEnabled: true })
      return
    }

    updateUserData({ email: input.trim() })

    // Capture lead
    console.log('Lead captured:', input.trim())
    try {
      const fbpMatch = typeof document !== 'undefined'
        ? document.cookie.match(/(?:^|;\s*)_fbp=([^;]*)/)
        : null;
      const fbcMatch = typeof document !== 'undefined'
        ? document.cookie.match(/(?:^|;\s*)_fbc=([^;]*)/)
        : null;

      // Which fb-palm ad "sign" this visitor came through (thumb / hand-size /
      // finger-shape / …). Sent to /api/lead so the server can scope the price
      // pool: the $55/$35 sliding close runs on the THUMB ads ONLY (Joel, 7/14 —
      // "the test should go on to thumb"). Defaults to 'thumb' because the bridge
      // deliberately omits `&sign=` for its default sign, so a palm visitor with no
      // sign param IS thumb. Also reused for the PostHog identify below.
      const phFunnel = getPostHogFunnel() ?? 'v1'
      const palmSign = phFunnel === 'palm'
        ? (parsePalmParams(window.location.search)?.sign ?? 'thumb')
        : undefined
      // Which palm ad HOOK she came through. Recorded on the order-bump exposure
      // so that test breaks down per hook as well as per sign (one sign runs
      // several hooks). Already validated by parsePalmParams — an unrecognised
      // hook yields undefined rather than a junk label. Unlike `sign` there is no
      // sensible default: a palm visitor with no valid hook simply has none.
      const palmHook = phFunnel === 'palm'
        ? parsePalmParams(window.location.search)?.hook
        : undefined
      // /fb-tarot: which deck/hook/card she came through. Gated on the funnel because
      // the attribution is tab-scoped and would otherwise tag a later palm lead.
      //
      // 🔴 NEVER send these as `sign` on /api/lead — that field feeds the palm price
      // pool, and tarot pricing is a fixed variant (35_tarot). They go as their own
      // `tarot*` fields instead (2026-07-31), so the commitment-gate exposure can be
      // broken down per tarot lander the way palm's is broken down per sign. The
      // exposure row is written ONCE per subject and `conversations` has no deck/hook
      // column, so anything not sent here can never be recovered.
      const tarot = phFunnel === 'tarot' ? tarotEventProps() : undefined
      // /fb-read: which DEVICE she came through (tea / dream / …). Sent so the lead
      // can be TAGGED per device while the free list itself stays keyed on the
      // FUNNEL (AWEBER_LIST_ID_READ) — a future device then needs a new tag value
      // and no new list, no AWeber setup. Gated on the funnel exactly as `tarot`
      // is: the params are tab-scoped and would otherwise tag a later non-read lead.
      //
      // 🔴 THIS IS THE DEVICE SHE WAS SHOWN, NOT THE RAW PARAM. parseReadParams
      // already falls an unknown `?device=` back to DEFAULT_DEVICE, which is what
      // the lander rendered from. Tagging the URL's claim instead would file her
      // under a device whose reading she never actually saw.
      const readParams = phFunnel === 'read' ? parseReadParams(window.location.search) : null
      const readDevice = readParams?.device
      // Her ad HOOK, recorded on the gate + bump exposures so /fb-read breaks down
      // per lander the way tarot and palm already do. One-shot: the exposure row is
      // written once per subject and can never be back-filled.
      const readHook = readParams?.hook
      // Belief lane (/fb?lane=<id>) for the tab — the `lane-<id>` AWeber tag and
      // conversations.lane. Absent on every non-lane lead, so the body is unchanged.
      const laneProps = laneEventProps()

      const leadRes = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: input.trim(),
          firstName: currentChat.userData.firstName,
          bucket: currentChat.userData.bucket,
          trackdeskClickId: getTrackdeskClickId(),
          gclid: getGclid(),
          funnel: currentFunnel(),
          sign: palmSign,
          hook: palmHook,
          // Tarot lander identity for the commitment-gate exposure breakdown.
          // `facing`/`angle` are sent already-derived (registry-driven, see
          // tarotAttribution.toProps) rather than re-derived server-side: it keeps
          // the server free of a 4th tarot roster to drift out of sync, and it
          // records the grouping AS IT WAS at exposure time, so recategorising a
          // hook later can't retroactively rewrite past rows.
          ...(tarot
            ? {
                tarotDeck: tarot.deck,
                tarotHook: tarot.hook,
                tarotFacing: tarot.facing,
                tarotAngle: tarot.angle,
              }
            : {}),
          ...(readDevice ? { readDevice } : {}),
          ...(readHook ? { readHook } : {}),
          ...laneProps,
          fbp: fbpMatch ? decodeURIComponent(fbpMatch[1]) : undefined,
          fbc: fbcMatch ? decodeURIComponent(fbcMatch[1]) : undefined,
        }),
      })

      // V1 price split test — server returns the variant assigned to this email.
      // Capture into chat state so pitch copy + buttons + FB Pixel use it.
      // Skipped under the ?close=55 preview override so the forced sliding-scale
      // copy isn't clobbered by the real assigned variant mid-session.
      try {
        const leadData = await leadRes.json()
        const previewingClose = new URLSearchParams(window.location.search).get('close') === '55'
        const patch: Partial<UserData> = {}
        if (!previewingClose && leadData?.priceDollars && leadData?.downsellDollars) {
          patch.priceDollars = leadData.priceDollars
          patch.downsellDollars = leadData.downsellDollars
          patch.priceVariantId = leadData.priceVariant ?? undefined
        }
        // Commitment-gate arm rides the SAME response but is independent of the
        // price payload — it comes from the experiment framework, not the pool, so
        // it must still be captured for a returning visitor whose price came off
        // their stored row. Only ever set to true; absent ⇒ plain PurchaseCTA.
        if (leadData?.commitmentGate === true) patch.commitmentGate = true
        // Order-bump arm — same deal as the gate: framework-assigned, independent
        // of the price payload, and only ever set to true. Absent ⇒ the buy CTA
        // goes straight to Stripe exactly as it does today.
        if (leadData?.orderBump === true) patch.orderBump = true
        // Which COPY arm that bump renders. Validated rather than trusted: it is
        // rendered into the offer card, and /api/checkout independently resolves
        // the same arm for the Stripe line, so a junk value here must fall back
        // to control instead of producing a blank card.
        if (isBumpCopyVariant(leadData?.bumpCopy)) patch.bumpCopy = leadData.bumpCopy
        // What the DOWNSELL bump will cost (v1_downsell_bump_price_2026). The card
        // could not read this anywhere until now — the field was declared and read
        // but never sent, so it was permanently undefined and every card fell back
        // to $9.77 while arm A charged $12.77.
        //
        // 🔴 VALIDATED, NOT TRUSTED — resolveBumpCents accepts only the closed set
        // {1277, 977}. It is rendered into the offer card AND, more importantly, it
        // is what she reads before consenting to a charge, so a junk value must land
        // on the tier default rather than draw an arbitrary price. Absent ⇒ the key
        // is simply not set and the card keeps today's $9.77 fallback.
        if (typeof leadData?.bumpCentsDownsell === 'number') {
          patch.bumpCentsDownsell = resolveBumpCents(leadData.bumpCentsDownsell, 'downsell')
        }
        // Close-depth arm — framework-assigned at lead capture, same shape as
        // orderBump. Only ever set to 'deep'; absent ⇒ today's close, unchanged.
        // No preview guard is needed (unlike the ?close=55 price override above):
        // the server never sends this key on the control arm, so a ?close_depth=deep
        // self-test can't be clobbered by the response.
        if (leadData?.closeDepth === 'deep') patch.closeDepth = 'deep'
        if (Object.keys(patch).length > 0) updateUserData(patch)
      } catch { /* response body parse is best-effort */ }

      // Track Lead event with Facebook. Pixel-only here — /api/lead above
      // already fired the server-side Lead with the same deterministic
      // event_id. skipServerRelay avoids a duplicate "Deduplicated" row in
      // Meta Events Manager. (V2 trackLead callers don't pass the flag.)
      trackLead(input.trim(), currentChat.userData.firstName || undefined, { skipServerRelay: true })
        .catch(() => { /* non-blocking */ })
      trackGAdsLead()

      // PostHog Phase 2: V1/fb lead capture. Identify so server-side
      // purchase_completed (uses email as distinctId) merges with the
      // client's anonymous distinctId from earlier lander_view events.
      {
        // phFunnel / palmSign are resolved above (shared with the /api/lead body).
        // palmSign is set as a PERSON property at identify so the server-side
        // purchase_completed (same email distinctId) can be broken down per
        // sign without touching the payment path.
        identifyPH(input.trim(), {
          funnel: phFunnel,
          first_name: currentChat.userData.firstName || undefined,
          ...(palmSign ? { palm_sign: palmSign } : {}),
          // Tarot mirror of palm_sign. The SERVER-side purchase_completed events (main
          // $35/$25 plus all four upsell emitters) key off the email distinctId and
          // have no tarot params available, so PERSON properties are what make tarot
          // revenue breakable-down per deck / per facing without ever touching the
          // payment path or Stripe metadata.
          ...(tarot
            ? {
                tarot_deck: tarot.deck,
                tarot_facing: tarot.facing,
                tarot_hook: tarot.hook,
                // The hook's ad angle ('decode-him' | 'trust' | 'self-frame'). Mirrors
                // tarot_hook: the server-side purchase_completed has no tarot params, so
                // this is what makes revenue breakable-down by angle GROUP rather than
                // by listing every hook.
                tarot_angle: tarot.angle,
                tarot_card: tarot.card,
              }
            : {}),
          // Belief lane as a PERSON property, for the same reason as tarot_deck: the
          // server-side purchase_completed events key off this identity and carry no
          // lane of their own, so this is what makes revenue breakable-down per lane.
          ...laneProps,
        })
        trackPH('lead_captured', {
          funnel: phFunnel,
          step: 'chat',
          sign: palmSign ?? tarot?.deck,
          ...(tarot ?? {}),
          ...laneProps,
        })
      }
    } catch (e) {
      console.error('Failed to save lead:', e)
    }

    // Woven arm (v1_clearing_theme_palm_2026) — redundant-loop removal. In the
    // palm Version-C flow she ALREADY opened up at PALM_REFLECT (stored on
    // userData.concern), so DON'T re-ask "tell me more about what's on your mind".
    // Acknowledge what she shared and go straight into the first reading. The
    // guard (woven + a concern already captured) only holds for palm C, so control
    // and every other funnel keep the normal DEEPENING_1 re-ask below.
    if (currentChat.userData.promptVariant === 'woven' && currentChat.userData.concern) {
      await sendBotMessages([
        t("Thank you, {firstName}. The link is complete.", { firstName: currentChat.userData.firstName }),
        t("I've held everything you shared, dear... now let me look deeper."),
      ])
      await runReading1(currentChat.userData.concern, currentChat)
      return
    }

    // Belief lane: beat 6, the lane's first question, replaces the generic "tell me
    // more" pair as the first deepening input (see handleNameCapture). Read off
    // userData — set at name capture — so a restored session keeps it.
    const lane = getLane(currentChat.userData.lane)
    if (lane) {
      await sendBotMessages([
        `Thank you, ${currentChat.userData.firstName}. The link is complete.`,
        "Everything we discuss stays between us... our secret.",
        laneQuestion(lane, currentChat.userData.firstName || 'dear'),
      ])
      updateState({
        state: 'DEEPENING_1',
        inputEnabled: true,
        inputPlaceholder: t("Share what's in your heart..."),
        inputType: 'text',
      })
      return
    }

    await sendBotMessages([
      // /fb chat-flow B drops "The link is complete." (it leads nowhere).
      currentChat.userData.chatFlow === 'b'
        ? t("Thank you, {firstName}.", { firstName: currentChat.userData.firstName })
        : t("Thank you, {firstName}. The link is complete.", { firstName: currentChat.userData.firstName }),
      t("Now, tell me more about what's on your mind..."),
      t("Your thoughts, your feelings... I'm listening."),
    ])

    updateState({
      state: 'DEEPENING_1',
      inputEnabled: true,
      inputPlaceholder: t("Share what's in your heart..."),
      inputType: 'text',
    })
  }, [sendBotMessage, sendBotMessages, updateState, updateUserData, runReading1])

  // === EXPANDED FLOW HANDLERS ===

  // DEEPENING_1: Initial concern - leads to READING_1
  // /fb chat-flow B: one reading step (fbB2 / fbB3). Sends the step, shows the
  // messages, then moves to `next`. On failure it re-enables input in place so her
  // next message retries the step, the same never-freeze rule as A's handlers.
  const runFbBStep = useCallback(
    async (
      action: 'fbB2' | 'fbB3',
      userData: UserData,
      input: string,
      currentChat: ChatState,
      next: { state: ChatState['state']; inputPlaceholder: string },
    ) => {
      let messages: string[] = []
      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, userData, input, earlier: fbBEarlier(currentChat) }),
        })
        if (!response.ok) throw new Error(`${action} HTTP ${response.status}`)
        const data = await response.json()
        messages = Array.isArray(data?.messages) ? data.messages : []
      } catch (e) {
        console.error(`${action} failed — recovering:`, e)
        await sendBotMessages([t("Forgive me, dear — the connection wavered for a breath. Tell me again?")])
        updateState({ inputEnabled: true })
        return
      }
      await sendBotMessages(messages)
      updateState({ state: next.state, inputEnabled: true, inputPlaceholder: next.inputPlaceholder, inputType: 'text' })
    },
    [sendBotMessages, updateState],
  )

  // /fb chat-flow B reaches the offer from CRISIS_COST without the permission button
  // (one yes, not two). runPermission is declared further down, so the call goes
  // through this ref, set right after it.
  const runPermissionRef = useRef<((ud: UserData, echo: boolean, earlier?: string[]) => Promise<void>) | null>(null)

  const handleDeepening1 = useCallback(async (input: string, currentChat: ChatState) => {
    const intent = detectIntent(input)
    const firstName = currentChat.userData.firstName || 'dear'

    // CRITICAL: Handle crisis/safety first
    if (intent === 'crisis_safety') {
      await sendBotMessages(getCrisisSafetyResponse())
      updateState({ state: 'END', inputEnabled: false })
      return
    }

    if (intent === 'inappropriate') {
      await sendBotMessages(getInappropriateResponse())
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'gibberish') {
      await sendBotMessages(getGibberishResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'too_short' && currentChat.userData.chatFlow !== 'b') { // B: no pushback, the reading takes what she gave
      await sendBotMessages(getTooShortResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'ai_question') {
      await sendBotMessages(getAIDeflectionResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'price_question') {
      await sendBotMessages(getPriceQuestionResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    const sanitized = sanitizeInput(input)
    await runReading1(sanitized, currentChat)
  }, [sendBotMessages, updateState, runReading1])

  // DEEPENING_2: Follow-up response - leads to READING_2
  const handleDeepening2 = useCallback(async (input: string, currentChat: ChatState) => {
    const intent = detectIntent(input)
    const firstName = currentChat.userData.firstName || 'dear'

    if (intent === 'crisis_safety') {
      await sendBotMessages(getCrisisSafetyResponse())
      updateState({ state: 'END', inputEnabled: false })
      return
    }

    if (intent === 'inappropriate') {
      await sendBotMessages(getInappropriateResponse())
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'gibberish') {
      await sendBotMessages(getGibberishResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'too_short') {
      await sendBotMessages(getTooShortResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'ai_question') {
      await sendBotMessages(getAIDeflectionResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'price_question') {
      await sendBotMessages(getPriceQuestionResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    const sanitized = sanitizeInput(input)
    updateUserData({ deeperResponse: sanitized })
    updateState({ inputEnabled: false })

    // Call Claude API for READING_2
    let messages: string[] = []
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reading2',
          userData: { ...currentChat.userData, deeperResponse: sanitized },
          input: sanitized,
        }),
      })
      if (!response.ok) throw new Error(`reading2 HTTP ${response.status}`)
      const data = await response.json()
      messages = Array.isArray(data?.messages) ? data.messages : []
    } catch (e) {
      // Never freeze mid-reading: re-enable input in place so the next message
      // retries this beat (freeze class, 2026-07-17).
      console.error('reading2 failed — recovering:', e)
      await sendBotMessages([t("Forgive me, dear — the connection wavered for a breath. Say that once more?")])
      updateState({ inputEnabled: true })
      return
    }
    await sendBotMessages(messages)

    // Reading ends with future pacing question
    updateState({
      state: 'FUTURE_PACING',
      inputEnabled: true,
      inputPlaceholder: t("Paint the picture..."),
    })
  }, [sendBotMessages, updateState, updateUserData])

  // FUTURE_PACING: Their vision - leads to FUTURE_VALIDATION
  const handleFuturePacing = useCallback(async (input: string, currentChat: ChatState) => {
    const intent = detectIntent(input)
    const firstName = currentChat.userData.firstName || 'dear'

    if (intent === 'crisis_safety') {
      await sendBotMessages(getCrisisSafetyResponse())
      updateState({ state: 'END', inputEnabled: false })
      return
    }

    if (intent === 'inappropriate') {
      await sendBotMessages(getInappropriateResponse())
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'gibberish') {
      await sendBotMessages(getGibberishResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'too_short' && currentChat.userData.chatFlow !== 'b') { // B: no pushback, the reading takes what she gave
      await sendBotMessages(getTooShortResponse(firstName, 'vision'))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'ai_question') {
      await sendBotMessages(getAIDeflectionResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'price_question') {
      await sendBotMessages(getPriceQuestionResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    const sanitized = sanitizeInput(input)
    updateUserData({ desires: sanitized })
    updateState({ inputEnabled: false })

    // /fb chat-flow B: step 2 (what's in the way), then straight to "where did it
    // start?" — B has no "how would that FEEL?" turn (FUTURE_VALIDATION).
    if (currentChat.userData.chatFlow === 'b') {
      await runFbBStep('fbB2', { ...currentChat.userData, desires: sanitized }, sanitized, currentChat, {
        state: 'CRISIS_REVEAL',
        inputPlaceholder: t("Where did this start..."),
      })
      return
    }

    // Call Claude API for future validation
    let messages: string[] = []
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'futureValidation',
          userData: { ...currentChat.userData, desires: sanitized },
          input: sanitized,
        }),
      })
      if (!response.ok) throw new Error(`futureValidation HTTP ${response.status}`)
      const data = await response.json()
      messages = Array.isArray(data?.messages) ? data.messages : []
    } catch (e) {
      // Never freeze mid-reading: re-enable input in place so the next message
      // retries this beat (freeze class, 2026-07-17).
      console.error('futureValidation failed — recovering:', e)
      await sendBotMessages([t("Forgive me, dear — the connection wavered for a breath. Tell me again?")])
      updateState({ inputEnabled: true })
      return
    }
    await sendBotMessages(messages)

    // Validation ends with emotional question
    updateState({
      state: 'FUTURE_VALIDATION',
      inputEnabled: true,
      inputPlaceholder: t("How would that feel..."),
    })
  }, [sendBotMessages, updateState, updateUserData, runFbBStep])

  // FUTURE_VALIDATION: Emotional response - leads to CRISIS_REVEAL
  const handleFutureValidation = useCallback(async (input: string, currentChat: ChatState) => {
    const intent = detectIntent(input)
    const firstName = currentChat.userData.firstName || 'dear'

    if (intent === 'crisis_safety') {
      await sendBotMessages(getCrisisSafetyResponse())
      updateState({ state: 'END', inputEnabled: false })
      return
    }

    if (intent === 'inappropriate') {
      await sendBotMessages(getInappropriateResponse())
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'gibberish') {
      await sendBotMessages(getGibberishResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'too_short') {
      await sendBotMessages(getTooShortResponse(firstName, 'emotional'))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'ai_question') {
      await sendBotMessages(getAIDeflectionResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'price_question') {
      await sendBotMessages(getPriceQuestionResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'clarification') {
      await sendBotMessages(getClarificationResponse(firstName, 'future_validation'))
      updateState({ inputEnabled: true })
      return
    }

    const sanitized = sanitizeInput(input)
    updateUserData({ emotionalResponse: sanitized })
    updateState({ inputEnabled: false })

    // Call Claude API for crisis reveal
    let messages: string[] = []
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'crisisReveal',
          userData: { ...currentChat.userData, emotionalResponse: sanitized },
          input: sanitized,
        }),
      })
      if (!response.ok) throw new Error(`crisisReveal HTTP ${response.status}`)
      const data = await response.json()
      messages = Array.isArray(data?.messages) ? data.messages : []
    } catch (e) {
      // Never freeze mid-reading: re-enable input in place so the next message
      // retries this beat (freeze class, 2026-07-17).
      console.error('crisisReveal failed — recovering:', e)
      await sendBotMessages([t("Forgive me, dear — the connection wavered for a breath. Tell me again?")])
      updateState({ inputEnabled: true })
      return
    }
    await sendBotMessages(messages)

    // Crisis reveal ends with question about source
    updateState({
      state: 'CRISIS_REVEAL',
      inputEnabled: true,
      inputPlaceholder: t("Where did this start..."),
    })
  }, [sendBotMessages, updateState, updateUserData])

  // CRISIS_REVEAL response - leads to CRISIS_COST
  const handleCrisisReveal = useCallback(async (input: string, currentChat: ChatState) => {
    const intent = detectIntent(input)
    const firstName = currentChat.userData.firstName || 'dear'

    if (intent === 'crisis_safety') {
      await sendBotMessages(getCrisisSafetyResponse())
      updateState({ state: 'END', inputEnabled: false })
      return
    }

    if (intent === 'inappropriate') {
      await sendBotMessages(getInappropriateResponse())
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'gibberish') {
      await sendBotMessages(getGibberishResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'too_short' && currentChat.userData.chatFlow !== 'b') { // B: no pushback, the reading takes what she gave
      await sendBotMessages(getTooShortResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'ai_question') {
      await sendBotMessages(getAIDeflectionResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'price_question') {
      await sendBotMessages(getPriceQuestionResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'clarification' && currentChat.userData.chatFlow !== 'b') { // B: no pushback, the reading takes what she gave
      await sendBotMessages(getClarificationResponse(firstName, 'crisis_reveal'))
      updateState({ inputEnabled: true })
      return
    }

    const sanitized = sanitizeInput(input)
    updateUserData({ blockSource: sanitized })
    updateState({ inputEnabled: false })

    // /fb chat-flow B: step 3 (where it comes from, what it cost her), ending on
    // "are you ready to let it go?".
    if (currentChat.userData.chatFlow === 'b') {
      await runFbBStep('fbB3', { ...currentChat.userData, blockSource: sanitized }, sanitized, currentChat, {
        state: 'CRISIS_COST',
        inputPlaceholder: t("Type your answer..."),
      })
      return
    }

    // Call Claude API for crisis cost
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'crisisCost',
        userData: { ...currentChat.userData, blockSource: sanitized },
        input: sanitized,
      }),
    })
    const { messages } = await response.json()
    await sendBotMessages(messages)

    // Crisis cost ends with "what would it be worth" question
    updateState({
      state: 'CRISIS_COST',
      inputEnabled: true,
      inputPlaceholder: t("What would it be worth..."),
    })
  }, [sendBotMessages, updateState, updateUserData, runFbBStep])

  // CRISIS_COST response - if positive, skip urgency and go to permission
  const handleCrisisCost = useCallback(async (input: string, currentChat: ChatState) => {
    const intent = detectIntent(input)
    const firstName = currentChat.userData.firstName || 'dear'

    if (intent === 'crisis_safety') {
      await sendBotMessages(getCrisisSafetyResponse())
      updateState({ state: 'END', inputEnabled: false })
      return
    }

    if (intent === 'inappropriate') {
      await sendBotMessages(getInappropriateResponse())
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'gibberish') {
      await sendBotMessages(getGibberishResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'too_short' && currentChat.userData.chatFlow !== 'b') { // B: no pushback, the reading takes what she gave
      await sendBotMessages(getTooShortResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'ai_question') {
      await sendBotMessages(getAIDeflectionResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'price_question') {
      await sendBotMessages(getPriceQuestionResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    if (intent === 'clarification' && currentChat.userData.chatFlow !== 'b') { // B: no pushback, the reading takes what she gave
      await sendBotMessages(getClarificationResponse(firstName, 'crisis_cost'))
      updateState({ inputEnabled: true })
      return
    }

    const sanitized = sanitizeInput(input)
    updateUserData({ commitmentResponse: sanitized })
    updateState({ inputEnabled: false })

    // /fb chat-flow B: her yes goes straight to the diagnosis and the offer. A asks a
    // second time ("I need your full permission"). Anything short of a clear yes
    // falls through to A's urgency turn and the permission button below.
    if (currentChat.userData.chatFlow === 'b' && intent === 'positive' && runPermissionRef.current) {
      await runPermissionRef.current({ ...currentChat.userData, commitmentResponse: sanitized }, false, fbBEarlier(currentChat))
      return
    }

    // If they said yes/positive, skip urgency and go straight to permission
    if (intent === 'positive') {
      await sendBotMessages([
        t("I can feel your readiness, {firstName}...", { firstName: currentChat.userData.firstName }),
        t("The energy around you is shifting already."),
        t("I know exactly what needs to be cleared. But I need your full permission to begin."),
      ])

      updateState({
        state: 'PERMISSION_ASK',
        showPermissionButton: true,
        inputEnabled: false,
      })
      return
    }

    // Otherwise, build urgency
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'crisisUrgency',
        userData: { ...currentChat.userData, commitmentResponse: sanitized },
        input: sanitized,
      }),
    })
    const { messages } = await response.json()
    await sendBotMessages(messages)

    // Urgency ends with permission setup - show permission button
    updateState({
      state: 'PERMISSION_ASK',
      showPermissionButton: true,
      inputEnabled: false,
    })
  }, [sendBotMessages, updateState, updateUserData])

  const handlePitchResponse = useCallback(async (input: string, currentChat: ChatState) => {
    const intent = detectIntent(input)
    const firstName = currentChat.userData.firstName || 'dear'

    // CRITICAL: Handle crisis/safety first
    if (intent === 'crisis_safety') {
      await sendBotMessages(getCrisisSafetyResponse())
      updateState({ state: 'END', inputEnabled: false })
      return
    }

    // Handle inappropriate
    if (intent === 'inappropriate') {
      await sendBotMessages(getInappropriateResponse())
      updateState({ inputEnabled: true })
      return
    }

    // Handle gibberish
    if (intent === 'gibberish') {
      await sendBotMessages(getGibberishResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    // Handle AI questions
    if (intent === 'ai_question') {
      await sendBotMessages(getAIDeflectionResponse(firstName))
      updateState({ inputEnabled: true })
      return
    }

    // Handle positive intent
    if (intent === 'positive') {
      await sendBotMessage(t("I'm ready when you are, dear. Click the button to begin your transformation."))
      updateState({ inputEnabled: true })
      return
    }

    // Handle explicit decline
    if (intent === 'explicit_decline') {
      await sendBotMessages([
        t("I respect your decision, {firstName}.", { firstName: currentChat.userData.firstName }),
        t("The path is yours to walk."),
        t("If you ever feel ready, I'll be here."),
        t("Take care of yourself, dear."),
      ])
      updateState({
        state: 'GRACEFUL_EXIT',
        showPurchaseCTA: false,
        inputEnabled: false,
      })
      return
    }

    // Handle wants more free
    if (intent === 'wants_more_free') {
      await sendBotMessages([
        t("I wish I could tell you everything, {firstName}...", { firstName: currentChat.userData.firstName }),
        t("But what I've shared is all I can give freely."),
        t("To go deeper requires the clearing ritual."),
        t("Without it, anything more I say would be incomplete."),
      ])
      updateState({ inputEnabled: true })
      return
    }

    // Handle objections
    const newCount = currentChat.userData.objectionCount + 1
    updateUserData({ objectionCount: newCount })

    // After 3 objections, offer downsell.
    // Sliding-scale close: the fallback is NOT a lesser product — it's the same
    // clearing at the $35 grace offering she was already told about. Classic
    // variants keep the written-reading downsell byte-identical.
    if (newCount >= 3) {
      const slidingDown = isSlidingCloseVariant(currentChat.userData.priceVariantId)
      const graceDollars = currentChat.userData.downsellDollars ?? 25
      await sendBotMessages(slidingDown ? [
        t("I sense hesitation, {firstName}... and I won't push you.", { firstName: currentChat.userData.firstName }),
        t("But remember what I told you — money never closes this door. Not with me."),
        t("Let ${graceDollars} be your offering. The clearing is the same, every step of it.", { graceDollars }),
      ] : [
        t("I sense hesitation, {firstName}... and I won't push you.", { firstName: currentChat.userData.firstName }),
        t("Perhaps the full clearing isn't what you need right now."),
        t("Let me offer you this instead..."),
        t("A written reading - no ritual, just clarity."),
      ])
      updateState({
        state: 'DOWNSELL',
        showPurchaseCTA: false,
        showDownsellCTA: true,
        inputEnabled: false,
      })
      return
    }

    // Call Claude API for objection handling
    const sanitized = sanitizeInput(input)
    updateState({ inputEnabled: false })
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'objection',
        userData: currentChat.userData,
        input: sanitized,
        objectionCount: newCount,
      }),
    })
    const { messages } = await response.json()
    await sendBotMessages(messages)

    updateState({
      state: 'OBJECTION_HANDLING',
      inputEnabled: true,
    })
  }, [sendBotMessage, sendBotMessages, updateState, updateUserData])

  // === MAIN INPUT HANDLER ===

  // SUPPORT_TALK: she was pointed to outside help. She talks, Evelyn answers, nothing is sold.
  const handleSupportTalk = useCallback(async (input: string, currentChat: ChatState) => {
    if (detectIntent(input) === 'crisis_safety') {
      await sendBotMessages(getCrisisSafetyResponse())
      updateState({ state: 'END', inputEnabled: false })
      return
    }
    const said = sanitizeInput(input)
    const earlier = currentChat.messages
      .filter((m) => m.type !== 'system' && typeof m.content === 'string')
      .slice(-16)
      .map((m) => `${m.type === 'bot' ? 'Evelyn' : 'Her'}: ${m.content}`)
    let messages: string[] = []
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'supportTalk', userData: currentChat.userData, input: said, earlier }),
      })
      if (response.ok) messages = (await response.json())?.messages ?? []
    } catch (e) {
      console.error('supportTalk failed:', e)
    }
    await sendBotMessages(messages.length ? messages : [t("Your thoughts, your feelings... I'm listening.")])
    updateState({ inputEnabled: true })
  }, [sendBotMessages, updateState])

  const handleSend = useCallback(async (input: string) => {
    if (!input.trim()) return

    addMessage('user', input)
    updateState({ inputEnabled: false })

    // Get current state for handlers that need it
    const currentChat = chat

    switch (chat.state) {
      case 'NAME_CAPTURE':
        await handleNameCapture(input)
        break
      case 'PALM_REFLECT':
        await handlePalmReflect(input)
        break
      case 'READ_REFLECT':
        await handleReadReflect(input)
        break
      case 'TAROT_REFLECT':
        await handleTarotReflect(input)
        break
      case 'PERSON_NAME_CAPTURE':
        await handlePersonNameCapture(input)
        break
      case 'EMAIL_CAPTURE':
        await handleEmailCapture(input, currentChat)
        break
      // Expanded flow states
      case 'DEEPENING':
      case 'DEEPENING_1':
        await handleDeepening1(input, currentChat)
        break
      case 'DEEPENING_2':
        await handleDeepening2(input, currentChat)
        break
      case 'FUTURE_PACING':
        await handleFuturePacing(input, currentChat)
        break
      case 'FUTURE_VALIDATION':
        await handleFutureValidation(input, currentChat)
        break
      case 'CRISIS_REVEAL':
        await handleCrisisReveal(input, currentChat)
        break
      case 'CRISIS_COST':
        await handleCrisisCost(input, currentChat)
        break
      case 'PITCH':
      case 'OBJECTION_HANDLING':
        await handlePitchResponse(input, currentChat)
        break
      case 'SUPPORT_TALK':
        await handleSupportTalk(input, currentChat)
        break
      default:
        updateState({ inputEnabled: true })
    }
  }, [
    chat,
    addMessage,
    updateState,
    handleNameCapture,
    handlePalmReflect,
    handleTarotReflect,
    handlePersonNameCapture,
    handleEmailCapture,
    handleDeepening1,
    handleDeepening2,
    handleFuturePacing,
    handleFutureValidation,
    handleCrisisReveal,
    handleCrisisCost,
    handlePitchResponse,
    handleSupportTalk,
  ])

  // === BUCKET SELECTION HANDLER ===

  const handleBucketSelect = useCallback(async (bucket: Bucket) => {
    addMessage('user', pick('chat.bucketLabels', BUCKET_LABELS)[bucket])
    updateUserData({ bucket })
    updateState({ showBucketButtons: false, inputEnabled: false })

    const firstName = chat.userData.firstName
    const isReClarifying = chat.state === 'BUCKET_CLARIFICATION'

    // If re-clarifying after topic mismatch, ask for a fresh concern matching the bucket
    if (isReClarifying) {
      await sendBotMessage(t("Let's focus on {bucket} then, {firstName}...", { bucket: pick('chat.bucketLabels', BUCKET_LABELS)[bucket].toLowerCase(), firstName }))

      // Clear the old mismatched concern and ask fresh
      updateUserData({ concern: null })

      const freshPrompts: Record<Bucket, string> = {
        love: t("Tell me about your heart, dear... what's happening in your love life?"),
        money: t("Tell me about your relationship with money... what's weighing on you?"),
        purpose: t("Tell me about your path... what feels unclear or unfulfilled?"),
        someone: t("Tell me about this person... what's happening between you?"),
      }

      await sendBotMessage(freshPrompts[bucket])

      updateState({
        state: 'DEEPENING_1',
        inputEnabled: true,
        inputPlaceholder: t("Share what's on your heart..."),
      })
      return
    }

    const bucketResponses: Record<Bucket, string[]> = {
      love: [
        t("I can feel warmth radiating from your heart, {firstName}...", { firstName }),
        t("But there's a flicker of shadow there too..."),
      ],
      money: [
        t("I sense a weight you've been carrying, {firstName}...", { firstName }),
        t("The energy around your material world is turbulent."),
      ],
      purpose: [
        t("You're at a crossroads, aren't you, {firstName}...", { firstName }),
        t("I can feel it - a deep questioning."),
      ],
      someone: [
        t("There's someone on your mind, {firstName}...", { firstName }),
        t("I can feel their energy tangled with yours."),
        t("Tell me... what's their first name?"),
      ],
    }

    // /fb chat-flow B: the topic lines pick up the candle smoke instead.
    await sendBotMessages(
      chat.userData.chatFlow === 'b' ? fbBTopicLines(bucket, firstName || 'dear', chat.userData.opener) : bucketResponses[bucket],
    )

    if (bucket === 'someone') {
      updateState({
        state: 'PERSON_NAME_CAPTURE',
        inputEnabled: true,
        inputPlaceholder: t("Their first name..."),
      })
    } else if (skipEmail()) {
      // no-optin variant: skip the email anchor, go straight into the reading.
      await sendBotMessages([
        t("Let's look deeper together..."),
        t("Tell me more about what's weighing on you..."),
      ])
      updateState({
        state: 'DEEPENING_1',
        inputEnabled: true,
        inputPlaceholder: t("Share what's in your heart..."),
        inputType: 'text',
      })
    } else {
      await sendBotMessages([
        t("Before I look deeper, I need to anchor our connection..."),
        t("Sometimes the visions continue after we speak..."),
        t("Where should I send them if more is revealed?"),
      ])
      updateState({
        state: 'EMAIL_CAPTURE',
        inputEnabled: true,
        inputPlaceholder: t("Your email..."),
        inputType: 'email',
      })
    }
  }, [chat.state, chat.userData, addMessage, sendBotMessage, sendBotMessages, updateState, updateUserData])

  // === PERMISSION HANDLER ===

  // `ud` is the chat's userData (passed in so /fb chat-flow B can call this from
  // CRISIS_COST with the answer it just stored). `echo` adds her button tap as a
  // message; B passes false because she has already typed her yes.
  const runPermission = useCallback(async (ud: UserData, echo: boolean, earlier: string[] = []) => {
    if (echo) addMessage('user', t("Yes, please help me Evelyn!"))
    updateState({ showPermissionButton: false, inputEnabled: false })

    const firstName = ud.firstName

    // Step 1: Acknowledge their yes
    await sendBotMessages([
      t("Thank you, {firstName}. I'm honored you trust me with this.", { firstName }),
      t("Now that you've opened this door, I can see it more clearly..."),
    ])

    // Step 2: Call Claude API to summarize the SPECIFIC shadow we detected.
    // Best-effort: a transient failure here must not trap the seeker before the
    // offer — skip the personalized shadow line and continue to the pitch + CTA.
    try {
      const shadowResponse = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          // /fb chat-flow B: the diagnosis closes the candle-smoke loop and never asks.
          ud.chatFlow === 'b'
            ? { action: 'fbBDiagnosis', userData: ud, input: '', earlier }
            : { action: 'shadowSummary', userData: ud, input: '' },
        ),
      })
      if (shadowResponse.ok) {
        const shadowResult = await shadowResponse.json()
        if (Array.isArray(shadowResult?.messages) && shadowResult.messages.length) {
          await sendBotMessages(shadowResult.messages)
          // She was just pointed to outside help (988, a counselor, a scam report), so
          // nothing is sold to her now. handleSupportTalk takes her next message.
          if (isSupportReferral(shadowResult.messages)) {
            updateState({
              state: 'SUPPORT_TALK',
              showPurchaseCTA: false,
              inputEnabled: true,
              inputPlaceholder: t("Or type a message..."),
            })
            return
          }
        }
      }
    } catch (e) {
      console.error('shadowSummary failed — continuing to the offer:', e)
    }

    // Step 3: Explain the ritual with SENSORY SPECIFICITY.
    // V1 prompt A/B ('woven' arm, v1_clearing_theme_palm_2026): NAME the Energy
    // Clearing Ritual up front — un-orphans the canonical clearing framing so the
    // trilogy's Act 1 lands. Control ⇒ today's copy, byte-identical.
    //
    // CLOSE DEPTH ('deep' arm, v1_close_depth_2026): the close today is 8 messages
    // / ~140 words, and against a standard close checklist five of seven slots are
    // empty. The deep arm fills all five — mechanism (below), a longer ritual, a
    // page-by-page deliverable, a price justification, proof, and pre-handled
    // objections. 47–52% of non-buyers stop at this exact step.
    //
    // 🔴 With both flags off this whole section is byte-identical to today, message
    // for message. Arm A is the control path — do not refactor it.
    //
    // The two arms COMPOSE (woven prefixes its naming line, deep swaps the body)
    // rather than one winning, because the preview overrides can set both. They
    // never co-occur in live traffic: woven is fb-palm-scoped, deep is fb-tarot.
    const woven = ud.promptVariant === 'woven'
    const deep = ud.closeDepth === 'deep'

    // NEW BLOCK — MECHANISM (deep arm). Hopkins' reason-why: WHY the ritual works.
    // Missing entirely today — the ritual is asserted, never explained, which is
    // what makes every psychic's ritual sound like every other psychic's ritual.
    if (deep) await sendBotMessages([
      t("What sits on you isn't a mood, dear. It's a pattern. And a pattern holds by staying unnamed."),
      t("That's the whole of it. Nobody has ever said this thing out loud to you, so it kept its grip."),
      t("Naming it precisely is what loosens it. Not wishing. Not hoping. Naming."),
    ])

    // The deep ritual is where the SENSORY detail belongs (see the step label above),
    // so this is where arm B puts its physical objects — a cord and wax, which are
    // the clearing's OWN verbs made touchable ("sever that thread" → a cord she can
    // picture being cut; "seal" → wax). Cord cutting is also a practice this audience
    // already has a name for, so it reads as specific rather than invented.
    //
    // 🔴 DELIBERATELY NOT U1's KIT. The altar, white candle, blessed water, sage and
    // the 2-4am window all belong to UPSELL_RITUAL (client/src/lib/upsellMessages.ts),
    // and she meets them ~3 minutes later on /welcome1 as an 8-message curtain-lift.
    // Spending them here costs that reveal its novelty, and the clock costs more than
    // that: the close already says the clearing takes 2-3 hours and U1 says its ritual
    // runs 2-4am for ~2 hours, so putting an hour on this one invents an arithmetic
    // problem that does not exist today. Two different workings should look different.
    const ritual = deep ? [
      t("Tonight, I'll enter a deep meditative state and focus entirely on your energy field, {firstName}.", { firstName }),
      t("I go back to the hour it took hold and find what feeds it. On my table, that's a length of black cord."),
      t("I cut it, then seal both ends with wax — so nothing can travel back along it to you."),
      t("It takes 2-3 hours of concentrated work. It drains me... but for those who are ready, it's worth it."),
      t("A thing named properly doesn't grow back, dear. That's why I do it slowly."),
    ] : [
      t("Tonight, I'll enter a deep meditative state and focus entirely on your energy field, {firstName}.", { firstName }),
      t("I'll trace the roots of this block, sever its hold, and seal the clearing so it can't return."),
      t("It takes 2-3 hours of concentrated work. It drains me... but for those who are ready, it's worth it."),
    ]
    await sendBotMessages(woven ? [
      t("What you need, {firstName}, is an Energy Clearing Ritual — I'll focus entirely on removing the shadow that's been blocking your path.", { firstName }),
      ...ritual,
    ] : ritual)

    // Step 4: Explain deliverables with SPECIFICS.
    // Deep arm: Ogilvy's specificity. "5-7 pages" is a SIZE, not a promise — this
    // version says what is actually ON them, page by page.
    await sendBotMessages(deep ? [
      t("Within 24 hours, you'll receive a personalized 5-7 page reading via email."),
      t("Page one is what I found — the exact shape of it, and the hour it first took hold."),
      t("Page two is what I cleared, and what resisted me. I tell you both. I don't tidy it up."),
      t("Then the part most women read twice. Your next thirty days, set out week by week."),
      t("What to expect in week one. What shifts by week three. The one sign that tells you it's working."),
      t("And three steps. Small ones — things you can do on a Tuesday, not a mountain to climb."),
    ] : [
      t("Within 24 hours, you'll receive a personalized 5-7 page reading via email."),
      t("It will show you exactly what I found, what I cleared, and 3 specific steps for the next 30 days."),
    ])

    // Step 5: Price + guarantee + SOCIAL PROOF
    // Sliding-scale close ('55-35*' variants) — THE HONEST OFFERING (Lourdes
    // architecture): honesty preface → fact-price → what it carries →
    // guarantee → proof → grace doctrine → the causal bridge (the $35 exists
    // BECAUSE money must never be in the way) → equality + unity. Classic
    // variants keep today's copy byte-identical.
    const pitchPrice = ud.priceDollars ?? 35
    const downsellDollars = ud.downsellDollars ?? 25
    const slidingClose = isSlidingCloseVariant(ud.priceVariantId)

    // NEW BLOCK — PRICE JUSTIFICATION (deep arm). Placed BEFORE the existing three
    // so the plain reason-why lands first and "the sacred offering is $35" closes
    // the block instead of restarting it. Argues WORTH and never mentions a
    // discount: the $25 downsell stays reactive, because pre-announcing it is
    // exactly what lost the retired sliding-scale arm (2026-07-22).
    //
    // The price is INTERPOLATED, never spelled out, for three reasons: the bubble
    // right below it already reads "$35", numerals are what a woman skimming on a
    // phone actually catches, and a hardcoded number would silently contradict any
    // funnel that prices differently.
    //
    // The itemisation POINTS BACK at the cord and the wax she has already watched
    // being used in the ritual block. Show it, then charge for it — introducing
    // props at the moment of the ask is weaker, and it is what the first draft did.
    //
    // 🔴 THINGS AND HOURS, NEVER A DOLLAR BREAKDOWN. "$9 of it is the candle" is a
    // factual claim about the business, and at this price an itemised total also
    // makes the whole clearing feel like the sum of its wax. What justifies $35 is
    // that the materials are spent once and the hours cannot be resold.
    //
    // A fourth bubble here used to read "Because the women who need this most are
    // usually the ones who've already paid a great deal to be told nothing." CUT on
    // operator review: it builds solidarity, but it also plants "I paid a reader and
    // got nothing" seconds before the buy button, and it made the block answer its
    // own "where it goes" promise a detour late.
    if (deep) await sendBotMessages([
      t("Now the offering, {firstName}. It's ${pitchPrice}. Let me tell you plainly where it goes.", { firstName, pitchPrice }),
      t("The cord, the wax, and two to three hours of a night I can't give to anyone else. Spent once, for you."),
      t("${pitchPrice} covers the whole of it and keeps this honest. It's a sign you're ready. Not a wall.", { pitchPrice }),
    ])

    await sendBotMessages(slidingClose ? [
      t("Before I begin, {firstName}, let me be honest with you about how this works.", { firstName }),
      t("The full offering for this work is ${pitchPrice}.", { pitchPrice }),
      t("That carries the whole of it — the hours in ritual tonight, the tracing and sealing, and every page of your reading after. Nothing rushed, nothing skipped."),
      t("It comes with my 30-day guarantee. If you feel nothing has shifted, every penny returned."),
      t("I've done this work for hundreds of seekers, {firstName}. Most feel a shift within the first week.", { firstName }),
      t("But I need you to hear this, dear... I never want money to stand between you and your clearing."),
      t("That is exactly why there is a second offering — ${downsellDollars}, for when the full amount would strain you.", { downsellDollars }),
      t("Choose what's honest for you. The clearing is the same either way — every step, every hour. We do this together. ✨"),
    ] : [
      t("The sacred offering is ${pitchPrice} — a declaration to the universe that you're ready for this change.", { pitchPrice }),
      t("It comes with my 30-day guarantee. If you feel nothing has shifted, every penny returned."),
      t("I've done this work for hundreds of seekers, {firstName}. Most feel a shift within the first week.", { firstName }),
    ])

    // NEW BLOCK — PROOF (deep arm). Believable beats impressive: one line making
    // the result small and concrete instead of grand. The love-bucket detail is
    // safe here because this test is fb-tarot-scoped (96.6% love); a funnel-wide
    // rollout would need the neutral rewrite in the spec's §8.
    if (deep) await sendBotMessages([
      t("It rarely arrives how they expect. It's small — sleeping through the night. Not reaching for the phone."),
    ])

    // NEW BLOCK — OBJECTIONS (deep arm). The two she ACTUALLY raises, mined from
    // 517 non-buying sessions: price (23–32% in every hook family) and "let me
    // think about it" (3–8%). "What if I feel nothing?" was said ZERO times and is
    // deliberately not answered here.
    //
    // 🔴 NEVER name the $25 downsell. This block argues worth, not discount — see
    // the price block above.
    //
    // Weakest-evidenced of the five blocks: only ~30% of non-buyers say anything at
    // all at the offer, so pre-handling reaches the other 70% only if the silent
    // majority hold the same objection. That is the standard premise of
    // pre-handling and it is a premise, not a finding. If arm B ever has to
    // shrink, this is the block to cut.
    if (deep) await sendBotMessages([
      t("Two things women say to me here. I'd rather answer them now than have you sitting with them."),
      t("The first is money, dear. I know. ${pitchPrice} is not nothing when the month is already thin.", { pitchPrice }),
      t("So don't decide by what you can spare. Decide by what another year of this costs you."),
      t("The second is \"let me think about it.\" That's fair. But I read what's live tonight, not what's cooled by Friday."),
      t("Waiting doesn't keep it safe for you. It just means I'd be reading a fainter thing."),
    ])

    // Step 6: Call Claude API for personalized mystical close (references their
    // specific vision). Best-effort: if this call stalls or errors we STILL run the
    // updateState below, so a transient hiccup can never trap a ready buyer at the
    // close with no way to pay (freeze reproduced live 2026-07-17, sliding arm).
    try {
      const closeResponse = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'valueExplain',
          userData: ud,
          input: '',
        }),
      })
      if (closeResponse.ok) {
        const closeResult = await closeResponse.json()
        if (Array.isArray(closeResult?.messages) && closeResult.messages.length) {
          await sendBotMessages(closeResult.messages)
          // Same rule at the last line of the close: no buy button under a referral.
          if (isSupportReferral(closeResult.messages)) {
            updateState({
              state: 'SUPPORT_TALK',
              showPurchaseCTA: false,
              inputEnabled: true,
              inputPlaceholder: t("Or type a message..."),
            })
            return
          }
        }
      }
    } catch (e) {
      console.error('valueExplain close failed — showing the purchase CTA anyway:', e)
    }

    // Always reached — even if the calls above failed — so the pay buttons render.
    updateState({
      state: 'PITCH',
      showPurchaseCTA: true,
      inputEnabled: true,
      inputPlaceholder: t("Or type a message..."),
    })
  }, [addMessage, sendBotMessages, updateState])
  runPermissionRef.current = runPermission

  // The permission button (A, and B when her answer wasn't a clear yes).
  const handlePermission = useCallback(() => runPermission(chat.userData, true), [chat.userData, runPermission])


  // === PURCHASE HANDLER ===

  // V1 ORDER BUMP. `bump` carries what the extra turn resolved to, and is simply
  // absent for every checkout that didn't go through it (the whole downsell path,
  // and every lead outside the bump arm) — so those requests are byte-identical to
  // what they send today. The server re-resolves the arm regardless and ignores
  // `bumpAccepted` from anyone not actually in it.
  const handlePurchase = useCallback(async (
    type: 'main' | 'downsell' = 'main',
    bump?: { offered: boolean; accepted: boolean; bucket: Bucket },
  ) => {
    try {
      // Track InitiateCheckout event with Facebook (variant-aware)
      const mainPrice = chat.userData.priceDollars ?? 35
      const downsellPrice = chat.userData.downsellDollars ?? 25
      const price = type === 'downsell' ? downsellPrice : mainPrice
      // The order bump, when she said yes to it — at the price the server charges for
      // that tier ($12.77 main / the downsell arm's price), so InitiateCheckout reports
      // the same total the Purchase event later does (main + bump). Before 2026-10-12
      // it reported the main price alone even on a bump order.
      const bumpCents = bump?.accepted
        ? (type === 'downsell'
            ? resolveBumpCents(chat.userData.bumpCentsDownsell, 'downsell')
            : V1_BUMP_CENTS)
        : 0
      const checkoutValue = Math.round(price * 100 + bumpCents) / 100
      trackInitiateCheckout(checkoutValue, purchaseCurrency())
      trackGAdsCheckout(checkoutValue)

      // PostHog Phase 2: V1/fb checkout initiated
      {
        const phFunnel = getPostHogFunnel() ?? 'v1'
        const palmSign = phFunnel === 'palm'
          ? (parsePalmParams(window.location.search)?.sign ?? 'thumb')
          : undefined
        const tarot = phFunnel === 'tarot' ? tarotEventProps() : undefined
        trackPH('checkout_initiated', {
          funnel: phFunnel,
          step: 'sales',
          product: type === 'downsell' ? 'energy_clearing_ritual_downsell' : 'energy_clearing_ritual',
          price_cents: price * 100,
          // Added 2026-10-12 — price_cents above stays the offer price (insights key
          // on it); these say whether the bump rode along and the true total.
          bump_accepted: bump?.accepted === true,
          value_cents: Math.round(checkoutValue * 100),
          sign: palmSign ?? tarot?.deck,
          ...(tarot ?? {}),
          email_gate: skipEmail() ? 'off' : 'on',
          ...laneEventProps(),
        })
      }

      // The tarot lander she arrived on, for the soulmate landers' bumpProduct key.
      // Gated on getPostHogFunnel() === 'tarot' exactly as the PostHog block above is:
      // sessionStorage outlives the funnel within a tab, so an ungated read would tag a
      // later palm/root order with a stale tarot hook. Recomputed rather than lifted out
      // of that block, which is scoped to its own braces.
      const tarotHookForCheckout =
        getPostHogFunnel() === 'tarot' ? tarotEventProps()?.hook : undefined

      const checkoutBody = {
        email: chat.userData.email,
        firstName: chat.userData.firstName,
        bucket: chat.userData.bucket,
        type,
        trackdeskClickId: getTrackdeskClickId(),
        gclid: getGclid(),
        funnel: currentFunnel(),
        // Undefined on every funnel but /fb-tarot. The server reads it for one
        // thing: the soulmate landers' bumpProduct key.
        tarotHook: tarotHookForCheckout,
        // No-optin variant: tells the server to mark this purchase as a
        // no-email-lander order (AWeber tag, internal Stripe description,
        // and V2 account creation on the webhook). Absent/false for every
        // normal funnel → no behavior change.
        noemail: skipEmail(),
        // Emailed-recovery marker (`&src=recovery`). Sent raw; the server accepts
        // only the exact string 'recovery' before it reaches Stripe metadata.
        src: srcParam.current,
        // Browser PostHog id → Stripe metadata so the server-side
        // purchase_completed event ties back to this visitor (connected funnel).
        posthogDistinctId: getDistinctId(),
        // fb-palm sign, so the server can re-resolve the bump arm exactly as it
        // was resolved at lead capture even under a future sign-scoped test.
        ...(getPostHogFunnel() === 'palm'
          ? { sign: parsePalmParams(window.location.search)?.sign ?? 'thumb' }
          : {}),
        // /fb-read INSTRUMENT (tea | coffee | …), so Stripe bills " - TEA" / " - COFFEE"
        // rather than one umbrella label for a funnel that serves several devices
        // (Joel, 2026-09-02). Gated on the funnel exactly as `tarotHook` and `sign`
        // above are, so no other funnel sends it and none can be affected.
        //
        // Read from the URL rather than from chat state: the chat page is reached as
        // /fb-read/chat?hook=…&card=…&device=…, so the param is present for the whole
        // session. The server re-validates against the device registry and falls back
        // to " - TEA" if this is absent or unrecognized.
        ...(getPostHogFunnel() === 'read'
          ? { readDevice: parseReadParams(window.location.search)?.device }
          : {}),
        // Order bump. `bumpOffered` is sent even on a decline — it's the
        // take-rate denominator. The server treats both as a REQUEST only.
        ...(bump
          ? {
              bumpOffered: bump.offered,
              bumpAccepted: bump.accepted,
              bumpBucket: bump.bucket,
            }
          : {}),
        // /fb-tarot deck, beside the hook — recorded on the gateway-split exposure
        // so its report can be read per ad URL. Undefined on every other funnel.
        tarotDeck: getPostHogFunnel() === 'tarot' ? tarotEventProps()?.deck : undefined,
        // Belief lane → an additive Stripe metadata key (`product` stays
        // energy_clearing_ritual). Absent on every non-lane order.
        ...laneEventProps(),
      }
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(checkoutBody),
      })
      const data = await response.json()
      // The live gateway split: a Payments.AI buyer gets a signed order instead of a
      // Stripe URL and is sent to OUR checkout page, <funnel>/checkout
      // (pages/PaiCheckoutPage), as a Stripe buyer is sent to Stripe's. Every Stripe
      // buyer gets `{ url }` exactly as before.
      if (data?.gateway === 'paymentsai' && typeof data.orderToken === 'string') {
        const went = goToPaiCheckout(
          {
            orderToken: data.orderToken,
            totalCents: data.totalCents,
            mainCents: data.mainCents,
            bumpCents: data.bumpCents ?? 0,
            productName: data.productName ?? t("Energy Clearing Ritual"),
            productDescription: data.productDescription,
            bumpName: data.bumpName,
            bumpDescription: data.bumpDescription,
            email: chat.userData.email ?? undefined,
            firstName: chat.userData.firstName ?? undefined,
            funnel: currentFunnel() ?? undefined,
            backUrl: `${funnelPath('/chat')}?cancelled=true`,
            stripeFallbackBody: checkoutBody,
          },
          funnelPath('/checkout'),
        )
        if (went) return
        // This browser will not hold the order (storage blocked) — take her to Stripe
        // instead, so she can still pay.
        const retry = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...checkoutBody, forceStripe: true }),
        })
        const again = await retry.json()
        if (again?.url) {
          trackCheckoutViewed({ gateway: 'stripe', page: 'main', funnel: currentFunnel() ?? null })
          window.location.href = again.url
        }
        return
      }
      if (data?.url) {
        // Step 1 of the checkout step tracking, Stripe side: she is sent to Stripe's
        // own page (steps 2-4 happen there, out of our sight).
        trackCheckoutViewed({ gateway: 'stripe', page: 'main', funnel: currentFunnel() ?? null })
        window.location.href = data.url
      }
    } catch (error) {
      console.error('Checkout error:', error)
    }
  }, [chat.userData])

  // === ORDER BUMP: the extra turn between the buy CTA and Stripe ===

  // Every purchase CTA routes through here instead of calling handlePurchase
  // directly. Outside the bump arm it is a pass-through, so the plain / sliding /
  // commitment-gate closes behave exactly as they do today.
  //
  // BOTH TIERS carry a bump since 2026-08-17. The downsell used to go straight
  // through on the reasoning that it "is already the cheaper branch" — a fair point,
  // since she reaches it by saying $35 was too much, and a third ask is how the
  // sliding-scale arm died in July. It is offered now at a PROPORTIONAL price rather
  // than the same absolute one: $12.77 is 36.5% of a $35 order but 51.1% of a $25
  // one, and $9.77 restores near-parity at 39.1%. Under test as
  // v1_downsell_bump_price_2026 — docs/superpowers/specs/2026-08-16-v1-downsell-bump.md
  const startPurchase = useCallback(async (type: 'main' | 'downsell' = 'main') => {
    if (chat.userData.orderBump !== true) {
      await handlePurchase(type)
      return
    }

    const tier: BumpTier = type === 'downsell' ? 'downsell' : 'main'
    // The arm prices the DOWNSELL only; main keeps its flat constant. An absent or
    // junk arm falls back to the tier default, so a draft/OFF experiment renders
    // exactly today's card on main.
    const cents = tier === 'downsell'
      ? resolveBumpCents(chat.userData.bumpCentsDownsell, 'downsell')
      : V1_BUMP_CENTS

    const paired = pairedBumpBucket(chat.userData.bucket)
    updateUserData({ bumpBucket: paired, bumpTier: tier })
    // Hide the CTA before the offer renders: one live action at a time, so a
    // double-tap can't open two checkout sessions.
    updateState({ showPurchaseCTA: false, showDownsellCTA: false })

    trackPH('bump_offered', {
      funnel: getPostHogFunnel() ?? 'v1',
      step: 'sales',
      bump_bucket: paired,
      price_cents: cents,
      bump_tier: tier,
      // Copy arm on the exposure AND on accept/decline below, so take-rate can be
      // read per arm in PostHog without waiting on the experiments tally.
      bump_copy: chat.userData.bumpCopy ?? 'control',
      ...laneEventProps(),
    })

    // The offer copy now renders INSIDE BumpOfferCard, so we no longer send it as
    // a separate chat bubble — showing both would print the same line twice. Just
    // reveal the card.
    updateState({ showBumpOffer: true })
  }, [chat.userData, handlePurchase, sendBotMessage, updateState, updateUserData])

  const answerBump = useCallback(async (accepted: boolean) => {
    const paired = chat.userData.bumpBucket ?? pairedBumpBucket(chat.userData.bucket)
    // 🔴 Resume on the tier she was OFFERED, not 'main'. Hardcoding 'main' was safe
    // only while the downsell could never reach this handler; it would now send a $25
    // buyer to a $35 checkout.
    const tier: BumpTier = chat.userData.bumpTier ?? 'main'
    const cents = tier === 'downsell'
      ? resolveBumpCents(chat.userData.bumpCentsDownsell, 'downsell')
      : V1_BUMP_CENTS
    updateState({ showBumpOffer: false })

    trackPH(accepted ? 'bump_accepted' : 'bump_declined', {
      funnel: getPostHogFunnel() ?? 'v1',
      step: 'sales',
      bump_bucket: paired,
      price_cents: cents,
      bump_tier: tier,
      bump_copy: chat.userData.bumpCopy ?? 'control',
      ...laneEventProps(),
    })

    await handlePurchase(tier, { offered: true, accepted, bucket: paired })
  }, [chat.userData, handlePurchase, updateState])

  // === START FRESH (clear session and restart) ===

  const startFresh = useCallback(() => {
    clearSession()
    window.location.reload()
  }, [])

  // === RETURN ===

  return {
    chat,
    handleSend,
    handleBucketSelect,
    handlePermission,
    handlePurchase,
    // Order bump: CTAs call startPurchase (a pass-through outside the arm);
    // answerBump resolves the offer turn. handlePurchase stays exported for the
    // upsell hook and any caller that must skip the bump entirely.
    startPurchase,
    answerBump,
    startFresh,
    // Exposed for upsell hook
    sendBotMessages,
    sendBotMessage,
    updateState,
    addMessage,
  }
}
