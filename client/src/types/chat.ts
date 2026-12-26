// /client/src/types/chat.ts

import type { BumpCopyVariant, BumpTier } from '@shared/orderBump'
import type { FbOpener } from '@shared/fbOpener'

export type ConversationState =
  | 'INIT'
  | 'GREETING'
  | 'NAME_CAPTURE'
  | 'PALM_REFLECT'        // /fb-palm Version C: awaiting her answer to the opener question
  | 'TAROT_REFLECT'       // /fb-tarot Version C: awaiting her answer to the opener question
  | 'READ_REFLECT'        // /fb-read Version C: awaiting her answer to the opener question
  | 'BUCKET_SELECTION'
  | 'BUCKET_CLARIFICATION'
  | 'PERSON_NAME_CAPTURE'
  | 'EMAIL_CAPTURE'
  // Deepening phase - multiple rounds of engagement
  | 'DEEPENING_1'        // Initial concern sharing
  | 'DEEPENING_2'        // Follow-up question after first reading
  // Reading phase - Barnum statements and insights
  | 'READING_1'          // First set of insights
  | 'READING_2'          // Deeper insights, hints at blocks
  // Future pacing
  | 'FUTURE_PACING'      // What do they want?
  | 'FUTURE_VALIDATION'  // Mirror back, ask how it would feel
  // Crisis phase - expanded
  | 'CRISIS_REVEAL'      // Soft intro to the block
  | 'CRISIS_COST'        // What has this cost them?
  | 'CRISIS_URGENCY'     // Why now? Window closing
  // Pitch phase
  | 'PERMISSION_ASK'     // Honest permission request
  | 'VALUE_EXPLAIN'      // What they get
  | 'PITCH'              // CTA
  | 'SUPPORT_TALK'       // Evelyn pointed her to outside help: she talks, nothing is sold
  | 'OBJECTION_HANDLING'
  | 'DOWNSELL'
  | 'GRACEFUL_EXIT'
  | 'END'
  // Upsell states
  | 'POST_PURCHASE'      // Just returned from Stripe
  | 'UPSELL_PITCH'       // Delivering upsell messages
  | 'UPSELL_CTA'         // Showing accept/decline buttons
  | 'UPSELL_PROCESSING'  // Processing 1-click payment
  | 'UPSELL_SHIPPING'    // Collecting shipping address
  | 'UPSELL_DECLINED'    // User declined, soft exit
  | 'COMPLETE'           // Flow finished
  // Legacy states (for backwards compatibility)
  | 'DEEPENING'
  | 'READING'
  | 'CRISIS_INTRO'

export type Bucket = 'love' | 'money' | 'purpose' | 'someone'

export type MessageType = 'bot' | 'user' | 'system'

export interface Message {
  id: string
  type: MessageType
  content: string
  // Optional artwork rendered ABOVE this message's text, inside the same bubble.
  // Used by the /fb-tarot Version B/C chat opener so she actually SEES the card she
  // drew — Version A shows it on the lander, but B and C hand straight to chat and
  // would otherwise only ever tell her in words. Shape comes from
  // tarotReads.cardArtFor(), which owns the N-up strip cropping maths.
  // Absent on every other message, so all other funnels render byte-identical.
  cardArt?: {
    url: string
    sizePct: number
    posPct: number
    aspect: number
    alt: string
    // Render at the full width of the bubble instead of as a thumbnail.
    //
    // 🔴 A TAROT CARD AND A TEA-LEAF REVEAL ARE NOT THE SAME PICTURE. A card is
    // recognisable at 112px — she has already seen it on the lander and only
    // needs reminding which one she drew. A tea reveal is a ZOOM into one region
    // of a cup with a thin gold ring drawn round it, and at 112px the ring is
    // about four pixels across and the leaves are mush. The whole mechanism
    // depends on her being able to see what was ringed, so it gets the full
    // bubble.
    wide?: boolean
  }
}

export interface UserData {
  firstName: string | null
  email: string | null
  bucket: Bucket | null
  subBucket: string | null
  personName: string | null
  concern: string | null
  desires: string | null
  deeperResponse: string | null
  emotionalResponse: string | null
  blockSource: string | null
  commitmentResponse: string | null
  location: string | null
  timeOfDay: string | null
  objectionCount: number
  // V1 price split test — assigned at lead capture, drives pitch + button + tracking values
  priceDollars?: number
  downsellDollars?: number
  // The assigned price-variant id (e.g. '35', '45_fb', '55-35'). A '55-35*' id
  // switches the close to the sliding-scale pitch ($55 full offering, $35
  // welcome if money is a strain — same clearing). Absent ⇒ classic close.
  priceVariantId?: string
  // V1 prompt A/B (v1_clearing_theme_palm_2026) — assigned arm for this session,
  // set once from /api/ab/assign (or the ?clearing= preview override). Carried on
  // userData so the server prompt builders + client pitch branch on the same arm.
  // Undefined ⇒ control (byte-identical). See improve-v1/09.
  promptVariant?: 'control' | 'woven'
  // fb-palm identity carry (derail fix — improve-v1/04-fb-palm-derail-PROVEN.md).
  // Set at palm name-capture from the tapped sign/option; honored by the shared
  // reading/crisis prompt builders. ONLY palm traffic sets these — every other
  // funnel leaves them undefined, so those prompts stay byte-identical.
  palmReading?: string
  palmMark?: string
  // /fb-read identity carry — the HOOK she arrived on, set at read name-capture and
  // read by readDirective() in server/lib/prompts.ts. ONLY /fb-read traffic sets it,
  // so every other funnel’s deep-flow prompt stays byte-identical.
  //
  // 🔴 IT DISARMS A LINE THE BASE PROMPT TEACHES. EVELYN_BASE_PROMPT’s SEEKING_LOVE
  // cold reads include "There’s someone who already thinks of you in quiet moments",
  // which is exactly what still-think’s guard forbids — and every read hook buckets
  // to love, so every read seeker was being offered it. Joel’s fix; his persona walks
  // produced it near-verbatim twice out of seven.
  readHook?: string
  // Belief lane id (/fb?lane=<id>, shared/beliefLanes.ts) — set at lane name-capture,
  // read by laneDirective() in server/lib/prompts.ts. ONLY lane traffic sets it, so
  // every other funnel's deep-flow prompt stays byte-identical.
  lane?: string
  // fb-palm COMMITMENT GATE (v1_palm_commitment_gate_2026) — true when this lead
  // bucketed into the gated arm, so the close renders the 3-checkbox commitment
  // card instead of the plain purchase button. Assigned by the EXPERIMENT
  // framework at lead capture, deliberately NOT by the price-variant pool: a pool
  // arm is only drawn for emails with no stored variant, which would have excluded
  // every returning visitor (23% of palm sessions but 57% of its main buys) from
  // the treatment while leaving them all in control. UI only — never a price.
  // Undefined/false ⇒ today's PurchaseCTA, byte-identical.
  commitmentGate?: boolean
  // V1 ORDER BUMP (v1_order_bump_2026) — true when this lead bucketed into the
  // bump arm, so tapping the buy CTA plays one extra chat turn offering a second
  // reading on a paired topic for $12.77 before the Stripe redirect. Assigned by
  // the EXPERIMENT framework at lead capture for the same reason the gate is, and
  // pooled across fb-palm AND fb-tarot. UI only — it never changes the MAIN price;
  // the bump is a separate line item on the same checkout session, and the server
  // re-resolves this arm before charging. Undefined/false ⇒ CTA goes straight to
  // Stripe, byte-identical to today.
  orderBump?: boolean
  // Which paired topic the bump offered (love→money, money→love, …). Set when the
  // offer is shown so the accept handler and /api/checkout agree on the second
  // reading's topic without re-deriving it.
  bumpBucket?: Bucket
  // COPY SPLIT TEST (2026-08-11) — which wording the bump card renders:
  //   control  today's copy, what the live 30%+ take rate was measured on
  //   A        sells a STRONGER CLEARING instead of a second reading
  //   B        the same second-reading offer, reworded
  // Sent by /api/lead and never chosen here, because /api/checkout re-resolves
  // the same arm server-side to build the Stripe line item — the card and the
  // charge must always come from one table. Absent ⇒ control.
  bumpCopy?: BumpCopyVariant
  // Which checkout the bump is riding on — 'downsell' when she declined $35 and took
  // the $25 grace offer. Set by startPurchase() at the moment she taps a CTA, NOT by
  // /api/lead, because it is a property of which button she pressed rather than of
  // which arm she was assigned. Absent ⇒ 'main'.
  bumpTier?: BumpTier
  // What the bump will be charged at, in cents. Sent by /api/lead when the downsell
  // price test (v1_downsell_bump_price_2026) assigns an arm, and used ONLY to render
  // the card. /api/checkout re-resolves the same arm server-side to build the Stripe
  // line, so a tampered value here changes what she is shown and never what she pays —
  // and the mismatch is what the checkout test asserts against. Absent ⇒ tier default.
  bumpCentsDownsell?: number
  // CLOSE DEPTH (v1_close_depth_2026) — 'deep' when this lead bucketed into the
  // thickened close: five extra blocks in the pitch (mechanism, a longer ritual,
  // a page-by-page deliverable, price justification, proof, pre-handled
  // objections). Assigned by the EXPERIMENT framework at lead capture, exactly
  // like commitmentGate/orderBump, and COPY-ONLY — it never touches a price, a
  // line item or the CTA. Only ever set to 'deep'; absent ⇒ today's 8-message
  // close, byte-identical.
  closeDepth?: 'deep'
  // /fb chat-flow A/B (v1_fb_chat_flow_2026). 'b' ⇒ the reading flow (name reading,
  // three reading steps, diagnosis). Assigned on the visitor cookie at CHAT START,
  // before the name, because B changes the name step. Absent ⇒ today's flow.
  chatFlow?: 'b'
  // /fb chat OPENER test (v1_fb_opener_2026, shared/fbOpener.ts). Only a chat-B,
  // English, non-lane visitor gets one, in the same GET /api/fb/chat-flow call.
  // Absent ⇒ today's B opener (the candle bends and smokes).
  opener?: FbOpener
}

export interface ShippingAddress {
  name: string
  line1: string
  line2?: string
  city: string
  state: string
  postal: string
  country: string
}

export interface ChatState {
  state: ConversationState
  messages: Message[]
  userData: UserData
  isTyping: boolean
  inputEnabled: boolean
  inputPlaceholder: string
  inputType: 'text' | 'email'
  showBucketButtons: boolean
  showPermissionButton: boolean
  showPurchaseCTA: boolean
  showDownsellCTA: boolean
  // V1 order bump — true while the "double reading" quick replies are on screen.
  // Mutually exclusive with showPurchaseCTA by construction: tapping buy hides
  // the CTA and shows this, so there is only ever one live action and no way to
  // open two checkout sessions. Always false when the test isn't running.
  showBumpOffer: boolean
  // Upsell state
  showUpsellCTA: boolean
  showShippingForm: boolean
  isUpsellProcessing: boolean
  checkoutSessionId: string | null
  upsellPaymentId: string | null
  shippingAddress: ShippingAddress | null
}

export const BUCKET_LABELS: Record<Bucket, string> = {
  love: 'Love & Relationships',
  money: 'Money & Abundance',
  purpose: 'My Life Purpose',
  someone: 'Someone Specific',
}
