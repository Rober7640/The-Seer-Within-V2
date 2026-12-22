// Unified A/B experiment framework — server core (Phase 1).
// PRD: docs/ab-testing-framework-prd.md §3. Generalizes the Problem-4 paywall
// test (formerly `paywallVariant()` + `paywall_views` + `tallyPaywall.ts`) into
// reusable primitives:
//
//   assign(key, subjectId, context?)  — sticky, config-gated, scope-aware variant
//   logExposure(key, subjectId, ...)  — idempotent first-in-test exposure row
//   tally(key, opts)                  — DB-sourced per-variant results + stats
//
// SAFETY: every experiment ships in status 'draft'. assign() returns the control
// arm (variants[0], e.g. 'A') for everyone unless status='running' AND the
// subject is in scope — so a disabled test is byte-identical to today's UI and
// no exposures are logged. Flipping status away from 'running' is the kill-switch;
// it reverts everyone to control within the config-cache TTL (~30s, CACHE_TTL_MS).
// A DB-read error also fails safe to control (getExperiment returns null on error).

import { isFixedPriceLocale } from '@shared/localePrices';
import crypto from 'crypto';
import { db } from './db';
import {
  experiments,
  experimentExposures,
  experimentConversions,
  type Experiment,
  type ExperimentVariant,
} from '@shared/schema';
import { eq, and, sql, desc, inArray } from 'drizzle-orm';
import logger from './logger';
import { requestLocale } from './locale';
import type { PaywallVariant } from '@shared/paywall';
import {
  bumpCopyFromPayload,
  isBumpCopyVariant,
  resolveBumpExperimentKey,
  type BumpCopyVariant,
} from '@shared/orderBump';
// The /c → /b exemption roster. Imported for resolveTarotVersion, which must not let
// the version test overrule a URL the redirect deliberately let through. tarotRedirect
// imports nothing, so this adds no import cycle.
import { TAROT_C_EXEMPT_HOOKS } from './tarotRedirect';
import { asFbOpener, type FbOpener } from '@shared/fbOpener';
// 04's price test: the control price and the closed set of arm prices. The catalog imports
// nothing from the server, so this adds no import cycle.
import { TEA_READING_PRICE_CENTS, TEA_READING_TEST_CENTS } from '@shared/backendOffers';

// ── Paywall test constants (the one experiment Phase 1 folds in) ──────────────
export const PAYWALL_EXPERIMENT_KEY = 'paywall_copy_2026';

// ── Long-copy + bonus-pack paywall test ("updated test 1") ────────────────────
// A SEPARATE experiment from paywall_copy_2026: the control arm keeps today's
// paywall, the test arm shows the long-copy first-timer / repeat-buyer paywalls
// with the bonus-minute ladder (incl. the $100 pack). Evelyn-scoped (scope.personaId)
// via the experiment row. Ships `draft` → assign() returns control for everyone
// until it's flipped to `running`, so merging changes nothing live. Arms: 'A'
// (control, today's paywall) / 'B' (the long-copy test).
export const LONGCOPY_EXPERIMENT_KEY = 'improve_v2_paywall_2026';
export const LONGCOPY_TEST_ARM = 'B';

// ── Persona prompt A/B (Phase 4b) ─────────────────────────────────────────────
// Every system-prompt experiment shares this key prefix so the chat engine can
// resolve "the active prompt test for this persona" at request time WITHOUT a
// hardcoded per-persona key — a fixed key would cap each persona at one test ever
// (a concluded key can't restart). A new prompt test = a new prefixed key
// (e.g. 'persona_prompt_evelyn_q3'); the resolver below always picks the current
// one. The treatment arm carries the full alternate prompt as payload.systemPrompt;
// the control arm (variants[0]) carries none → falls back to baseSystemPrompt.
export const PERSONA_PROMPT_KEY_PREFIX = 'persona_prompt_';
export function isPersonaPromptKey(key: string): boolean {
  return key.startsWith(PERSONA_PROMPT_KEY_PREFIX);
}

// ── Pure assignment primitives (no DB — unit-testable in isolation) ───────────

/**
 * Deterministic 0..99 bucket for a subject within an experiment. Stable across
 * sessions/processes (sha256, no per-call randomness) — this is what makes
 * assignment sticky. Identical formula to the original `paywallBucket`.
 */
export function experimentBucket(subjectId: string, experimentKey: string): number {
  const hex = crypto
    .createHash('sha256')
    .update(subjectId + experimentKey)
    .digest('hex')
    .slice(0, 8);
  return parseInt(hex, 16) % 100;
}

/**
 * Map a 0..99 bucket to a variant key by walking variant weights in listed
 * order (variants[0] = control). Weights are relative shares and need not sum
 * to 100. Zero/negative weights are never assigned. Falls back to the control
 * key when there are no positive weights.
 */
export function pickVariant(bucket: number, variants: ExperimentVariant[]): string {
  if (!variants.length) return 'A';
  const total = variants.reduce((s, v) => s + (v.weight > 0 ? v.weight : 0), 0);
  if (total <= 0) return variants[0].key;
  const threshold = (bucket / 100) * total; // scale 0..99 into 0..total
  let cum = 0;
  for (const v of variants) {
    cum += Math.max(0, v.weight);
    if (threshold < cum) return v.key;
  }
  return variants[variants.length - 1].key;
}

// ── Experiment config loader (short cache so assign() isn't a DB hit per call) ─

const CACHE_TTL_MS = 30_000;
const cache = new Map<string, { value: Experiment | null; at: number }>();
// Per-persona resolver cache: personaId → the active prompt-experiment key (or
// null when none). Cleared on every experiment write (a create/start/pause can
// change which key is active for a persona); see invalidateExperiment().
const promptKeyCache = new Map<string, { key: string | null; at: number }>();

async function getExperiment(key: string): Promise<Experiment | null> {
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && now - hit.at < CACHE_TTL_MS) return hit.value;
  try {
    const rows = await db.select().from(experiments).where(eq(experiments.key, key)).limit(1);
    const value = rows[0] ?? null;
    cache.set(key, { value, at: now });
    return value;
  } catch (err) {
    logger.error('experiment config read failed', { key, error: (err as Error).message });
    // Fail safe to CONTROL: on a read error we return null (→ assign() yields the
    // control arm for everyone), never a stale 'running' config. This preserves
    // the kill-switch under transient DB errors — uncertainty always renders A.
    return null;
  }
}

/**
 * Drop one experiment from the config cache so the next assign() reads fresh.
 * Call after any admin write (edit/start/pause/declare-winner) so changes —
 * including the pause kill-switch — take effect immediately, not after the TTL.
 */
export function invalidateExperiment(key: string): void {
  cache.delete(key);
  // A write to a persona_prompt_* experiment can change which prompt test is active
  // for a persona (started/paused), so drop the whole (tiny) per-persona resolver
  // cache. Writes to other experiments (paywall/u1/page-copy) can't, so skip it.
  if (isPersonaPromptKey(key)) promptKeyCache.clear();
}

/** Test seam: clear the in-process experiment caches. */
export function _resetExperimentCache(): void {
  cache.clear();
  promptKeyCache.clear();
}

/**
 * Resolve the currently-active prompt experiment KEY for a persona — the RUNNING
 * `persona_prompt_*` experiment scoped to this persona. Returns null when none
 * exists, so the chat path skips assign() entirely and uses the base prompt.
 * Cached ~30s per persona (promptKeyCache); reads fail safe to null.
 *
 * RUNNING-ONLY (deliberately no done+winner rollout): unlike a price/copy winner
 * (which lives only in the experiment), a prompt winner is a full system prompt the
 * operator bakes back into personas.baseSystemPrompt. So a concluded prompt test
 * reverts the live prompt to the (editable) base — it never silently overrides the
 * persona's prompt forever. The start guard forbids two concurrent running prompt
 * tests per persona, so the running match is unambiguous; ORDER BY started_at is a
 * belt-and-braces tie-break.
 */
export async function getActivePromptExperimentKey(
  personaId: string | null | undefined,
): Promise<string | null> {
  if (!personaId) return null;
  const now = Date.now();
  const hit = promptKeyCache.get(personaId);
  if (hit && now - hit.at < CACHE_TTL_MS) return hit.key;
  try {
    // DEV/QA ONLY (see shouldForceRunning): a draft prompt experiment listed in
    // EXPERIMENT_FORCE_RUNNING is resolvable in THIS process, so the eval harness
    // / dev deployment can exercise a treatment prompt while the shared-DB row
    // stays draft (production never sets the var → running-only, unchanged).
    const forcedKeys = (process.env.EXPERIMENT_FORCE_RUNNING ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const statusMatch = forcedKeys.length
      ? sql`(${experiments.status} = 'running'
             OR (${experiments.status} = 'draft' AND ${experiments.key} IN (${sql.join(forcedKeys.map((k) => sql`${k}`), sql`, `)})))`
      : sql`${experiments.status} = 'running'`;
    const rows = await db
      .select()
      .from(experiments)
      .where(
        sql`left(${experiments.key}, ${PERSONA_PROMPT_KEY_PREFIX.length}) = ${PERSONA_PROMPT_KEY_PREFIX}
            AND ${experiments.scope}->>'personaId' = ${personaId}
            AND ${statusMatch}`,
      )
      .orderBy(sql`(${experiments.status} = 'running') desc`, desc(experiments.startedAt))
      .limit(1);
    const row = rows[0] ?? null;
    promptKeyCache.set(personaId, { key: row?.key ?? null, at: now });
    // Prime getExperiment's row cache too, so the immediately-following assign()
    // is a cache hit — one DB query on a cold resolve instead of two.
    if (row) cache.set(row.key, { value: row, at: now });
    return row?.key ?? null;
  } catch (err) {
    logger.error('active prompt experiment lookup failed', {
      personaId,
      error: (err as Error).message,
    });
    return null; // fail safe to "no experiment" → base prompt
  }
}

// ── DEV/QA force-running gate (shared-DB dev verification) ────────────────────

/**
 * DEV/QA ONLY. Decide whether a still-`draft` experiment should behave as if it
 * were `running` — WITHOUT flipping its shared-DB status column — because the
 * deployment has been explicitly opted in via the `EXPERIMENT_FORCE_RUNNING`
 * env var (a comma-separated allowlist of experiment keys).
 *
 * WHY: dev/staging shares production's database, so there is exactly one status
 * column per experiment. Flipping it to `running` to verify a not-yet-launched
 * test would enrol PRODUCTION users too. This gate instead lets ONLY the service
 * that sets the env var (the dev Railway service — separate env vars from prod)
 * exercise the REAL assignment path (sticky bucketing + exposure logging) for a
 * listed draft test, while the row stays `draft`. Production never sets the var,
 * so `assign()` keeps returning the control arm there — byte-identical, no
 * exposures. Mirrors the existing `ALLOW_PAYWALL_QA_OVERRIDE` isolation model.
 *
 * Pure + inert by construction: only ever upgrades draft→running, and only for
 * keys explicitly listed. Unset/empty env, a non-draft status, or an unlisted
 * key ⇒ false (no effect at all). NEVER set EXPERIMENT_FORCE_RUNNING on prod.
 */
export function shouldForceRunning(
  key: string,
  status: string,
  rawEnv: string | undefined,
): boolean {
  if (status !== 'draft' || !rawEnv) return false;
  return rawEnv
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .includes(key);
}

// ── Assignment ────────────────────────────────────────────────────────────────

export interface AssignContext {
  personaId?: string | null;
  funnel?: string | null;
  sign?: string | null;
  // /fb-tarot lander identity — WHICH ad she clicked. `hook` is the question the
  // headline asked, `deck` the card set it showed. Always supplied as a PAIR (see
  // matchesLanderScope) and always the RESOLVED deck, never a raw query param.
  hook?: string | null;
  deck?: string | null;
  [k: string]: unknown;
}

/** One enrolled /fb-tarot lander: the question asked × the cards shown. */
export interface LanderScopeEntry {
  hook: string;
  deck: string;
}

export interface Assignment {
  variant: string;                       // the variant to RENDER
  payload: Record<string, unknown>;      // that variant's config payload
  enrolled: boolean;                      // running + in scope (=> log an exposure)
  applied: boolean;                       // the variant's payload should DRIVE behaviour:
                                          //   enrolled (running) OR a concluded winner rollout
}

/**
 * Does this subject's funnel fall inside the experiment's funnel scope?
 *
 * `scope.funnel` is either ONE funnel (`'v1-palm'`) or a LIST (`['v1-palm','v1-tarot']`)
 * for a test deliberately run across several funnels — the fb-palm commitment gate was
 * extended to /fb-tarot this way (2026-07-31), one pooled test rather than a second key.
 * Absent/null/empty scope = no funnel filter at all (a global test enrols everyone).
 *
 * ⚠ An EMPTY array means "no funnels", which would make a test silently inert. That is
 * almost certainly a config mistake rather than an intent, so it is treated as "no
 * filter" here and rejected outright by the /start guard (admin/experiments.ts) — the
 * same reasoning as typing `funnel` so a non-string can't scope a test to nothing.
 *
 * Exported for unit tests: assign() itself needs a DB, this is the pure part.
 */
export function matchesFunnelScope(
  scopeFunnel: string | string[] | null | undefined,
  contextFunnel: string | null | undefined,
): boolean {
  if (!scopeFunnel) return true;
  if (Array.isArray(scopeFunnel)) {
    // Non-string entries can't match a funnel param, so they'd scope the test to
    // nothing — drop them rather than let one typo'd entry look like a real filter.
    const funnels = scopeFunnel.filter((f): f is string => typeof f === 'string' && f.length > 0);
    if (funnels.length === 0) return true;
    return typeof contextFunnel === 'string' && funnels.includes(contextFunnel);
  }
  return contextFunnel === scopeFunnel;
}

/**
 * Does this visitor's /fb-tarot lander fall inside the experiment's lander scope?
 *
 * `scope.landers` is a LIST OF (hook, deck) PAIRS — one entry per enrolled ad URL:
 *
 *   [{ hook: 'cards-return',      deck: 'return-mhf' },     ← /fb-tarot/c?hook=cards-return
 *    { hook: 'cards-who-he-is',   deck: 'return-mhf' }]     ← ...&deck= omitted ⇒ default deck
 *
 * 🔴 WHY PAIRS AND NOT A BARE HOOK LIST. Several live hooks run on MORE THAN ONE ad
 * URL: `cards-return` and `cards-who-he-is` each run clean (the default face-down
 * `return-mhf` deck) AND on `&deck=arcana-mfh`, which shows face-UP cards she picks
 * rather than backs she draws — a materially different lander. A bare hook list
 * cannot tell those apart, so enrolling a hook would silently enrol every deck it
 * runs on.
 *
 * Pairs also make "add the face-up decks later" a pure DATA edit — append two more
 * entries — instead of a change to the SHAPE of scope, which is frozen once a test
 * starts (admin/experiments.ts) and would therefore cost a whole new experiment.
 *
 * There is deliberately NO wildcard. A hook with no deck would have to be resolved
 * against DEFAULT_DECK, and that constant lives in the CLIENT registry
 * (client/src/content/tarotReads.ts) — a second roster to keep in sync, which is
 * this funnel's most reliable source of bugs. The client already resolves the deck
 * before it ever calls us, so the server only ever compares two concrete strings.
 *
 * Absent/null/empty scope.landers = no lander filter at all (every other test is
 * unaffected). An EMPTY ARRAY means "no landers", which would make a test silently
 * inert — treated as "no filter" here and rejected outright by the /start guard,
 * exactly as matchesFunnelScope treats an empty funnel list.
 *
 * Exported for unit tests: assign() itself needs a DB, this is the pure part.
 */
export function matchesLanderScope(
  scopeLanders: unknown,
  contextHook: string | null | undefined,
  contextDeck: string | null | undefined,
): boolean {
  if (!Array.isArray(scopeLanders)) return true;
  // Drop malformed entries rather than let one typo'd row look like a real filter
  // (same reasoning as matchesFunnelScope). Both halves must be present: a
  // half-written entry can't identify a lander.
  const landers = (scopeLanders as unknown[]).filter(
    (l): l is LanderScopeEntry =>
      !!l &&
      typeof l === 'object' &&
      typeof (l as LanderScopeEntry).hook === 'string' &&
      (l as LanderScopeEntry).hook.length > 0 &&
      typeof (l as LanderScopeEntry).deck === 'string' &&
      (l as LanderScopeEntry).deck.length > 0,
  );
  if (landers.length === 0) return true;
  if (typeof contextHook !== 'string' || typeof contextDeck !== 'string') return false;
  return landers.some((l) => l.hook === contextHook && l.deck === contextDeck);
}

/**
 * Funnels whose landers are identified by (hook, deck) pairs — the only funnels
 * `scope.landers` can say anything about.
 */
export const LANDER_SCOPED_FUNNELS: readonly string[] = ['v1-tarot'];

/**
 * Should `scope.landers` filter this subject at all?
 *
 * A lander list names /fb-tarot ad URLs. It has nothing to say about a funnel
 * that has no (hook, deck) landers — /fb is ONE lander — so a test pooled across
 * `scope.funnel: ['v1-fb', 'v1-tarot']` + a tarot lander list means "all of /fb,
 * plus these tarot ads" (the Upsell-1 3-way price test, 2026-11-18).
 *
 * Only a context that NAMES a funnel outside LANDER_SCOPED_FUNNELS skips the
 * filter. No funnel in the context keeps the filter, exactly as before. Every
 * lander-scoped test before this one is also funnel-scoped to 'v1-tarot' only, so
 * any other funnel was already turned away by matchesFunnelScope one line
 * earlier — for those tests this is byte-identical.
 */
export function landerScopeApplies(contextFunnel: string | null | undefined): boolean {
  if (typeof contextFunnel !== 'string' || contextFunnel.length === 0) return true;
  return LANDER_SCOPED_FUNNELS.includes(contextFunnel);
}

/**
 * Authoritative variant for (experiment, subject) — sticky, config-gated,
 * scope-aware. Returns:
 *   - null                              if the experiment/subject is unknown
 *   - { ..., enrolled:false }           if not running or out of scope → control
 *     arm for rendering, but NOT enrolled (no exposure logged)
 *   - { ..., enrolled:true }            running + in scope → bucketed variant
 *
 * Because exposures are only logged when `enrolled`, the first exposure row is
 * always a subject's first IN-TEST exposure (matches the legacy window-filter).
 *
 * STICKINESS UNDER RAMP: the bucket (sha256) is permanently sticky, but the
 * bucket→variant map depends on the CURRENT weights. With control listed first,
 * ramping a treatment's weight UP only ever moves subjects control→treatment
 * (monotonic, "once B always B"), which is the safe rollout direction. Shrinking
 * a treatment mid-flight (a rollback) can move treatment→control — fine as a
 * kill, but it diverges from a subject's frozen first-exposure variant, so the
 * v1 rule (matches the locked fixed-horizon stats model) is: set the split once
 * and hold; only ramp the treatment up. Per-subject assignment freezing is a
 * Phase-3 concern when ramp controls get a UI.
 */
export async function assign(
  key: string,
  subjectId: string | null | undefined,
  context?: AssignContext,
): Promise<Assignment | null> {
  if (!subjectId) return null;
  const exp = await getExperiment(key);
  if (!exp) return null;

  const variants = Array.isArray(exp.variants) ? exp.variants : [];
  const control = variants[0];
  const controlArm: Assignment | null = control
    ? { variant: control.key, payload: control.payload ?? {}, enrolled: false, applied: false }
    : null;

  // Scope FIRST: an out-of-scope subject NEVER gets the experiment — control,
  // whether the test is running OR concluded. (This must precede the winner
  // rollout so a concluded persona-scoped test doesn't leak its winner to other
  // personas / other funnels.)
  if (exp.scope?.personaId && context?.personaId !== exp.scope.personaId) return controlArm;
  // Funnel scope (V1 price/UI tests): a funnel-scoped test only enrols those
  // funnels' traffic, so migrating one funnel onto the framework never touches
  // another funnel's live system_config split. Absent scope.funnel = no filter.
  if (!matchesFunnelScope(exp.scope?.funnel, context?.funnel)) return controlArm;
  // Sign scope (per-LANDER V1 price tests): narrows a funnel-scoped test to ONE
  // fb-palm sign, so a price test on a single new lander never enrols the rest of
  // v1-palm — and in particular never disturbs the live thumb-only system_config
  // 70/30. Absent scope.sign = no sign filter (existing funnel-wide tests unchanged).
  if (exp.scope?.sign && context?.sign !== exp.scope.sign) return controlArm;
  // Lander scope (per-AD-URL /fb-tarot tests): narrows to an explicit list of
  // (hook, deck) pairs, so a test on four ad URLs never enrols the other tarot
  // landers running alongside them. Absent scope.landers = no filter (every
  // existing test unchanged). Applied only to funnels that HAVE such landers (see
  // landerScopeApplies), so one test can pool all of /fb with a few tarot ads.
  if (
    landerScopeApplies(context?.funnel) &&
    !matchesLanderScope(exp.scope?.landers, context?.hook, context?.deck)
  ) {
    return controlArm;
  }

  // Concluded test → roll the declared winner out to the in-scope population:
  // not enrolled (test is over, no more exposures) but its payload IS applied,
  // so a declared winner keeps driving behaviour instead of reverting to control.
  if (exp.status === 'done' && exp.winnerVariant) {
    const w = variants.find((v) => v.key === exp.winnerVariant) ?? control;
    return w ? { variant: w.key, payload: w.payload ?? {}, enrolled: false, applied: true } : controlArm;
  }

  // Normally only a `running` test enrols anyone; everything else → control.
  // EXCEPTION (dev/QA only): a listed draft key is force-run for verification on
  // a shared-DB dev deployment — see shouldForceRunning(). Prod never sets the
  // env var, so this is false there and behaviour is unchanged.
  const forcedRunning = shouldForceRunning(key, exp.status, process.env.EXPERIMENT_FORCE_RUNNING);
  if (exp.status !== 'running' && !forcedRunning) return controlArm;

  // ASSIGNMENT FREEZE (opt-in, scope.freezeAssignment). Reuse the variant on this
  // subject's FIRST logged exposure instead of re-deriving it from the current
  // weights. See the field docs in ExperimentScope: without it, editing weights
  // mid-flight reassigns people who have already seen the other arm.
  //
  // OPT-IN rather than always-on so the three live v1_main_funnel tests (price,
  // commitment gate, order bump) keep their exact current behaviour AND their
  // current query count — this adds a DB read per assign(), and those run on every
  // lead capture. A frozen test pays for one lookup; an unfrozen one pays nothing.
  //
  // ⏰ FLIPPING THIS DEFAULT ON is worth doing and is deliberately NOT part of the
  // recovery-link change (2026-08-14) — see docs/experiment-freeze-by-default.md
  // for the finished design, and for the one prerequisite: persona_prompt_evelyn_2026
  // is a running rollout whose weights were edited AFTER people were assigned, so
  // freezing it would revert those users to an empty arm (the base/stub prompt).
  //
  // Failure mode is deliberately "fall through to the weights": a read error, or a
  // frozen key that is no longer a live variant, must not strand the visitor with no
  // arm at all. Both are logged rather than silently swallowed.
  if (exp.scope?.freezeAssignment === true) {
    const frozen = await frozenVariant(key, subjectId);
    if (frozen) {
      const kept = variants.find((v) => v.key === frozen);
      if (kept) {
        return { variant: kept.key, payload: kept.payload ?? {}, enrolled: true, applied: true };
      }
      logger.warn('frozen exposure variant is no longer a configured arm — re-bucketing', {
        key,
        frozen,
        arms: variants.map((v) => v.key),
      });
    }
  }

  const bucket = experimentBucket(subjectId, key);
  const variantKey = pickVariant(bucket, variants);
  const chosen = variants.find((v) => v.key === variantKey) ?? control;
  if (!chosen) return null;
  return { variant: chosen.key, payload: chosen.payload ?? {}, enrolled: true, applied: true };
}

/**
 * The variant this subject was recorded as seeing, or null if they have never been
 * exposed. Reads the exposure log directly — that row IS the record of what was
 * shown, which is why freezing to it is always safe.
 *
 * Never throws into the request path: on a read error it returns null, so assign()
 * falls back to bucketing rather than failing the page.
 */
async function frozenVariant(key: string, subjectId: string): Promise<string | null> {
  try {
    const rows = await db
      .select({ variant: experimentExposures.variant })
      .from(experimentExposures)
      .where(
        and(
          eq(experimentExposures.experimentKey, key),
          eq(experimentExposures.subjectId, subjectId),
        ),
      )
      .limit(1);
    return rows[0]?.variant ?? null;
  } catch (err) {
    logger.error('frozen exposure lookup failed — falling back to weights', {
      key,
      error: (err as Error).message,
    });
    return null;
  }
}

/**
 * The fb-palm `sign` recorded on this subject's first exposure to any of `keys`,
 * or null if none of them carries one.
 *
 * 🔴 WHY THIS EXISTS — the emailed V1 recovery link cannot carry a sign. It is built
 * ONCE at opt-in as `<funnel-prefix>/chat?resume=<id>&src=recovery` (buildResumeUrl,
 * server/routes.ts) and a link already sitting in someone's inbox can never be
 * retrofitted. A resumed session therefore has no `&sign=` to re-derive from its URL.
 *
 * That matters because assign() checks scope FIRST — deliberately, so a test never
 * applies to traffic it was not scoped to — so a future SIGN-SCOPED test would drop
 * every resumed reader straight to control. Guessing 'thumb' (what the client does
 * for a live palm session) would be worse: it silently files her under the wrong
 * lander's test. Today's tests are funnel-scoped only, so this is insurance.
 *
 * The exposure row already stores the sign she was assigned under, so read it back
 * from there. Never throws into the request path: on a read error the caller passes
 * no sign, which is exactly today's behaviour.
 */
export async function exposureSign(keys: string[], subjectId: string): Promise<string | null> {
  if (keys.length === 0) return null;
  try {
    const rows = await db
      .select({ sign: sql<string | null>`${experimentExposures.context}->>'sign'` })
      .from(experimentExposures)
      .where(
        and(
          inArray(experimentExposures.experimentKey, keys),
          eq(experimentExposures.subjectId, subjectId),
          sql`${experimentExposures.context}->>'sign' IS NOT NULL`,
        ),
      )
      .orderBy(experimentExposures.createdAt)
      .limit(1);
    return rows[0]?.sign ?? null;
  } catch (err) {
    logger.error('exposure sign lookup failed — resuming without a sign', {
      keys,
      error: (err as Error).message,
    });
    return null;
  }
}

/**
 * Idempotent first-exposure log. unique(experiment_key, subject_id) means later
 * opens are no-ops, so this records the subject's first in-test exposure only.
 * Non-blocking: never throws into the request path. `context` must be PII-free.
 */
export async function logExposure(
  key: string,
  subjectId: string,
  variant: string,
  surface: string,
  context?: Record<string, unknown> | null,
): Promise<void> {
  try {
    await db
      .insert(experimentExposures)
      .values({ experimentKey: key, subjectId, variant, surface, context: context ?? null })
      .onConflictDoNothing({
        target: [experimentExposures.experimentKey, experimentExposures.subjectId],
      });
  } catch (err) {
    logger.error('experiment exposure insert failed', { key, error: (err as Error).message });
  }
}

// ── Measurement (generalizes tallyPaywall.ts) ─────────────────────────────────

export interface TallyVariantRow {
  variant: string;
  viewers: number;
  buyers: number;
  conversionPct: number;
  revenueUsd: number;
  revPerViewerUsd: number;
  arppuUsd: number;
  liftPct: number | null; // conversion lift vs the control arm (raw); null for control / no data
}

// What the OLD buyer definition would have counted, and why each row was dropped.
// Surfaced so a corrected number is auditable rather than a silent change — on the
// order-bump cohort (2026-08-06) this was 11 of arm A's 31 and 8 of arm B's 30.
export interface TallyExclusionRow {
  variant: string;
  legacyBuyers: number;        // count under `purchased AND upsell_offered`
  paidBeforeExposure: number;  // paid, but BEFORE they were exposed → not this test's doing
  noPaidStamp: number;         // never confirmed paid: abandoned cart, or a purchase
                               // predating markMainPaid (2026-07-15) — either way not in-test
}

export interface TallyResult {
  rows: TallyVariantRow[];
  // Control-vs-treatment summary (present only when both arms have viewers).
  srm?: { aViewers: number; bViewers: number; bSharePct: number };
  significance?: { z: number; p: number; liftPct: number; significant: boolean };
  // Present on v1_main_funnel tallies only.
  excluded?: TallyExclusionRow[];
}

/** Standard-normal two-sided p-value (Abramowitz–Stegun erf approximation). */
export function twoSidedP(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-x * x);
  return 2 * (1 - 0.5 * (1 + erf));
}

export interface TallyOptions {
  startISO: string;            // cohort start = when the test was flipped on (REQUIRED)
  windowDays?: number;         // attribution window after first exposure (default 7)
  personaId?: string | null;   // scope filter on context->>'personaId' (null = all)
  controlKey?: string;         // control arm key for lift/SRM/significance (default 'A')
  treatmentKey?: string;       // treatment arm compared against control (default 'B')
}

/**
 * DB-sourced results for a `credit_purchase` experiment. Cohort = each subject's
 * FIRST in-window exposure; a subject "converted" if they have a completed
 * credit_purchases row within `windowDays` of that first exposure. This is the
 * exact method of tallyPaywall.ts, generalized to experiment_exposures.
 *
 * `startISO` is the cohort start; exposures before it are excluded. Because
 * exposures are deduped to one row per subject (unique key+subject), reuse a key
 * for ONE run only — a second run under the same key with a later start would
 * drop returning subjects. A new test = a new key.
 *
 * NOTE (Phase 1): window/persona are passed by the caller, not read from the
 * experiment's stored `conversion`/`scope`; the Phase-2 dashboard will source
 * them from the row. SRM + significance below are the 2-arm A/B case.
 */
export async function tally(key: string, opts: TallyOptions): Promise<TallyResult> {
  // Guard against NaN/invalid windows (e.g. a non-numeric CLI arg) — `NaN ?? 7`
  // stays NaN and would build an invalid SQL interval. Coerce to a positive int.
  const wd =
    typeof opts.windowDays === 'number' && Number.isFinite(opts.windowDays) && opts.windowDays > 0
      ? Math.floor(opts.windowDays)
      : 7;
  const windowDays = String(wd);
  const personaId = opts.personaId ?? null;
  const start = opts.startISO;

  const result = await db.execute(sql`
    WITH first_exp AS (
      SELECT DISTINCT ON (subject_id) subject_id, variant, created_at AS first_at
      FROM experiment_exposures
      WHERE experiment_key = ${key}
        AND created_at >= ${start}
        AND (${personaId}::text IS NULL OR context->>'personaId' = ${personaId})
      ORDER BY subject_id, created_at
    ),
    conv AS (
      SELECT fe.variant,
             EXISTS (
               SELECT 1 FROM credit_purchases cp
               WHERE cp.user_id = fe.subject_id AND cp.status = 'completed'
                 AND cp.created_at >= fe.first_at
                 AND cp.created_at <  fe.first_at + (${windowDays} || ' days')::interval
             ) AS converted,
             COALESCE((
               SELECT sum(cp.price_usd) FROM credit_purchases cp
               WHERE cp.user_id = fe.subject_id AND cp.status = 'completed'
                 AND cp.created_at >= fe.first_at
                 AND cp.created_at <  fe.first_at + (${windowDays} || ' days')::interval
             ), 0) AS revenue_cents
      FROM first_exp fe
    )
    SELECT variant,
           count(*)                                   AS viewers,
           count(*) FILTER (WHERE converted)          AS buyers,
           round(100.0 * count(*) FILTER (WHERE converted) / NULLIF(count(*),0), 2) AS conversion_pct,
           round(sum(revenue_cents)/100.0, 2)         AS revenue_usd,
           round((sum(revenue_cents)/100.0) / NULLIF(count(*),0), 2) AS rev_per_viewer_usd,
           round((sum(revenue_cents)/100.0) / NULLIF(count(*) FILTER (WHERE converted),0), 2) AS arppu_usd
    FROM conv GROUP BY variant ORDER BY variant;
  `);

  // Keep this metric byte-exact with the legacy tallyPaywall CLI (SQL round()).
  const rows: TallyVariantRow[] = (result.rows as Record<string, unknown>[]).map((r) => ({
    variant: String(r.variant),
    viewers: Number(r.viewers) || 0,
    buyers: Number(r.buyers) || 0,
    conversionPct: Number(r.conversion_pct) || 0,
    revenueUsd: Number(r.revenue_usd) || 0,
    revPerViewerUsd: Number(r.rev_per_viewer_usd) || 0,
    arppuUsd: Number(r.arppu_usd) || 0,
    liftPct: null,
  }));

  return finalizeStats(rows, opts.controlKey ?? 'A', opts.treatmentKey ?? 'B');
}

/**
 * Shared stats pass over per-variant rows (used by every tally variant): fills
 * each row's `liftPct` (raw conversion vs control) and computes the 2-arm
 * control-vs-treatment SRM split + two-proportion z-test. Control/treatment are
 * the first two arms by key, so it generalises to renamed arms and >2 arms.
 */
export function finalizeStats(
  rows: TallyVariantRow[],
  controlKey = 'A',
  treatmentKey = 'B',
  // SRM (randomization balance) denominator. Defaults to each arm's `viewers`,
  // but for metrics whose `viewers` is a post-randomization subset (e.g. U1's
  // offer-reached count) pass the FULL assigned population per arm here.
  srmDenoms?: { control: number; treatment: number },
): TallyResult {
  const control = rows.find((r) => r.variant === controlKey);
  const controlRate = control && control.viewers > 0 ? control.buyers / control.viewers : null;
  for (const r of rows) {
    if (r.variant === controlKey || controlRate === null || controlRate === 0) continue;
    const rate = r.viewers > 0 ? r.buyers / r.viewers : 0;
    r.liftPct = ((rate - controlRate) / controlRate) * 100;
  }

  const A = control;
  const B = rows.find((r) => r.variant === treatmentKey);
  const out: TallyResult = { rows };
  if (A && B) {
    // SRM (randomization balance) is gated on the FULL assigned population per arm
    // — independent of how many later reached the conversion step.
    const sA = srmDenoms?.control ?? A.viewers;
    const sB = srmDenoms?.treatment ?? B.viewers;
    if (sA > 0 && sB > 0) {
      out.srm = { aViewers: sA, bViewers: sB, bSharePct: (sB / (sA + sB)) * 100 };
    }
    // Significance: two-proportion z-test on the conversion rate (viewers = the
    // conversion denominator), only once both arms have conversion data.
    if (A.viewers > 0 && B.viewers > 0) {
      const nA = A.viewers, nB = B.viewers, xA = A.buyers, xB = B.buyers;
      const pA = xA / nA, pB = xB / nB, p = (xA + xB) / (nA + nB);
      const se = Math.sqrt(p * (1 - p) * (1 / nA + 1 / nB));
      const z = se > 0 ? (pB - pA) / se : 0;
      const pv = twoSidedP(z);
      out.significance = {
        z,
        p: pv,
        liftPct: pA > 0 ? ((pB - pA) / pA) * 100 : 0,
        significant: pv < 0.05,
      };
    }
  }
  return out;
}

/** Build a per-variant row from raw counts (the JS counterpart of tally()'s SQL). */
function buildVariantRow(
  variant: string,
  viewers: number,
  buyers: number,
  revenueCents: number,
): TallyVariantRow {
  const revenueUsd = revenueCents / 100;
  return {
    variant,
    viewers,
    buyers,
    conversionPct: viewers ? +((buyers / viewers) * 100).toFixed(2) : 0,
    revenueUsd: +revenueUsd.toFixed(2),
    revPerViewerUsd: viewers ? +(revenueUsd / viewers).toFixed(2) : 0,
    arppuUsd: buyers ? +(revenueUsd / buyers).toFixed(2) : 0,
    liftPct: null,
  };
}

/**
 * Shape raw `{ variant, viewers, buyers, revenue_cents, ... }` query rows into
 * ordered per-arm TallyVariantRows (control + treatment first, then any extra
 * observed arms; missing arms render as zeros). Returns the byVariant map too so
 * callers can read other aggregates (e.g. a separate `total` for SRM).
 */
function assembleRows(
  queryRows: Record<string, unknown>[],
  controlKey: string,
  treatmentKey: string,
): { rows: TallyVariantRow[]; byVariant: Map<string, Record<string, unknown>> } {
  const byVariant = new Map(queryRows.map((r) => [String(r.variant), r]));
  const arms = [controlKey, treatmentKey];
  const seen = new Set(arms);
  for (const v of Array.from(byVariant.keys())) if (!seen.has(v)) arms.push(v);
  const rows = arms.map((variant) => {
    const r = byVariant.get(variant);
    return buildVariantRow(variant, Number(r?.viewers) || 0, Number(r?.buyers) || 0, Number(r?.revenue_cents) || 0);
  });
  return { rows, byVariant };
}

export interface Upsell1TallyOptions {
  key: string;                 // experiment key — exposures are scoped to it (no cross-test leak)
  startISO: string;            // cohort start = when the test started
  controlKey?: string;
  treatmentKey?: string;
}

/**
 * Results for the Upsell-1 price test. Arm membership is EXPLICIT — read from the
 * framework's `experiment_exposures` (logged with the assigned variant at lead
 * capture), NOT inferred from the stored price. This is what makes the metric
 * valid: legacy / paused / fallback $47 traffic has no exposure row, so it can't
 * contaminate the control arm, and two experiments never collide (scoped by key).
 * Conversion comes from the linked conversation: denominator = reached the offer
 * (`upsell_offered`), buyer = `upsell_purchased`, revenue = `upsell_amount`. SRM
 * uses the full exposure count per arm (LEFT JOIN), so randomization balance is
 * measured over everyone assigned, not just those who reached the offer.
 *
 * NOTE: one exposure per email (unique key+subject) links to the conversation it
 * was assigned on. In the rare case an email has multiple conversation rows and
 * buys the upsell on a different one, attribution follows the linked row.
 */
export async function tallyUpsell1(opts: Upsell1TallyOptions): Promise<TallyResult> {
  const result = await db.execute(sql`
    SELECT e.variant AS variant,
           count(*)                                                          AS total,
           count(*) FILTER (WHERE c.upsell_offered)                          AS viewers,
           count(*) FILTER (WHERE c.upsell_offered AND c.upsell_purchased)   AS buyers,
           COALESCE(sum(c.upsell_amount) FILTER (WHERE c.upsell_offered AND c.upsell_purchased), 0) AS revenue_cents
    FROM experiment_exposures e
    LEFT JOIN conversations c ON c.id = e.context->>'conversationId'
    WHERE e.experiment_key = ${opts.key}
      AND e.created_at >= ${opts.startISO}
    GROUP BY e.variant;
  `);

  const controlKey = opts.controlKey ?? 'A';
  const treatmentKey = opts.treatmentKey ?? 'B';
  const { rows, byVariant } = assembleRows(
    result.rows as Record<string, unknown>[],
    controlKey,
    treatmentKey,
  );
  // SRM uses TOTAL exposures per arm (full assigned population), not viewers
  // (offer-reached subset).
  const totalOf = (k: string) => Number(byVariant.get(k)?.total) || 0;
  return finalizeStats(rows, controlKey, treatmentKey, {
    control: totalOf(controlKey),
    treatment: totalOf(treatmentKey),
  });
}

// ── Upsell 2 funnel (conversion type `upsell2_funnel`) ─────────────────────────────────

/** One arm's Upsell 2 numbers, for everyone (`path: 'all'`) or one opening path. */
export interface Upsell2ArmDetail {
  variant: string;
  path: 'all' | 'A' | 'B';
  exposures: number;       // buyers who reached Upsell 2 (the exposure is logged as its chat starts)
  buyers: number;          // bought the bracelet, either price
  fullBuyers: number;      // at $47
  downsellBuyers: number;  // at the $30 downsell
  revenueUsd: number;      // upsell2_amount, so the $30 downsell counts at $30
  revPerExposureUsd: number;
  conversionPct: number;
}

/**
 * One extra arm read against the control (the /fb Upsell 2 stone test has three arms; the
 * standard `significance` / `srm` only ever compare the first two). Same maths as
 * finalizeStats, run on the control and this arm alone.
 */
export interface Upsell2PairResult {
  control: string;
  treatment: string;
  significance?: TallyResult['significance'];
  srm?: TallyResult['srm'];
}

/**
 * Per arm: buyers whose charged bracelet (conversations.upsell2_bracelet, NULL ⇒ manifestation)
 * differs from the bracelet her exposure says the arm shows (context.bracelet). Should stay
 * near 0: a slow assignment shows A and charges manifestation, so it matches. Only exposures
 * that carry a bracelet (the stone test) can count; the copy test's are always 0.
 */
export interface Upsell2MismatchRow {
  variant: string;
  buyers: number;
  mismatched: number;
}

export interface Upsell2FunnelResult extends TallyResult {
  // Per arm: `all` first, then path A (bought Upsell 1) and path B (declined it).
  upsell2Detail: Upsell2ArmDetail[];
  // Every arm after the first two, against the control (A vs C on the stone test). Empty for
  // a two-arm test.
  upsell2Pairs: Upsell2PairResult[];
  // Per arm, in the same order as `rows`.
  upsell2Mismatch: Upsell2MismatchRow[];
}

/**
 * Pure: per-(variant, path) SQL rows → the standard per-arm rows (pooled over both paths,
 * what significance and SRM are read on) plus the per-arm × path detail. Every arm gets all
 * three detail rows, zeros included, so the two arms always sit side by side.
 *
 * Expected row shape: { variant, path: 'A'|'B', exposures, buyers, full_buyers,
 * downsell_buyers, revenue_cents }.
 */
export function assembleUpsell2Funnel(
  raw: Record<string, unknown>[],
  controlKey: string,
  treatmentKey: string,
): Upsell2FunnelResult {
  type Sum = { exposures: number; buyers: number; full: number; downsell: number; cents: number; mismatch: number };
  const zero = (): Sum => ({ exposures: 0, buyers: 0, full: 0, downsell: 0, cents: 0, mismatch: 0 });
  const by = new Map<string, Record<'all' | 'A' | 'B', Sum>>();
  for (const r of raw) {
    const v = String(r.variant);
    const path = r.path === 'A' ? 'A' : 'B';
    if (!by.has(v)) by.set(v, { all: zero(), A: zero(), B: zero() });
    const slot = by.get(v)!;
    const add: Sum = {
      exposures: Number(r.exposures) || 0,
      buyers: Number(r.buyers) || 0,
      full: Number(r.full_buyers) || 0,
      downsell: Number(r.downsell_buyers) || 0,
      cents: Number(r.revenue_cents) || 0,
      mismatch: Number(r.bracelet_mismatch) || 0,
    };
    for (const k of ['all', path] as const) {
      slot[k].exposures += add.exposures;
      slot[k].buyers += add.buyers;
      slot[k].full += add.full;
      slot[k].downsell += add.downsell;
      slot[k].cents += add.cents;
      slot[k].mismatch += add.mismatch;
    }
  }

  const pooled = Array.from(by.entries()).map(([variant, p]) => ({
    variant,
    viewers: p.all.exposures,
    buyers: p.all.buyers,
    revenue_cents: p.all.cents,
  }));
  const { rows } = assembleRows(pooled, controlKey, treatmentKey);
  // Everyone exposed reached Upsell 2, so viewers is the full assigned population and the
  // default SRM denominator (viewers) is right.
  const stats = finalizeStats(rows, controlKey, treatmentKey);

  const upsell2Detail: Upsell2ArmDetail[] = [];
  for (const row of rows) {
    const p = by.get(row.variant) ?? { all: zero(), A: zero(), B: zero() };
    for (const path of ['all', 'A', 'B'] as const) {
      const x = p[path];
      upsell2Detail.push({
        variant: row.variant,
        path,
        exposures: x.exposures,
        buyers: x.buyers,
        fullBuyers: x.full,
        downsellBuyers: x.downsell,
        revenueUsd: x.cents / 100,
        revPerExposureUsd: x.exposures ? Math.round(x.cents / x.exposures) / 100 : 0,
        conversionPct: x.exposures ? +((x.buyers / x.exposures) * 100).toFixed(2) : 0,
      });
    }
  }

  // Every arm after the first two, read against the control on its own (A vs C).
  const upsell2Pairs: Upsell2PairResult[] = [];
  for (const row of rows) {
    if (row.variant === controlKey || row.variant === treatmentKey) continue;
    const pair = assembleRows(
      pooled.filter((p) => p.variant === controlKey || p.variant === row.variant),
      controlKey,
      row.variant,
    ).rows;
    const s = finalizeStats(pair, controlKey, row.variant);
    upsell2Pairs.push({ control: controlKey, treatment: row.variant, significance: s.significance, srm: s.srm });
  }

  const upsell2Mismatch: Upsell2MismatchRow[] = rows.map((row) => {
    const p = by.get(row.variant);
    return { variant: row.variant, buyers: p?.all.buyers ?? 0, mismatched: p?.all.mismatch ?? 0 };
  });

  return { ...stats, upsell2Detail, upsell2Pairs, upsell2Mismatch };
}

/**
 * Results for an Upsell 2 test (the /fb Upsell 2 copy test, v1_fb_u2_copy_2026, first).
 * Mirrors tallyUpsell1: arm membership is EXPLICIT, read from `experiment_exposures`, and
 * the purchase comes from the linked conversation (context.conversationId).
 *
 *   exposures   every exposure: she reached Upsell 2 (it is logged as the chat starts)
 *   buyer       c.upsell2_purchased
 *   revenue     c.upsell2_amount, so a $30 downsell counts at $30
 *   full / downsell
 *               downsell = upsell2_type 'downsell' or 3000 paid; everything else bought is
 *               full. (Read off the amount too: one Payments.AI write path stamps the type as
 *               'manifestation_bracelet' rather than 'full' / 'downsell'.)
 *   path        the opening she was shown, from the exposure context (A bought Upsell 1, B
 *               declined it); an exposure without one falls back to her row's
 *               upsell_purchased.
 *
 * KNOWN EDGES (same shape as tallyUpsell1, roughly symmetric across arms): attribution
 * follows the linked conversation row; conversations are reused per email and the upsell2
 * flags are never reset, so a returning buyer who bought the bracelet on an EARLIER order
 * reads as a buyer here. There is no Upsell 2 payment timestamp to tell the two apart.
 */
// Never NULL (a NULL here would drop the row from BOTH the full and the downsell count).
const U2_DOWNSELL = sql`(COALESCE(c.upsell2_type, '') = 'downsell' OR COALESCE(c.upsell2_amount, 0) = 3000)`;

export async function tallyUpsell2(opts: Upsell1TallyOptions): Promise<Upsell2FunnelResult> {
  const result = await db.execute(sql`
    SELECT e.variant AS variant,
           CASE WHEN e.context->>'path' IN ('A', 'B') THEN e.context->>'path'
                WHEN c.upsell_purchased THEN 'A'
                ELSE 'B' END                                                     AS path,
           count(*)                                                              AS exposures,
           count(*) FILTER (WHERE c.upsell2_purchased)                           AS buyers,
           count(*) FILTER (WHERE c.upsell2_purchased AND NOT ${U2_DOWNSELL})    AS full_buyers,
           count(*) FILTER (WHERE c.upsell2_purchased AND ${U2_DOWNSELL})        AS downsell_buyers,
           COALESCE(sum(COALESCE(c.upsell2_amount, 0)) FILTER (WHERE c.upsell2_purchased), 0) AS revenue_cents,
           count(*) FILTER (
             WHERE c.upsell2_purchased
               AND e.context->>'bracelet' IS NOT NULL
               AND COALESCE(c.upsell2_bracelet, 'manifestation') <> e.context->>'bracelet'
           )                                                                     AS bracelet_mismatch
    FROM experiment_exposures e
    LEFT JOIN conversations c ON c.id = e.context->>'conversationId'
    WHERE e.experiment_key = ${opts.key}
      AND e.created_at >= ${opts.startISO}
    GROUP BY 1, 2;
  `);
  return assembleUpsell2Funnel(
    result.rows as Record<string, unknown>[],
    opts.controlKey ?? 'A',
    opts.treatmentKey ?? 'B',
  );
}

export interface EventTallyOptions {
  key: string;
  startISO: string;
  controlKey?: string;
  treatmentKey?: string;
}

/**
 * Results for an 'event' conversion test (Phase 4 — e.g. visitor page-copy lander
 * tests). Denominator = exposures per arm; a subject "converted" if they have any
 * `experiment_conversions` row for this key; revenue = sum of conversion `value`
 * (0 for count-only events). Subject ids are framework-native (visitor cookie /
 * user id), so this needs no schema-specific join.
 */
export async function tallyEvent(opts: EventTallyOptions): Promise<TallyResult> {
  const result = await db.execute(sql`
    SELECT e.variant AS variant,
           count(*)                                           AS viewers,
           count(*) FILTER (WHERE c.subject_id IS NOT NULL)   AS buyers,
           COALESCE(sum(c.total_value) FILTER (WHERE c.subject_id IS NOT NULL), 0) AS revenue_cents
    FROM experiment_exposures e
    LEFT JOIN (
      SELECT subject_id, sum(value) AS total_value
      FROM experiment_conversions
      WHERE experiment_key = ${opts.key}
      GROUP BY subject_id
    ) c ON c.subject_id = e.subject_id
    WHERE e.experiment_key = ${opts.key}
      AND e.created_at >= ${opts.startISO}
    GROUP BY e.variant;
  `);

  const controlKey = opts.controlKey ?? 'A';
  const treatmentKey = opts.treatmentKey ?? 'B';
  // viewers = all exposures per arm (event tests have no offer-reached subset), so
  // finalizeStats' default SRM denominator (viewers) is already the full population.
  const { rows } = assembleRows(result.rows as Record<string, unknown>[], controlKey, treatmentKey);
  return finalizeStats(rows, controlKey, treatmentKey);
}

// ── V1 Upsell-1 price test (Phase 3b) ────────────────────────────────────────
export const U1_PRICE_EXPERIMENT_KEY = 'u1_price_2026';

/** Stable, non-PII subject id for an email (sha256 of the normalised address). */
export function hashEmail(email: string): string {
  return crypto.createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
}

/** Read a positive-int price (cents) from a variant payload, or null. */
function payloadCents(payload: Record<string, unknown> | undefined, field: string): number | null {
  const n = Number((payload as Record<string, unknown> | undefined)?.[field]);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

/**
 * Resolve the Upsell-1 (Protection Ritual) price for an email via the framework.
 * When the experiment APPLIES (running+enrolled, or a concluded winner rollout)
 * the assigned arm's `upsell1Cents` payload is used; otherwise `fallbackCents`
 * (the legacy price) so the test is byte-identical to today while OFF. The result
 * is written once to conversations.upsell1AmountCents at lead capture, so it is
 * sticky per email and read by both the display and the charge sites unchanged.
 * `enrolled` (running only) tells the caller to log the exposure (the denominator).
 *
 * `where` = the funnel + (for /fb-tarot) the resolved hook/deck she came through,
 * so the test can be scoped with scope.funnel / scope.landers (2026-11-18: the
 * $47/$39/$35 3-way on /fb + three tarot ads). Without it a scoped test would
 * enrol nobody; an unscoped test ignores it, so omitting it keeps the old global
 * behaviour.
 */
export async function resolveUpsell1Cents(
  email: string,
  fallbackCents: number,
  key: string = U1_PRICE_EXPERIMENT_KEY, // overridable so tests never touch the live experiment
  where?: { funnel?: string | null; hook?: string | null; deck?: string | null },
): Promise<{ cents: number; variant: string | null; enrolled: boolean }> {
  // Bucket on the NORMALISED email so the sticky arm matches the exposure dedup
  // (which keys on hashEmail = sha256 of the same normalised address). Otherwise
  // 'Foo@x.com' and 'foo@x.com' could bucket to different arms / prices.
  const a = await assign(key, email.trim().toLowerCase(), {
    personaId: null,
    funnel: where?.funnel ?? null,
    hook: where?.hook ?? null,
    deck: where?.deck ?? null,
  });
  if (a?.applied) {
    const cents = payloadCents(a.payload, 'upsell1Cents');
    if (cents !== null) return { cents, variant: a.variant, enrolled: a.enrolled };
  }
  return { cents: fallbackCents, variant: a?.variant ?? null, enrolled: false };
}

/**
 * Smallest per-arm exposure count across the given arms, for pre-registered-N
 * gating (fixed-horizon, no peeking — "every arm has reached N", so the smallest
 * arm governs). Exposures are the universal enrolment unit (unlike `viewers`, an
 * offer-reached subset for the funnel tallies).
 *
 * `armKeys` MUST be the arms the gate is measured over — pass the positive-weight
 * arms (a weight-0 arm is never assigned, so it would lock the gate forever). An
 * arm with NO exposure rows counts as 0 (a GROUP BY alone would omit it and let the
 * gate unlock with an arm at zero data). Empty armKeys ⇒ 0 (stays locked).
 */
export async function minArmExposures(
  key: string,
  startISO: string,
  armKeys: string[],
): Promise<number> {
  if (!armKeys.length) return 0;
  const res = await db.execute(sql`
    SELECT variant, count(*) AS n
    FROM experiment_exposures
    WHERE experiment_key = ${key} AND created_at >= ${startISO}
    GROUP BY variant;
  `);
  const byArm: Record<string, number> = {};
  for (const r of res.rows as Record<string, unknown>[]) byArm[String(r.variant)] = Number(r.n) || 0;
  return Math.min(...armKeys.map((k) => byArm[k] ?? 0));
}

// ── V1 MAIN/downsell price test (Phase 3b-rest) ──────────────────────────────
export const V1_MAIN_EXPERIMENT_KEY = 'v1_main_price_2026';

/**
 * Resolve the V1 MAIN + downsell price for an email via the framework, as a GATED
 * OVERRIDE over the legacy system_config `pickWeighted` result (`fallback*`). When
 * the experiment APPLIES (running+enrolled, or a concluded winner rollout) the
 * assigned arm's `mainCents`/`downsellCents` payload is used; otherwise the
 * fallback — so while the experiment is OFF (draft) the live system_config splits
 * run byte-identical and untouched. Funnel-scoped via `assign`'s scope.funnel, so
 * migrating one funnel never overrides another's price. The result is written once
 * to conversations.priceAmountCents/downsellAmountCents at lead capture (sticky per
 * email; the charge + display sites read those columns unchanged). `enrolled`
 * (running only) tells the caller to log the exposure (the denominator); both
 * arm prices must be present or it falls back (a typo can't half-apply a price).
 */
export async function resolveV1Price(
  email: string,
  fallbackMainCents: number,
  fallbackDownsellCents: number,
  funnel?: string | null,
  key: string = V1_MAIN_EXPERIMENT_KEY, // overridable so tests never touch the live experiment
  sign?: string | null,                 // fb-palm sign, for per-LANDER scoping (scope.sign)
): Promise<{ mainCents: number; downsellCents: number; variant: string | null; enrolled: boolean; applied: boolean }> {
  // Bucket on the NORMALISED email (matches the exposure dedup on hashEmail).
  const a = await assign(key, email.trim().toLowerCase(), { funnel: funnel ?? null, sign: sign ?? null });
  if (a?.applied) {
    const main = payloadCents(a.payload, 'mainCents');
    const downsell = payloadCents(a.payload, 'downsellCents');
    if (main !== null && downsell !== null) {
      return { mainCents: main, downsellCents: downsell, variant: a.variant, enrolled: a.enrolled, applied: true };
    }
  }
  return {
    mainCents: fallbackMainCents,
    downsellCents: fallbackDownsellCents,
    variant: a?.variant ?? null,
    enrolled: false,
    applied: false,
  };
}

// ── Did this exposed subject buy DURING the test? ────────────────────────────
//
// 🔴 THE BUG THIS REPLACES (found 2026-08-06, verified against Stripe). The old
// definition was `c.purchased AND c.upsell_offered` with NO constraint tying the
// purchase to the test — the only date filter is on the EXPOSURE. `conversations`
// is keyed by EMAIL and reused forever, and BOTH those flags persist from a prior
// purchase, so any returning visitor who had ever bought was counted as a
// conversion the moment they were exposed again, without buying anything. On the
// order-bump cohort that inflated arm A by 35% and arm B by 27%: 15 phantoms (one
// paid in FEBRUARY) plus 4 abandoned carts, all confirmed against the Stripe API.
// It reversed the result — the test read as "B converts worse" when B was level.
//
// `main_paid_at` is the only per-purchase, browser-independent payment timestamp
// we have (stamped by the checkout.session.completed webhook — db.markMainPaid).
// Requiring it to fall at or after the exposure excludes both failure modes at
// once: an older purchase is dated before, an abandoned cart is never dated.
//
// ⚠ DEPENDS on markMainPaid re-stamping on each new purchase. Its
// `main_paid_at IS NULL` idempotency guard was removed the same day for exactly
// this reason — with it, a repeat buyer kept their FIRST purchase's date forever
// and every later sale would read as pre-exposure. Do not reinstate it.
const V1_IN_TEST_PURCHASE = sql`c.main_paid_at IS NOT NULL AND c.main_paid_at >= e.created_at`;

// The superseded definition — kept ONLY to report what the change dropped and why
// (TallyExclusionRow). Never use it to compute a statistic.
const V1_LEGACY_PURCHASE = sql`c.purchased AND c.upsell_offered`;

export interface V1MainTallyOptions {
  key: string;
  startISO: string;
  controlKey?: string;
  treatmentKey?: string;
}

/**
 * Results for the V1 MAIN/downsell price test. Arm membership is EXPLICIT — read
 * from `experiment_exposures` (the assigned arm logged at lead capture), NOT from
 * the stored price. A buyer is a subject whose linked conversation was PAID AT OR
 * AFTER their exposure (V1_IN_TEST_PURCHASE), and revenue = mainPurchaseAmount +
 * bumpAmountCents on those buyers.
 *
 * WHY THE BUMP IS ADDED BACK HERE: mainPurchaseAmount deliberately stays "the main
 * offer alone" so the price test and /admin/price-test keep summing a clean $35/$45
 * — the order bump rides the SAME checkout session, so folding it in there would
 * inflate every one of those numbers. The bump is real revenue the arm earned,
 * though, so the experiment tally adds it explicitly. This is a NO-OP for every test
 * that predates the bump (bump_amount_cents is NULL on those rows → COALESCE 0), so
 * the price test and gate results are byte-identical to before this line changed.
 * Denominator = ALL exposures (everyone
 * assigned a price is a "viewer"), so the default SRM denominator (viewers) is the
 * full assigned population.
 *
 * KNOWN EDGES (same shape as tallyUpsell1, roughly symmetric across arms so they
 * don't bias the comparison): (a) attribution follows the conversation the exposure
 * was logged on (the lead-capture row) — if an email buys on a later, separate
 * conversation row, that purchase isn't attributed here; (b) a subject whose
 * exposure insert was swallowed (logExposure never throws/retries) is priced but
 * missing from both viewers and revenue; (c) a genuine buyer whose
 * checkout.session.completed webhook never landed has no main_paid_at and is
 * therefore NOT counted — under-counting real revenue. That is a webhook bug to
 * fix at source (3 of arm A's 20 real buyers on 2026-08-06), deliberately not
 * papered over here: `excluded.noPaidStamp` surfaces it instead of hiding it.
 */
export async function tallyV1Main(opts: V1MainTallyOptions): Promise<TallyResult> {
  const result = await db.execute(sql`
    SELECT e.variant AS variant,
           count(*)                                                                   AS viewers,
           count(*) FILTER (WHERE ${V1_IN_TEST_PURCHASE})                             AS buyers,
           COALESCE(sum(c.main_purchase_amount + COALESCE(c.bump_amount_cents, 0)) FILTER (WHERE ${V1_IN_TEST_PURCHASE}), 0) AS revenue_cents,
           -- Audit trail for the definition change (see TallyExclusionRow). Not used
           -- in any statistic — it exists so a corrected number can be reconciled
           -- against the old one instead of appearing to move on its own.
           count(*) FILTER (WHERE ${V1_LEGACY_PURCHASE})                              AS legacy_buyers,
           count(*) FILTER (WHERE ${V1_LEGACY_PURCHASE}
                                  AND c.main_paid_at IS NOT NULL
                                  AND c.main_paid_at < e.created_at)                  AS excl_paid_before,
           count(*) FILTER (WHERE ${V1_LEGACY_PURCHASE} AND c.main_paid_at IS NULL)    AS excl_no_stamp
    FROM experiment_exposures e
    LEFT JOIN conversations c ON c.id = e.context->>'conversationId'
    WHERE e.experiment_key = ${opts.key}
      AND e.created_at >= ${opts.startISO}
    GROUP BY e.variant;
  `);

  const controlKey = opts.controlKey ?? 'A';
  const treatmentKey = opts.treatmentKey ?? 'B';
  const { rows, byVariant } = assembleRows(
    result.rows as Record<string, unknown>[], controlKey, treatmentKey);
  const stats = finalizeStats(rows, controlKey, treatmentKey);
  stats.excluded = rows.map((r) => {
    const q = byVariant.get(r.variant);
    return {
      variant: r.variant,
      legacyBuyers: Number(q?.legacy_buyers) || 0,
      paidBeforeExposure: Number(q?.excl_paid_before) || 0,
      noPaidStamp: Number(q?.excl_no_stamp) || 0,
    };
  });
  return stats;
}

// ── STRIPE vs PAYMENTS.AI (v1_gateway_split_2026) ────────────────────────────────
//
// Conversion type `gateway_split`. The exposure is logged at the CHECKOUT CLICK
// (/api/checkout), on both arms, so the denominator is "headed to pay" — the point
// where the two arms first differ. Read three ways:
//
//   rows          checkouts → paid buyers → ALL revenue (main + bump + both upsells).
//                 Revenue per checkout is the headline: it is what the business keeps.
//   gatewayDetail the same per arm, broken out by stage, plus how many buyers in each
//                 arm actually paid on each processor (a Payments.AI-arm buyer whose
//                 browser could not load the card form is sent to Stripe — counted in
//                 her assigned arm, as intent-to-treat, and shown here so it is visible).
//   attempts      approval rate per processor × step × who initiated, from
//                 payment_attempts — the question the split exists to answer. Only
//                 attempts on THIS test's orders, so other funnels' Stripe traffic
//                 cannot leak in.
//
// Same purchase definition as tallyV1Main (paid AFTER the exposure).

export interface GatewayArmDetail {
  variant: string;
  checkouts: number;
  buyers: number;
  paidOnStripe: number;
  paidOnPaymentsai: number;
  mainRevenueUsd: number;
  bumpRevenueUsd: number;
  upsell1Buyers: number;
  upsell1RevenueUsd: number;
  upsell2Buyers: number;
  upsell2RevenueUsd: number;
  totalRevenueUsd: number;
  revPerCheckoutUsd: number;
}

export interface GatewayAttemptRow {
  variant: string;
  gateway: string;
  step: string;
  initiator: string;
  attempts: number;
  approved: number;
  declined: number;
  needsAction: number;
  /** Refused before the bank decided (bad request, API down). NOT in approvalPct. */
  errors: number;
  /** approved ÷ (approved + declined + needsAction) — what the BANK decided. */
  approvalPct: number;
}

/**
 * One lander's slice of the split — the same per-arm numbers as gatewayDetail,
 * grouped by the funnel + tarot hook recorded on each checkout exposure. Slices of a
 * small test are noisy: read them for "is one lander behaving very differently",
 * not for a per-lander winner.
 */
export interface GatewayLanderRow {
  funnel: string | null;
  hook: string | null;
  checkouts: number;
  arms: GatewayArmDetail[];
}

export interface GatewaySplitResult extends TallyResult {
  gatewayDetail: GatewayArmDetail[];
  byLander: GatewayLanderRow[];
  attempts: GatewayAttemptRow[];
}

const usd = (cents: unknown) => Math.round(Number(cents) || 0) / 100;

// The per-arm money columns for the by-lander tally. Kept column-for-column
// identical to the pooled SELECT in tallyGatewaySplit (the unit test checks the
// lander rows add up to the pooled ones), so the two never disagree.
const GATEWAY_ARM_AGG = sql`
           count(*)                                                                AS viewers,
           count(*) FILTER (WHERE ${V1_IN_TEST_PURCHASE})                          AS buyers,
           count(*) FILTER (WHERE ${V1_IN_TEST_PURCHASE} AND c.payment_gateway = 'paymentsai') AS paid_pai,
           count(*) FILTER (WHERE ${V1_IN_TEST_PURCHASE} AND COALESCE(c.payment_gateway, 'stripe') = 'stripe') AS paid_stripe,
           COALESCE(sum(c.main_purchase_amount)          FILTER (WHERE ${V1_IN_TEST_PURCHASE}), 0) AS main_cents,
           COALESCE(sum(COALESCE(c.bump_amount_cents, 0)) FILTER (WHERE ${V1_IN_TEST_PURCHASE}), 0) AS bump_cents,
           count(*) FILTER (WHERE ${V1_IN_TEST_PURCHASE} AND c.upsell_purchased)   AS u1_buyers,
           COALESCE(sum(COALESCE(c.upsell_amount, 0))  FILTER (WHERE ${V1_IN_TEST_PURCHASE} AND c.upsell_purchased), 0)  AS u1_cents,
           count(*) FILTER (WHERE ${V1_IN_TEST_PURCHASE} AND c.upsell2_purchased)  AS u2_buyers,
           COALESCE(sum(COALESCE(c.upsell2_amount, 0)) FILTER (WHERE ${V1_IN_TEST_PURCHASE} AND c.upsell2_purchased), 0) AS u2_cents`;

function gatewayArmDetail(variant: string, q: Record<string, unknown>): GatewayArmDetail {
  const checkouts = Number(q.viewers) || 0;
  const total =
    (Number(q.main_cents) || 0) + (Number(q.bump_cents) || 0) +
    (Number(q.u1_cents) || 0) + (Number(q.u2_cents) || 0);
  return {
    variant,
    checkouts,
    buyers: Number(q.buyers) || 0,
    paidOnStripe: Number(q.paid_stripe) || 0,
    paidOnPaymentsai: Number(q.paid_pai) || 0,
    mainRevenueUsd: usd(q.main_cents),
    bumpRevenueUsd: usd(q.bump_cents),
    upsell1Buyers: Number(q.u1_buyers) || 0,
    upsell1RevenueUsd: usd(q.u1_cents),
    upsell2Buyers: Number(q.u2_buyers) || 0,
    upsell2RevenueUsd: usd(q.u2_cents),
    totalRevenueUsd: usd(total),
    revPerCheckoutUsd: checkouts ? Math.round(total / checkouts) / 100 : 0,
  };
}

/**
 * Pure: group by-lander SQL rows into one entry per lander, arms in control →
 * treatment order (an arm with no checkouts on that lander gets a zero row so the
 * two are always side by side), busiest lander first.
 */
export function assembleGatewayByLander(
  raw: Record<string, unknown>[],
  controlKey: string,
  treatmentKey: string,
): GatewayLanderRow[] {
  const landers = new Map<string, { funnel: string | null; hook: string | null; arms: Map<string, Record<string, unknown>> }>();
  for (const r of raw) {
    const funnel = r.funnel == null ? null : String(r.funnel);
    const hook = r.hook == null ? null : String(r.hook);
    const key = `${funnel ?? ''}\u0000${hook ?? ''}`;
    if (!landers.has(key)) landers.set(key, { funnel, hook, arms: new Map() });
    landers.get(key)!.arms.set(String(r.variant), r);
  }
  const order = (v: string) => (v === controlKey ? 0 : v === treatmentKey ? 1 : 2);
  const out: GatewayLanderRow[] = [];
  for (const l of Array.from(landers.values())) {
    const variants = new Set<string>([controlKey, treatmentKey, ...Array.from(l.arms.keys())]);
    const arms = Array.from(variants)
      .sort((a, b) => order(a) - order(b) || a.localeCompare(b))
      .map((v) => gatewayArmDetail(v, l.arms.get(v) ?? {}));
    out.push({ funnel: l.funnel, hook: l.hook, checkouts: arms.reduce((s, a) => s + a.checkouts, 0), arms });
  }
  return out.sort(
    (a, b) => b.checkouts - a.checkouts || `${a.funnel}${a.hook}`.localeCompare(`${b.funnel}${b.hook}`),
  );
}

export async function tallyGatewaySplit(opts: V1MainTallyOptions): Promise<GatewaySplitResult> {
  const result = await db.execute(sql`
    SELECT e.variant AS variant,
           count(*)                                                                AS viewers,
           count(*) FILTER (WHERE ${V1_IN_TEST_PURCHASE})                          AS buyers,
           count(*) FILTER (WHERE ${V1_IN_TEST_PURCHASE} AND c.payment_gateway = 'paymentsai') AS paid_pai,
           count(*) FILTER (WHERE ${V1_IN_TEST_PURCHASE} AND COALESCE(c.payment_gateway, 'stripe') = 'stripe') AS paid_stripe,
           COALESCE(sum(c.main_purchase_amount)          FILTER (WHERE ${V1_IN_TEST_PURCHASE}), 0) AS main_cents,
           COALESCE(sum(COALESCE(c.bump_amount_cents, 0)) FILTER (WHERE ${V1_IN_TEST_PURCHASE}), 0) AS bump_cents,
           count(*) FILTER (WHERE ${V1_IN_TEST_PURCHASE} AND c.upsell_purchased)   AS u1_buyers,
           COALESCE(sum(COALESCE(c.upsell_amount, 0))  FILTER (WHERE ${V1_IN_TEST_PURCHASE} AND c.upsell_purchased), 0)  AS u1_cents,
           count(*) FILTER (WHERE ${V1_IN_TEST_PURCHASE} AND c.upsell2_purchased)  AS u2_buyers,
           COALESCE(sum(COALESCE(c.upsell2_amount, 0)) FILTER (WHERE ${V1_IN_TEST_PURCHASE} AND c.upsell2_purchased), 0) AS u2_cents
    FROM experiment_exposures e
    LEFT JOIN conversations c ON c.id = e.context->>'conversationId'
    WHERE e.experiment_key = ${opts.key}
      AND e.created_at >= ${opts.startISO}
    GROUP BY e.variant;
  `);

  const raw = result.rows as Record<string, unknown>[];
  // `revenue_cents` = EVERYTHING the order earned — the headline revenue per checkout.
  const withRevenue = raw.map((r) => ({
    ...r,
    revenue_cents:
      (Number(r.main_cents) || 0) + (Number(r.bump_cents) || 0) +
      (Number(r.u1_cents) || 0) + (Number(r.u2_cents) || 0),
  }));

  const controlKey = opts.controlKey ?? 'stripe';
  const treatmentKey = opts.treatmentKey ?? 'paymentsai';
  const { rows, byVariant } = assembleRows(withRevenue, controlKey, treatmentKey);
  const stats = finalizeStats(rows, controlKey, treatmentKey);

  const gatewayDetail: GatewayArmDetail[] = rows.map((row) => {
    const q = byVariant.get(row.variant) ?? {};
    const checkouts = Number(q.viewers) || 0;
    const total = Number((q as { revenue_cents?: unknown }).revenue_cents) || 0;
    return {
      variant: row.variant,
      checkouts,
      buyers: Number(q.buyers) || 0,
      paidOnStripe: Number(q.paid_stripe) || 0,
      paidOnPaymentsai: Number(q.paid_pai) || 0,
      mainRevenueUsd: usd(q.main_cents),
      bumpRevenueUsd: usd(q.bump_cents),
      upsell1Buyers: Number(q.u1_buyers) || 0,
      upsell1RevenueUsd: usd(q.u1_cents),
      upsell2Buyers: Number(q.u2_buyers) || 0,
      upsell2RevenueUsd: usd(q.u2_cents),
      totalRevenueUsd: usd(total),
      revPerCheckoutUsd: checkouts ? Math.round(total / checkouts) / 100 : 0,
    };
  });

  // Same columns, same window, split by the lander recorded on the exposure.
  const lander = await db.execute(sql`
    SELECT e.variant AS variant,
           e.context->>'funnel' AS funnel,
           e.context->>'hook'   AS hook,
           ${GATEWAY_ARM_AGG}
    FROM experiment_exposures e
    LEFT JOIN conversations c ON c.id = e.context->>'conversationId'
    WHERE e.experiment_key = ${opts.key}
      AND e.created_at >= ${opts.startISO}
    GROUP BY 1, 2, 3;
  `);
  const byLander = assembleGatewayByLander(lander.rows as Record<string, unknown>[], controlKey, treatmentKey);

  // Attempts on THIS test's orders only. The main charge joins on email as well as the
  // order id: a DECLINED Payments.AI main charge never becomes the conversation's order
  // id (only an approved one is written), but it is still her attempt.
  const att = await db.execute(sql`
    SELECT e.variant AS variant, a.gateway, a.step, a.initiator,
           count(*)                                         AS attempts,
           count(*) FILTER (WHERE a.result = 'approved')     AS approved,
           count(*) FILTER (WHERE a.result = 'declined')     AS declined,
           count(*) FILTER (WHERE a.result = 'needs_action') AS needs_action,
           count(*) FILTER (WHERE a.result = 'error')        AS errors
    FROM experiment_exposures e
    JOIN conversations c ON c.id = e.context->>'conversationId'
    JOIN payment_attempts a
      ON a.order_ref = c.stripe_session_id
      OR (a.step = 'main' AND lower(a.email) = lower(c.email))
    WHERE e.experiment_key = ${opts.key}
      AND e.created_at >= ${opts.startISO}
      AND a.created_at >= e.created_at
    GROUP BY 1, 2, 3, 4
    ORDER BY 3, 1, 2, 4;
  `);
  const attempts: GatewayAttemptRow[] = (att.rows as Record<string, unknown>[]).map((r) => {
    const n = Number(r.attempts) || 0;
    const ok = Number(r.approved) || 0;
    // A request refused before any bank saw it (our bug, their outage) says nothing
    // about which processor approves more cards, so it is shown but not counted.
    const decided = n - (Number(r.errors) || 0);
    return {
      variant: String(r.variant),
      gateway: String(r.gateway),
      step: String(r.step),
      initiator: String(r.initiator),
      attempts: n,
      approved: ok,
      declined: Number(r.declined) || 0,
      needsAction: Number(r.needs_action) || 0,
      errors: Number(r.errors) || 0,
      approvalPct: decided ? Math.round((1000 * ok) / decided) / 10 : 0,
    };
  });

  return { ...stats, gatewayDetail, byLander, attempts };
}

export interface TallyBySignRow {
  sign: string;
  rows: TallyVariantRow[];
  significance?: TallyResult['significance'];
}

/**
 * One /fb-tarot lander's slice of the same tally — the tarot counterpart of
 * TallyBySignRow. A "lander" here is FACING × ANGLE (Face-Up × trust, …), which is
 * how the four live tarot landers are actually run and talked about; `deck`/`hook`
 * are recorded on the exposure too, so a finer drill-down stays possible later.
 */
export interface TallyByTarotLanderRow {
  facing: string;   // 'up' | 'down'
  angle: string;    // 'decode-him' | 'trust' | 'self-frame'
  rows: TallyVariantRow[];
  significance?: TallyResult['significance'];
}

/**
 * The SAME v1_main_funnel tally as tallyV1Main, split by the fb-palm ad sign
 * recorded on each exposure (`context->>'sign'`).
 *
 * ⚠ DIAGNOSTIC ONLY — the pooled tallyV1Main row is what decides the test.
 * A test running across ~11 signs will always throw up one sign with a large
 * apparent lift by chance alone (the multiple-comparisons trap), and each
 * per-sign arm is a fraction of the pre-registered targetN. This exists to
 * answer "did the gate behave differently on hand-size than on thumb?", not to
 * pick a winner from the best-looking lander.
 *
 * Identical join and identical buyer definition to tallyV1Main, so the per-sign
 * rows always sum to the pooled row — if they ever disagree, one of the two
 * queries has drifted.
 *
 * Signs come from the exposure context, so this is empty for experiments whose
 * exposures carry no sign (every non-palm test). The caller omits the block then.
 */
export async function tallyV1MainBySign(opts: V1MainTallyOptions): Promise<TallyBySignRow[]> {
  const result = await db.execute(sql`
    -- A row with no sign is labelled with the funnel it DID carry, so the catch-all
    -- bucket can never read as unattributed fb-palm traffic when it isn't. (Normal
    -- palm traffic always has one: normalizeSign defaults palm to 'thumb'.)
    SELECT COALESCE(
             e.context->>'sign',
             CASE WHEN e.context->>'funnel' IS NOT NULL
                  THEN '(unrecorded: ' || (e.context->>'funnel') || ')'
                  ELSE '(unrecorded)' END)                                       AS sign,
           e.variant                                                             AS variant,
           count(*)                                                              AS viewers,
           count(*) FILTER (WHERE ${V1_IN_TEST_PURCHASE})                        AS buyers,
           COALESCE(sum(c.main_purchase_amount + COALESCE(c.bump_amount_cents, 0)) FILTER (WHERE ${V1_IN_TEST_PURCHASE}), 0) AS revenue_cents
    FROM experiment_exposures e
    LEFT JOIN conversations c ON c.id = e.context->>'conversationId'
    WHERE e.experiment_key = ${opts.key}
      AND e.created_at >= ${opts.startISO}
      -- Exclude /fb-tarot exposures. normalizeSign returns null off fb-palm, so once
      -- the gate was extended to tarot (2026-07-31) every tarot row would otherwise
      -- pile into this table's (unrecorded) bucket and read as unattributed PALM
      -- traffic. Tarot has its own breakdown: tallyV1MainByTarotLander. Keyed on
      -- facing (tarot-only, always written together with deck/hook) rather than on
      -- funnel, because palm rows predating the funnel capture have no funnel either.
      -- NB: no backticks in here - this is inside a JS template literal.
      -- Deliberately the ONLY tarot exclusion here. Adding a second one (e.g. also
      -- dropping funnel='v1-tarot') would let a tarot row with no facing fall out of
      -- BOTH tables, so they'd stop summing to the pooled row — and that invariant is
      -- how anyone checks this dashboard is telling the truth. With just this test the
      -- two tables partition the pooled total exactly, and any such row surfaces
      -- honestly as (unrecorded) rather than vanishing.
      AND e.context->>'facing' IS NULL
    GROUP BY 1, 2;
  `);

  const controlKey = opts.controlKey ?? 'A';
  const treatmentKey = opts.treatmentKey ?? 'B';
  const all = result.rows as Record<string, unknown>[];

  const signs = Array.from(new Set(all.map((r) => String(r.sign)))).sort();
  return signs.map((sign) => {
    const forSign = all.filter((r) => String(r.sign) === sign);
    const { rows } = assembleRows(forSign, controlKey, treatmentKey);
    const stats = finalizeStats(rows, controlKey, treatmentKey);
    return { sign, rows: stats.rows, significance: stats.significance };
  });
}

/**
 * The SAME v1_main_funnel tally as tallyV1Main, split by /fb-tarot LANDER —
 * facing × angle, e.g. Face-Up × trust. The tarot counterpart of tallyV1MainBySign:
 * palm identifies a lander by ad `sign`, tarot by which deck facing and question
 * angle the ad ran.
 *
 * ⚠ DIAGNOSTIC ONLY, exactly as per-sign is — the pooled tallyV1Main row decides the
 * test. With four landers the best-looking one shows a large lift by chance, and each
 * is only a fraction of the pre-registered N.
 *
 * Returns [] for any test whose exposures carry no facing (i.e. every non-tarot
 * test), so the caller simply omits the block.
 */
export async function tallyV1MainByTarotLander(
  opts: V1MainTallyOptions,
): Promise<TallyByTarotLanderRow[]> {
  const result = await db.execute(sql`
    SELECT e.context->>'facing'                                                  AS facing,
           e.context->>'angle'                                                   AS angle,
           e.variant                                                             AS variant,
           count(*)                                                              AS viewers,
           count(*) FILTER (WHERE ${V1_IN_TEST_PURCHASE})                        AS buyers,
           COALESCE(sum(c.main_purchase_amount + COALESCE(c.bump_amount_cents, 0)) FILTER (WHERE ${V1_IN_TEST_PURCHASE}), 0) AS revenue_cents
    FROM experiment_exposures e
    LEFT JOIN conversations c ON c.id = e.context->>'conversationId'
    WHERE e.experiment_key = ${opts.key}
      AND e.created_at >= ${opts.startISO}
      AND e.context->>'facing' IS NOT NULL
    GROUP BY 1, 2, 3;
  `);

  const controlKey = opts.controlKey ?? 'A';
  const treatmentKey = opts.treatmentKey ?? 'B';
  const all = result.rows as Record<string, unknown>[];

  const landers = Array.from(
    new Set(all.map((r) => `${String(r.facing)}|${String(r.angle)}`)),
  ).sort();
  return landers.map((lander) => {
    const [facing, angle] = lander.split('|');
    const forLander = all.filter((r) => `${String(r.facing)}|${String(r.angle)}` === lander);
    const { rows } = assembleRows(forLander, controlKey, treatmentKey);
    const stats = finalizeStats(rows, controlKey, treatmentKey);
    return { facing, angle, rows: stats.rows, significance: stats.significance };
  });
}

// ── VISITOR-KEYED v1_main_funnel (the /fb-tarot version test) ────────────────
//
// Same outcome as tallyV1Main — did an exposed subject buy the V1 main offer after
// being exposed — but reached by a different route, because this test's subject is
// an anonymous VISITOR COOKIE assigned at the start of the chat, not a hashed email
// assigned at lead capture. Its exposures therefore carry no `conversationId` (no
// conversation row existed yet), so the join runs the other way: through
// conversations.ab_visitor_id, stamped at lead capture.
//
// 🔴 WHY A LATERAL AND NOT A PLAIN LEFT JOIN. One visitor can produce SEVERAL
// conversations — she comes back days later, or uses a second email. A plain join
// would emit one row per conversation and count that visitor as multiple viewers
// AND multiple buyers, inflating whichever arm happens to hold the repeat visitors.
// On this funnel that is not a hypothetical: repeat visitors are ~23% of sessions
// but ~57% of main buys. The lateral collapses every visitor to exactly ONE row —
// counted once in the denominator, once as a buyer — while still summing ALL their
// in-test revenue, so a genuine second purchase is not thrown away either.
//
// The in-test purchase definition is identical to V1_IN_TEST_PURCHASE and carries
// the same reasoning (see the block comment there): `main_paid_at >= e.created_at`
// excludes both purchases that PREDATE the exposure and abandoned carts, the pair
// of failure modes that reversed the order-bump result in 2026-08.
const V1_VISITOR_PURCHASES = sql`
  LEFT JOIN LATERAL (
    SELECT count(*)                                                        AS purchases,
           COALESCE(sum(c.main_purchase_amount + COALESCE(c.bump_amount_cents, 0)), 0) AS revenue
    FROM conversations c
    WHERE c.ab_visitor_id = e.subject_id
      AND c.main_paid_at IS NOT NULL
      AND c.main_paid_at >= e.created_at
  ) p ON true`;

/**
 * Pooled B-vs-C results for a visitor-keyed V1 test. Denominator = everyone who hit
 * an enrolled LANDER (not everyone who left an email), which is the whole point:
 * the two arms differ before the email step.
 */
export async function tallyV1MainByVisitor(opts: V1MainTallyOptions): Promise<TallyResult> {
  const result = await db.execute(sql`
    SELECT e.variant                                        AS variant,
           count(*)                                         AS viewers,
           count(*) FILTER (WHERE p.purchases > 0)          AS buyers,
           COALESCE(sum(p.revenue), 0)                      AS revenue_cents
    FROM experiment_exposures e
    ${V1_VISITOR_PURCHASES}
    WHERE e.experiment_key = ${opts.key}
      AND e.created_at >= ${opts.startISO}
    GROUP BY e.variant;
  `);

  const controlKey = opts.controlKey ?? 'A';
  const treatmentKey = opts.treatmentKey ?? 'B';
  const { rows } = assembleRows(result.rows as Record<string, unknown>[], controlKey, treatmentKey);
  return finalizeStats(rows, controlKey, treatmentKey);
}

export interface TallyByHookRow {
  hook: string;
  deck: string;
  rows: TallyVariantRow[];
  significance?: TallyResult['significance'];
}

/**
 * Per-AD-URL breakdown of a visitor-keyed test — B vs C for each (hook, deck) pair
 * in scope.landers, from the hook/deck recorded on the exposure at lander time.
 *
 * 🔴 THIS IS THE HONEST READ WHEN LANDERS ARE ADDED MID-FLIGHT, and they are meant
 * to be: the whole point of scope.landers being editable on a running test is that
 * new hooks join later. A lander added in week 3 has three weeks less exposure than
 * the original four but lands in the same POOLED row, so the pooled headline
 * silently becomes a blend of cohorts with different runtimes. These per-lander rows
 * do not have that problem.
 *
 * ⚠️ Diagnostic, not a decision metric — same multiple-comparisons trap as
 * tallyV1MainBySign. With enough landers one of them will look significant by
 * chance. Judge the test on the pooled row (or on a lander pre-registered in
 * advance), never on the best-looking row after the fact.
 */
export async function tallyV1MainByTarotHook(opts: V1MainTallyOptions): Promise<TallyByHookRow[]> {
  const result = await db.execute(sql`
    -- An exposure with no hook/deck cannot be attributed to a lander. It is labelled
    -- rather than dropped, so these rows always sum to the pooled total and a gap in
    -- attribution shows up as a visible '(unrecorded)' row instead of quietly
    -- shrinking the table. Same invariant as tallyV1MainBySign.
    SELECT COALESCE(e.context->>'hook', '(unrecorded)')     AS hook,
           COALESCE(e.context->>'deck', '(unrecorded)')     AS deck,
           e.variant                                        AS variant,
           count(*)                                         AS viewers,
           count(*) FILTER (WHERE p.purchases > 0)          AS buyers,
           COALESCE(sum(p.revenue), 0)                      AS revenue_cents
    FROM experiment_exposures e
    ${V1_VISITOR_PURCHASES}
    WHERE e.experiment_key = ${opts.key}
      AND e.created_at >= ${opts.startISO}
    GROUP BY 1, 2, 3;
  `);

  const controlKey = opts.controlKey ?? 'A';
  const treatmentKey = opts.treatmentKey ?? 'B';
  const all = result.rows as Record<string, unknown>[];

  const landers = Array.from(
    new Set(all.map((r) => `${String(r.hook)}|${String(r.deck)}`)),
  ).sort();
  return landers.map((lander) => {
    const [hook, deck] = lander.split('|');
    const forLander = all.filter((r) => `${String(r.hook)}|${String(r.deck)}` === lander);
    const { rows } = assembleRows(forLander, controlKey, treatmentKey);
    const stats = finalizeStats(rows, controlKey, treatmentKey);
    return { hook, deck, rows: stats.rows, significance: stats.significance };
  });
}

export interface BumpTakeRateRow {
  variant: string;
  offered: number;         // saw the offer AND reached checkout (the denominator)
  saidYes: number;         // clicked [Yes, double it] — intent, NOT money
  offeredAndPaid: number;  // of those offered, who went on to actually pay
  paidWithBump: number;    // paid AND the bump was on the order — this is the money
  bumpRevenueUsd: number;
}

/**
 * Order-bump take rate per arm — "of the buyers who saw the $12.77 offer, how many
 * bought it?". The question the pooled A/B table cannot answer, because there a
 * bump order and a plain order are both just one buyer.
 *
 * TWO RATES, deliberately, because bump_offered/bump_purchased are written when the
 * Stripe SESSION is created (routes.ts ~862) — BEFORE payment:
 *   saidYes / offered              = INTENT. Includes carts that were never paid.
 *   paidWithBump / offeredAndPaid  = MONEY. The one to quote.
 * Reporting only intent would have counted an abandoned $57.77 cart as bump revenue
 * on 2026-08-06; reporting only money hides how many accept then drop at Stripe.
 *
 * `paid` reuses V1_IN_TEST_PURCHASE so this can never drift from the headline table.
 *
 * ⚠ DENOMINATOR: `offered` is only written once she reaches /api/checkout, so a
 * visitor who saw the offer turn and abandoned the page entirely is NOT in it —
 * take rate therefore reads slightly HIGH. Those visitors DO count in the pooled
 * table, which is what decides the test. The UI states this.
 *
 * Returns [] when no arm has ever been offered a bump, so every non-bump experiment
 * simply omits the block.
 */
export async function tallyV1BumpTakeRate(opts: V1MainTallyOptions): Promise<BumpTakeRateRow[]> {
  const result = await db.execute(sql`
    SELECT e.variant                                                             AS variant,
           count(*) FILTER (WHERE c.bump_offered)                                AS offered,
           count(*) FILTER (WHERE c.bump_purchased)                              AS said_yes,
           count(*) FILTER (WHERE c.bump_offered AND ${V1_IN_TEST_PURCHASE})     AS offered_and_paid,
           count(*) FILTER (WHERE c.bump_purchased AND ${V1_IN_TEST_PURCHASE})   AS paid_with_bump,
           COALESCE(sum(c.bump_amount_cents)
                    FILTER (WHERE c.bump_purchased AND ${V1_IN_TEST_PURCHASE}), 0) AS bump_revenue_cents
    FROM experiment_exposures e
    JOIN conversations c ON c.id = e.context->>'conversationId'
    WHERE e.experiment_key = ${opts.key}
      AND e.created_at >= ${opts.startISO}
    GROUP BY e.variant;
  `);

  const rows = (result.rows as Record<string, unknown>[]).map((r) => ({
    variant: String(r.variant),
    offered: Number(r.offered) || 0,
    saidYes: Number(r.said_yes) || 0,
    offeredAndPaid: Number(r.offered_and_paid) || 0,
    paidWithBump: Number(r.paid_with_bump) || 0,
    bumpRevenueUsd: (Number(r.bump_revenue_cents) || 0) / 100,
  }));
  // Control arms legitimately read all-zero (they are never offered), which is worth
  // SHOWING — it evidences that no control buyer was charged a bump. But if NO arm
  // was ever offered one, this isn't a bump test and the block should not appear.
  return rows.some((r) => r.offered > 0) ? rows.sort((a, b) => a.variant.localeCompare(b.variant)) : [];
}

// ── fb-palm COMMITMENT GATE (UI-only A/B) ────────────────────────────────────
// The 3-checkbox commitment card that replaces the purchase button on the gated
// arm. Measured with `v1_main_funnel` (same tally as the V1 main price test:
// exposure log ⋈ conversations, confirmed main/downsell purchase + revenue), so
// it reports in /admin/experiments next to every other test — arms, lift, SRM,
// p-value and the targetN no-peeking gate.
//
// WHY THIS IS AN EXPERIMENT AND NOT A PRICE-POOL ARM (2026-07-28):
// a pool arm can only ever be drawn for an email that has NO stored variant yet
// (assignVariantIfMissing returns early once one is stored). On live fb-palm,
// returning visitors are 23% of sessions but 57% of main buys and convert 4.4x
// better (14.5% vs 3.3%) — and they ALL keep the incumbent control's variant id.
// A pool-based gate arm therefore compares "new visitors only" against "new
// visitors + every repeat buyer", which makes the gate look ~2x worse than
// neutral before it has shown a single checkbox. Bucketing on a hash of the
// email under a NEW experiment key re-splits the whole population, repeat
// visitors included, so both arms are drawn from the same mix.
//
// Assigning a returning visitor is safe here precisely because this test is
// UI-only: it never re-prices anyone. The price still comes from their stored
// conversations row, untouched.
export const PALM_GATE_EXPERIMENT_KEY = 'v1_palm_commitment_gate_2026';

/**
 * Should this lead see the commitment gate?
 *
 * Bucketed on the NORMALISED email (matches the exposure dedup on hashEmail).
 * `gate` is true only when the assigned arm's payload says so AND the arm is
 * `applied` — so a draft/paused/out-of-scope test yields the plain purchase
 * button for everyone, and deploying the code changes nothing until the
 * experiment is started. `enrolled` (running + in scope) tells the caller to log
 * the exposure — the denominator.
 *
 * No email (the fb-palm `?noemail=1` arm) ⇒ no subject ⇒ control, never enrolled.
 */
export async function resolvePalmGate(
  email: string | null | undefined,
  funnel?: string | null,
  sign?: string | null,
  key: string = PALM_GATE_EXPERIMENT_KEY, // overridable so tests never touch the live experiment
): Promise<{ gate: boolean; variant: string | null; enrolled: boolean }> {
  // Fixed-price markets (euro + new-currency) are in no gate test; also covers a chat
  // reopened from the emailed link.
  if (isFixedPriceLocale(requestLocale())) return { gate: false, variant: null, enrolled: false };
  const subject = typeof email === 'string' ? email.trim().toLowerCase() : null;
  const a = await assign(key, subject, { funnel: funnel ?? null, sign: sign ?? null });
  if (!a) return { gate: false, variant: null, enrolled: false };
  return {
    gate: a.applied && a.payload?.gate === true,
    variant: a.variant,
    enrolled: a.enrolled,
  };
}

// ── V1 ORDER BUMP ("double reading") — UI-only A/B ───────────────────────────
// One extra chat turn wedged between the buy CTA and the Stripe redirect,
// offering a second reading on a paired topic for $12.77. Measured with
// `v1_main_funnel` (the same tally as the price test and the commitment gate),
// so it reports in /admin/experiments with arms, lift, SRM, p-value and the
// targetN no-peeking gate — plus the per-palm-sign and per-tarot-lander
// breakdowns, which come free from the exposure context (see priceVariant.ts).
//
// POOLED ACROSS FUNNELS, exactly like the commitment gate: scope.funnel is the
// ARRAY ['v1-palm','v1-tarot'], one test rather than a key per funnel. The
// pooled A-vs-B row is the decision metric; the per-lander tables are
// diagnostic only (multiple-comparisons trap — see tallyV1MainBySign).
//
// WHY AN EXPERIMENT AND NOT A PRICE-POOL ARM: same reasoning as the gate — a
// pool arm is only ever drawn for an email with no stored variant, so every
// returning visitor (23% of palm sessions but 57% of main buys) would keep the
// incumbent control id and the bump arm would be measured against a control
// inflated with all of them. Bucketing on the email hash re-splits the whole
// population instead.
//
// Assigning a returning visitor is safe because this test never re-prices the
// MAIN offer — it only decides whether an EXTRA line item is offered. Their
// stored main price is returned untouched.
// Env-overridable so the copy test's cutover is a config flip + restart rather
// than a deploy — and so rollback is the same. Unset ⇒ 'v1_order_bump_2026',
// byte-identical to before. See resolveBumpExperimentKey for why this must never
// be hardcoded ahead of the new experiment being started.
export const V1_BUMP_EXPERIMENT_KEY = resolveBumpExperimentKey(
  process.env.V1_BUMP_EXPERIMENT_KEY,
);

// /fb runs its OWN bump test (Joel, 2026-10-13): plain $35 vs $35 + bump, 50/50.
// It cannot ride on V1_BUMP_EXPERIMENT_KEY — that test is `done` and serves its
// winner (bump for everyone) to palm/tarot/read, so adding v1-fb to its scope would
// give every /fb buyer the bump with no control arm. A separate key keeps the two
// apart: palm/tarot/read resolve exactly as before, and /fb resolves nothing until
// this row is started (no row / draft ⇒ bump:false ⇒ today's checkout).
export const V1_FB_BUMP_EXPERIMENT_KEY = 'v1_fb_order_bump_2026';

/** Which bump experiment governs this funnel. Only /fb has its own. */
export function v1BumpKeyFor(funnel?: string | null): string {
  return funnel === 'v1-fb' ? V1_FB_BUMP_EXPERIMENT_KEY : V1_BUMP_EXPERIMENT_KEY;
}

/**
 * Should this lead be OFFERED the order bump?
 *
 * Bucketed on the NORMALISED email (matches the exposure dedup on hashEmail).
 * `bump` is true only when the assigned arm's payload says so AND the arm is
 * `applied` — so a draft/paused/out-of-scope test yields today's behaviour for
 * everyone (straight from CTA to Stripe, no extra turn), and deploying the code
 * changes nothing until the experiment is started. `enrolled` (running + in
 * scope) tells the caller to log the exposure — the denominator.
 *
 * No email (the `?noemail=1` arm) ⇒ no subject ⇒ control, never enrolled. That
 * arm also can't be charged a bump: /api/checkout re-resolves this server-side.
 */
export async function resolveV1Bump(
  email: string | null | undefined,
  funnel?: string | null,
  sign?: string | null,
  key: string = v1BumpKeyFor(funnel), // overridable so tests never touch the live experiment
): Promise<{ bump: boolean; variant: string | null; enrolled: boolean; copy: BumpCopyVariant }> {
  // French and Spanish /fb never carry a bump, whatever the /fb test says (Lewis 2026-12-16).
  if (funnel === 'v1-fb' && requestLocale() !== 'en') {
    return { bump: false, variant: null, enrolled: false, copy: 'control' };
  }
  const subject = typeof email === 'string' ? email.trim().toLowerCase() : null;

  // ── QA OVERRIDE (tester-only live test) ──────────────────────────────────────
  // Emails listed in V1_BUMP_QA_EMAILS see + can buy the bump on ANY environment,
  // even while the experiment is `draft` — so a real end-to-end LIVE test (live
  // Stripe + the live n8n fulfilment) can run WITHOUT starting the experiment, i.e.
  // every real buyer stays control/dark. `enrolled: false` keeps these QA purchases
  // OUT of the experiment_exposures tally (priceVariant.ts only logs when enrolled).
  // UNSET/empty var ⇒ no override, byte-identical to before — the prod-safe default.
  const qaEmails = (process.env.V1_BUMP_QA_EMAILS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (subject && qaEmails.includes(subject)) {
    // Which COPY arm the tester sees. Without this a QA run could only ever
    // eyeball control, so the two new arms would reach live traffic having never
    // been looked at on a real checkout. Unset ⇒ control, i.e. today's copy.
    const qaCopy = (process.env.V1_BUMP_QA_COPY ?? '').trim();
    return {
      bump: true,
      variant: 'B',
      enrolled: false,
      copy: isBumpCopyVariant(qaCopy) ? qaCopy : 'control',
    };
  }

  const a = await assign(key, subject, { funnel: funnel ?? null, sign: sign ?? null });
  if (!a) return { bump: false, variant: null, enrolled: false, copy: 'control' };
  return {
    bump: a.applied && a.payload?.bump === true,
    variant: a.variant,
    enrolled: a.enrolled,
    // Read from the payload's `copy` key, NOT from `a.variant` — see
    // bumpCopyFromPayload. An un-seeded payload resolves to control, so merging
    // this changes nothing until an arm is deliberately configured.
    copy: bumpCopyFromPayload(a.payload),
  };
}

// ── V1 DOWNSELL BUMP PRICE — $12.77 vs $9.77 on the $25 path ─────────────────
// The downsell carried NO bump at all until 2026-08-17, on the reasoning that it
// "is already the cheaper branch". Fair: she reaches it by saying $35 was too much,
// and a third ask is how the sliding-scale arm died in July. It is offered now at a
// PROPORTIONAL price rather than the same absolute one — $12.77 is 36.5% of a $35
// order but 51.1% of a $25 one, and $9.77 restores near-parity at 39.1%.
//
// 🔴 THIS TEST CANNOT REACH SIGNIFICANCE, BY DESIGN. ~60 downsell buyers a month
// against the ~590 offers the breakeven lift needs is roughly 10 months. It stops on
// a DATE (2026-11-17), takes the higher revenue per downsell buyer, and ships it.
// That is defensible only because the whole item is worth ~$130/month, so a wrong
// call costs ~$65/month — cheaper than seven further months of indecision. Do NOT
// extend it when it is not significant at the stop date; it never will be.
//
// Spec: docs/superpowers/specs/2026-08-16-v1-downsell-bump.md
export const V1_DOWNSELL_BUMP_PRICE_KEY = 'v1_downsell_bump_price_2026';

/**
 * What the DOWNSELL bump costs for this lead, in cents — plus the arm it came from.
 *
 * `cents` is the RAW payload value; the caller passes it through `resolveBumpCents`,
 * which validates against the closed set {1277, 977} before it can reach a Stripe
 * line. A draft/paused/absent experiment yields `cents: null` ⇒ the tier default
 * ($9.77), so starting the test is what splits the price, not deploying this.
 *
 * `variant` + `enrolled` exist for ONE reason: the exposure row. This test shipped
 * with no exposure logging at all — every other V1 test writes one — so the
 * dashboard had no denominator and its results table counted nothing. The caller
 * logs the exposure AT THE OFFER rather than at lead capture; see the call site in
 * /api/checkout for why that denominator is the honest one.
 *
 * 🔴 CALLED FROM TWO PLACES, AND THEY MUST AGREE. Lead capture resolves it to send
 * the CARD its price; /api/checkout re-resolves it to price the STRIPE LINE. Both
 * pass the same subject (the trimmed, lowercased email) and the same funnel, so the
 * same arm comes back — which is the whole point, since a disagreement between them
 * is a woman shown $9.77 and charged $12.77. The one window where they can differ is
 * a WEIGHT EDIT landing between her offer and her click; this test carries no
 * scope.freezeAssignment (deliberately — see the creation SQL), so do not re-weight
 * it while it runs.
 */
export async function resolveV1DownsellBumpPrice(
  email: string | null | undefined,
  funnel?: string | null,
  key: string = V1_DOWNSELL_BUMP_PRICE_KEY, // overridable so tests never touch the live experiment
): Promise<{ cents: number | null; variant: string | null; enrolled: boolean }> {
  // Fixed-price markets pay their table's downsell bump, never the US price test.
  if (isFixedPriceLocale(requestLocale())) return { cents: null, variant: null, enrolled: false };
  const subject = typeof email === 'string' ? email.trim().toLowerCase() : null;
  if (!subject) return { cents: null, variant: null, enrolled: false };
  const a = await assign(key, subject, { funnel: funnel ?? null });
  if (!a) return { cents: null, variant: null, enrolled: false };
  const cents = (a.payload as { bumpCents?: unknown } | null)?.bumpCents;
  return {
    // `applied` gates the PRICE exactly as before: a draft or out-of-scope arm must
    // never reach a Stripe line, so it still falls back to the tier default.
    cents: a.applied && typeof cents === 'number' ? cents : null,
    variant: a.variant,
    enrolled: a.enrolled,
  };
}

// ── V1 CLOSE DEPTH — 140 words vs ~430 at the pitch ──────────────────────────
// The V1 close is 8 hardcoded messages, ~140 words. Against a standard close
// checklist five of seven slots are empty: no mechanism, no price justification,
// one line of proof, no objection pre-handling. Arm B fills all five.
//
// WHY: 47–52% of non-buyers stop at PITCH — 2,942 women a month reach the offer
// and never click. It is the single biggest in-funnel leak. HYPOTHESIS, not a
// proven fix: buyers and non-buyers show the SAME 80:20 reading:offer ratio
// today, so the data says the offer is thin and the leak sits where a thin offer
// would hurt — it does not say a thicker close converts better.
//
// COPY-ONLY, in the strongest sense: this arm changes which chat bubbles are
// sent at the pitch and nothing else. No price, no line item, no CTA, no server
// prompt. That is why it is safe to resolve it for returning visitors too (see
// priceVariant.ts) and why a draft/paused test is byte-identical to today.
//
// SCOPED TO v1-tarot. Root V1 is ~10 pitch-arrivals/day at 4.4% against tarot's
// ~180 at 9.6% — including it would add ~5% sample while mixing two baselines.
// Palm has no traffic (spend deliberately cut).
export const V1_CLOSE_DEPTH_EXPERIMENT_KEY = 'v1_close_depth_2026';

/**
 * Should this lead get the THICKENED close?
 *
 * Same shape as resolvePalmGate / resolveV1Bump: `deep` is true only when the
 * assigned arm's payload says so AND the arm is `applied`, so a draft / paused /
 * out-of-scope test yields today's close for everyone and deploying this code
 * changes nothing until the experiment is started. `enrolled` (running + in
 * scope) tells the caller to log the exposure — the denominator.
 *
 * 🔴 SUBJECT IS THE HASHED EMAIL, not the raw one (every other V1 email test
 * passes the raw address and hashes only at logExposure). It matters here because
 * this test sets `scope.freezeAssignment`, and the freeze looks the subject up in
 * `experiment_exposures.subject_id` — which stores the HASH. Passing the raw
 * email would make the lookup miss every time, so the freeze would silently
 * degrade to plain re-bucketing and a weight edit could move women who had
 * already seen the other close. Hashing here also means the bucket and the
 * exposure row are keyed by the same string, which is what the freeze assumes.
 *
 * No email ⇒ no subject ⇒ control, never enrolled.
 */
export async function resolveV1CloseDepth(
  email: string | null | undefined,
  funnel?: string | null,
  key: string = V1_CLOSE_DEPTH_EXPERIMENT_KEY, // overridable so tests never touch the live experiment
): Promise<{ deep: boolean; variant: string | null; enrolled: boolean }> {
  const subject = typeof email === 'string' && email.trim() ? hashEmail(email) : null;
  const a = await assign(key, subject, { funnel: funnel ?? null });
  if (!a) return { deep: false, variant: null, enrolled: false };
  return {
    deep: a.applied && a.payload?.close === 'deep',
    variant: a.variant,
    enrolled: a.enrolled,
  };
}

// ── /fb CHAT FLOW A vs B — interview vs reading ──────────────────────────────
// A (control) is today's /fb chat: seven questions after the email before the offer.
// B is the reading flow: a name reading (candle + name number) before the topic, then
// three reading steps that each TELL her something before asking, and a diagnosis that
// closes the candle-smoke loop, then today's pitch unchanged. Spec + copy:
// docs/superpowers/specs/2026-11-21-v1-fb-chat-flow-2026.md.
//
// 🔴 ASSIGNED AT CHAT START ON THE VISITOR COOKIE, like v1_tarot_version_bc_2026, and
// for the same reason: B changes the step right after her NAME, before any email
// exists. So the denominator is chats started, not leads, and the tally reaches the
// purchase through conversations.ab_visitor_id (tallyV1MainByVisitor).
//
// /fb ONLY (scope.funnel ['v1-fb']), and never a belief-lane visit: the caller does not
// ask for lane traffic, whose opener and deep-flow directive are their own.
export const V1_FB_CHAT_FLOW_EXPERIMENT_KEY = 'v1_fb_chat_flow_2026';

// France runs the SAME /fb chat-flow A/B as its OWN experiment (separate key, its
// own 20/80 weights) so the live English test is never read or re-weighted by French
// traffic (Joel, 2026-12-02). The client only lets fr-FR reach the server on /fb;
// the route selects the key with fbChatFlowKeyForLocale(requestLocale()).
export const V1_FB_CHAT_FLOW_FR_EXPERIMENT_KEY = 'v1_fb_chat_flow_fr_2026';


/**
 * Which chat flow should this /fb visitor get?
 *
 * `b` is true only when the assigned arm is applied AND its payload says
 * `{flow: 'b'}`, so a draft / paused / out-of-scope test, a missing cookie or a
 * malformed payload all yield today's flow — deploying this changes nothing until
 * the experiment is started. `enrolled` tells the caller to log the exposure.
 */
export async function resolveFbChatFlow(
  visitorId: string | null | undefined,
  key: string = V1_FB_CHAT_FLOW_EXPERIMENT_KEY, // overridable so tests never touch the live experiment
): Promise<{ b: boolean; variant: string | null; enrolled: boolean }> {
  const a = await assign(key, visitorId, { funnel: 'v1-fb' });
  if (!a) return { b: false, variant: null, enrolled: false };
  return { b: a.applied && a.payload?.flow === 'b', variant: a.variant, enrolled: a.enrolled };
}

// ── /fb CHAT OPENER (v1_fb_opener_2026) ─────────────────────────────────────────
// Joel 2026-12-09. Chat B won v1_fb_chat_flow_2026 and is rolled out as the declared
// winner; this test challenges B's OPENER, the lines right after her name. Arms
// (shared/fbOpener.ts): A 50% control = today's B (the candle bends and smokes),
// B 25% {"opener":"name"} (a second name came with hers), C 25% {"opener":"candles"}
// (red and green candles). Everything after the opener is B's chat; the opener only
// changes the topic lines, the someone-name reply, and the open loop the reading
// prompts carry and the diagnosis closes (server/lib/fbChatFlowPrompts.ts).
//
// Same terms as the chat-flow test: VISITOR-keyed, assigned at chat start in the same
// GET /api/fb/chat-flow call (before the greeting), tallied through
// conversations.ab_visitor_id. English, plain /fb only: the route asks only when the
// visitor got chat B, her locale is English and there is no belief lane.
export const V1_FB_OPENER_EXPERIMENT_KEY = 'v1_fb_opener_2026';

/** Is this /fb chat-flow request one the opener test may enrol? Pure. */
export function fbOpenerEligible(o: { flowB: boolean; locale: string; hasLane: boolean }): boolean {
  return o.flowB && o.locale === 'en' && !o.hasLane;
}

/**
 * Which opener should this /fb chat-B visitor get? `opener` is set only when the arm
 * is applied AND its payload is exactly a known opener, so a draft / paused test, a
 * missing cookie or a malformed payload all give today's B. `enrolled` tells the
 * caller to log the exposure.
 */
export async function resolveFbOpener(
  visitorId: string | null | undefined,
  key: string = V1_FB_OPENER_EXPERIMENT_KEY, // overridable so tests never touch the live experiment
): Promise<{ opener: FbOpener | null; variant: string | null; enrolled: boolean }> {
  const a = await assign(key, visitorId, { funnel: 'v1-fb' });
  if (!a) return { opener: null, variant: null, enrolled: false };
  return { opener: (a.applied && asFbOpener(a.payload?.opener)) || null, variant: a.variant, enrolled: a.enrolled };
}

// ── /fb CHAT FLOW, MEXICAN SPANISH (es-US) — its OWN test ────────────────────────
// Joel 2026-12-02: the Mexican Spanish /fb runs the same A (interview) vs B (reading)
// test, at 20/80. Lewis 2026-12-02: a SEPARATE key so Spanish never mixes into the
// English read (exposures are unique(experiment_key, subject_id)), no belief lanes
// (resolveLane is English-only), 80% B from the first day.
// Same cookie, same payloads ({} / {flow:'b'}), same tally (tallyV1MainByVisitor).
export const V1_FB_CHAT_FLOW_ES_EXPERIMENT_KEY = 'v1_fb_chat_flow_es_2026';

/**
 * The /fb chat-flow experiment key for a request's locale: France → its own key,
 * Mexican Spanish → its own key, every other locale → the live English key
 * (untouched). Pure; takes the locale string so it needs no locale-module import.
 */
export function fbChatFlowKeyForLocale(locale: string): string {
  if (locale === 'fr-FR') return V1_FB_CHAT_FLOW_FR_EXPERIMENT_KEY;
  if (locale === 'es-US') return V1_FB_CHAT_FLOW_ES_EXPERIMENT_KEY;
  return V1_FB_CHAT_FLOW_EXPERIMENT_KEY;
}

/**
 * Did this /fb buyer SEE the candle bend at her name, i.e. was her chat /fb chat B?
 * Read for one line of the Upsell 1 copy test (v1_fb_u1_copy_2026, arm B's RITUAL bubble
 * 2). The exposure row is the record of what she was shown: the client awaits
 * /api/fb/chat-flow, which logs the arm in the same call, before the greeting. With no row
 * at all, only a CONCLUDED chat-flow test rolled out to B means she saw it (that rollout
 * logs nothing). Everything else, including any read error, is false: the fallback line
 * ("on my altar") names nothing she missed.
 *
 * ⚠ Lane buyers never see the candle even in chat B (their opener replaces the name
 * reading), so the caller must rule lanes out first; the Upsell 1 test does.
 */
export async function fbChatFlowShowedCandle(
  visitorIds: string[],
  key: string = V1_FB_CHAT_FLOW_EXPERIMENT_KEY, // overridable so tests never touch the live experiment
): Promise<boolean> {
  const ids = visitorIds.filter((id) => typeof id === 'string' && id.length > 0);
  if (ids.length === 0) return false;
  try {
    const rows = await db
      .select({ variant: experimentExposures.variant })
      .from(experimentExposures)
      .where(and(eq(experimentExposures.experimentKey, key), inArray(experimentExposures.subjectId, ids)));
    if (rows.length > 0) {
      const exp = await getExperiment(key);
      return chatFlowVariantsShowCandle(rows.map((r) => r.variant), exp?.variants);
    }
    const rollout = await resolveFbChatFlow(ids[0], key);
    return rollout.b && !rollout.enrolled;
  } catch (err) {
    logger.warn('fb chat-flow candle lookup failed (using the altar line)', {
      error: (err as Error).message,
    });
    return false;
  }
}

/** Pure part of fbChatFlowShowedCandle: does any logged arm carry the `{flow:'b'}` payload? */
export function chatFlowVariantsShowCandle(
  loggedVariants: string[],
  configured: ExperimentVariant[] | null | undefined,
): boolean {
  const arms = Array.isArray(configured) ? configured : [];
  return loggedVariants.some((v) => arms.find((a) => a.key === v)?.payload?.flow === 'b');
}

// ── /fb UPSELL 1 COPY: today's script (A) vs "hook 6, the stone is a filter" (B) ──────
// A (control, `{}`) is today's V1_UPSELL1, byte for byte. B (`{copy:'filter'}`) is the
// new script, client/src/lib/upsellCopy/fbU1Filter.ts. Copy only: same price, same charge,
// same chain of stages, same stone photo. Spec:
// docs/superpowers/specs/2026-11-27-v1-fb-u1-copy-2026.md.
//
// WHO IS IN is read off HER ORDER ROW, never the client (fbU1CopyIneligible in
// server/lib/fbU1Copy.ts): /fb (price_variant carries `_fb`), no belief lane, an Upsell 1
// price of exactly $47 (conversations.upsell1_amount_cents = 4700, so only u1_price_2026's
// $47 arm while that test runs, and everyone once it rolls out $47), and a known topic.
//
// SUBJECT is the normalised email, exactly as u1_price_2026: bucketed on
// email.trim().toLowerCase(), exposure keyed on hashEmail(email) with the conversationId in
// the context, so tallyUpsell1 (conversion 'upsell1_funnel') reads it unchanged.
//
// ASSIGNED + LOGGED in one call when the Upsell 1 chat starts (GET /api/fb/u1-copy), before
// the first bubble. Every failure path answers A.
export const V1_FB_U1_COPY_EXPERIMENT_KEY = 'v1_fb_u1_copy_2026';

/** Pure part of resolveFbU1Copy: an assignment → the arm. Only an applied `{copy:'filter'}` is B. */
export function fbU1CopyArm(
  a: Assignment | null | undefined,
): { filter: boolean; variant: string | null; enrolled: boolean } {
  if (!a) return { filter: false, variant: null, enrolled: false };
  return { filter: a.applied && a.payload?.copy === 'filter', variant: a.variant, enrolled: a.enrolled };
}

/**
 * Which Upsell 1 script does this /fb buyer get? `filter` is true only when the assigned
 * arm is applied AND its payload says `{copy:'filter'}`, so a draft / paused test, a
 * missing email or a malformed payload all give today's copy. `enrolled` tells the caller
 * to log the exposure. Eligibility (/fb, no lane, $47, topic) is the caller's job.
 */
export async function resolveFbU1Copy(
  email: string | null | undefined,
  key: string = V1_FB_U1_COPY_EXPERIMENT_KEY, // overridable so tests never touch the live experiment
): Promise<{ filter: boolean; variant: string | null; enrolled: boolean }> {
  const subject = typeof email === 'string' && email.trim() ? email.trim().toLowerCase() : null;
  return fbU1CopyArm(await assign(key, subject, { funnel: 'v1-fb' }));
}

// ── /fb UPSELL 2 COPY: today's script (A) vs "hook M, the magnet" (B) ─────────────────
// A (control, `{}`) is today's V1_UPSELL2, byte for byte. B (`{copy:'magnet'}`) is the new
// script, client/src/lib/upsellCopy/fbU2Magnet.ts, plus its own pair of AI prompts
// (buildManifestRevealMagnetPrompt / buildManifestPersonalizeMagnetPrompt). Same price
// ($47 / $30 downsell), same charge, same chain of stages, same bracelet photo. Spec:
// docs/superpowers/specs/2026-11-27-v1-fb-u2-copy-2026.md.
//
// WHO IS IN is read off HER ORDER ROW, never the client (fbU2CopyIneligible in
// server/lib/fbU2Copy.ts): /fb (price_variant carries `_fb`), no belief lane, a known topic.
// Both paths (A bought Upsell 1, B declined it) and both /fb chat-flow arms.
//
// SUBJECT is the normalised email, exactly as v1_fb_u1_copy_2026: bucketed on
// email.trim().toLowerCase(), exposure keyed on hashEmail(email) with the conversationId,
// the path, the topic and the candle flag in the context, so tallyUpsell2 (conversion
// 'upsell2_funnel') can join and split it.
//
// ASSIGNED + LOGGED in one call when the Upsell 2 chat starts (GET /api/fb/u2-copy), before
// the first bubble. Every failure path answers A.
export const V1_FB_U2_COPY_EXPERIMENT_KEY = 'v1_fb_u2_copy_2026';

/** Pure part of resolveFbU2Copy: an assignment → the arm. Only an applied `{copy:'magnet'}` is B. */
export function fbU2CopyArm(
  a: Assignment | null | undefined,
): { magnet: boolean; variant: string | null; enrolled: boolean } {
  if (!a) return { magnet: false, variant: null, enrolled: false };
  return { magnet: a.applied && a.payload?.copy === 'magnet', variant: a.variant, enrolled: a.enrolled };
}

/**
 * Which Upsell 2 script does this /fb buyer get? `magnet` is true only when the assigned
 * arm is applied AND its payload says `{copy:'magnet'}`, so a draft / paused test, a
 * missing email or a malformed payload all give today's copy. `enrolled` tells the caller
 * to log the exposure. Eligibility (/fb, no lane, topic) is the caller's job.
 */
export async function resolveFbU2Copy(
  email: string | null | undefined,
  key: string = V1_FB_U2_COPY_EXPERIMENT_KEY, // overridable so tests never touch the live experiment
): Promise<{ magnet: boolean; variant: string | null; enrolled: boolean }> {
  const subject = typeof email === 'string' && email.trim() ? email.trim().toLowerCase() : null;
  return fbU2CopyArm(await assign(key, subject, { funnel: 'v1-fb' }));
}

// ── /fb UPSELL 2 STONE: today's bracelet (A) vs crackle quartz (B) vs rose quartz (C) ──
// A (control, `{}`, 50%) is today's eight-stone Manifestation Bracelet and V1_UPSELL2, byte
// for byte. B (`{"bracelet":"crackle"}`, 25%) and C (`{"bracelet":"rose"}`, 25%) each sell a
// DIFFERENT bracelet: client/src/lib/upsellCopy/fbU2Crackle.ts / fbU2Rose.ts, their own AI
// prompts, and the charge, shipper and emails all carry `bracelet` (shared/u2Bracelets.ts).
// Same price ($47 / $30 downsell) in every arm. Brief: docs/dev-brief-2026-12-07-u2-stone-test.md.
//
// WHO IS IN: exactly the magnet test's buyers (fbU2CopyIneligible, read off her order row).
// SUBJECT: the normalised email, exposure keyed on hashEmail(email) with conversationId, path,
// topic, candle and bracelet in the context, so tallyUpsell2 reads it unchanged.
// ASSIGNED + LOGGED in one call when the Upsell 2 chat starts (GET /api/fb/u2-stone), before
// the first bubble. Every failure path answers manifestation (A). pickVariant handles 50/25/25.
//
// ⛔ The page asks this test OR the copy test, never both. Joel ends v1_fb_u2_copy_2026 first.
export const V1_FB_U2_STONE_EXPERIMENT_KEY = 'v1_fb_u2_stone_2026';

/**
 * Pure part of resolveFbU2Stone: an assignment → the arm. A stone only when the arm is applied
 * AND its payload is exactly `{"bracelet":"crackle"}` or `{"bracelet":"rose"}` (no other key).
 * Anything else (draft, paused, A's `{}`, a malformed or extra-keyed payload) is manifestation.
 */
export function fbU2StoneArm(
  a: Assignment | null | undefined,
): { stone: 'crackle' | 'rose' | null; variant: string | null; enrolled: boolean } {
  if (!a) return { stone: null, variant: null, enrolled: false };
  const p = a.payload as Record<string, unknown> | null | undefined;
  const exact =
    !!p && typeof p === 'object' && !Array.isArray(p) && Object.keys(p).length === 1 &&
    (p.bracelet === 'crackle' || p.bracelet === 'rose');
  return {
    stone: a.applied && exact ? (p!.bracelet as 'crackle' | 'rose') : null,
    variant: a.variant,
    enrolled: a.enrolled,
  };
}

/**
 * Which bracelet does this /fb buyer's Upsell 2 sell? `stone` is set only for an applied arm
 * with an exact stone payload. `enrolled` tells the caller to log the exposure. Eligibility
 * (/fb, no lane, topic) is the caller's job.
 */
export async function resolveFbU2Stone(
  email: string | null | undefined,
  key: string = V1_FB_U2_STONE_EXPERIMENT_KEY, // overridable so tests never touch the live experiment
): Promise<{ stone: 'crackle' | 'rose' | null; variant: string | null; enrolled: boolean }> {
  const subject = typeof email === 'string' && email.trim() ? email.trim().toLowerCase() : null;
  return fbU2StoneArm(await assign(key, subject, { funnel: 'v1-fb' }));
}

// ── HOME (base V1) CHAT FLOW A vs B — interview vs reading ────────────────────
// The same reading as /fb, run as its OWN test on the base V1 funnel (the "/" / "/chat"
// storefront, no URL prefix). Arm A is today's home chat; arm B reuses /fb's reading
// VERBATIM — the candle + name-number opener, the fbB1/2/3 reading steps and the
// diagnosis are all funnel-agnostic (they fork purely on userData.chatFlow === 'b'), so
// B needs no new copy. The opening greeting is identical in both arms and untouched.
// Spec: docs/superpowers/specs/2026-11-24-v1-home-chat-flow-2026.md.
//
// 🔴 SEPARATE KEY from /fb, so the two tests never share an exposure row and read
// independently (exposures are unique(experiment_key, subject_id)). Assigned at chat
// start on the SAME ab_vid visitor cookie as /fb, and for the same reason — B changes the
// step right after her NAME, before any email exists — so the denominator is chats
// started, not leads, and the tally reaches the purchase through conversations.ab_visitor_id
// (tallyV1MainByVisitor).
//
// Base V1 ONLY (scope.funnel ['v1-home']). The base funnel has no FunnelParam of its own
// (currentFunnel() is undefined for it), so the server tags the context with 'v1-home' — a
// label used ONLY by this experiment's scope, never a Stripe/AWeber funnel id. The client
// gates the call on getPostHogFunnel() === 'v1', so /fb2 and /gdn (their own PostHog names)
// never reach here.
export const V1_HOME_CHAT_FLOW_EXPERIMENT_KEY = 'v1_home_chat_flow_2026';

/** The funnel label this experiment scopes to. Not a FunnelParam — scope-only. */
export const V1_HOME_FUNNEL_SCOPE = 'v1-home';

/**
 * Which chat flow should this home (base V1) visitor get? Mirrors resolveFbChatFlow:
 * `b` is true only when the assigned arm is applied AND its payload says `{flow: 'b'}`,
 * so a draft / paused / out-of-scope test, a missing cookie or a malformed payload all
 * yield today's flow — deploying this changes nothing until the experiment is started.
 * `enrolled` tells the caller to log the exposure.
 */
export async function resolveHomeChatFlow(
  visitorId: string | null | undefined,
  key: string = V1_HOME_CHAT_FLOW_EXPERIMENT_KEY, // overridable so tests never touch the live experiment
): Promise<{ b: boolean; variant: string | null; enrolled: boolean }> {
  const a = await assign(key, visitorId, { funnel: V1_HOME_FUNNEL_SCOPE });
  if (!a) return { b: false, variant: null, enrolled: false };
  return { b: a.applied && a.payload?.flow === 'b', variant: a.variant, enrolled: a.enrolled };
}

// ── /fb-tarot VERSION B vs C — which OPENER she gets ─────────────────────────
// Version B ("smart template"): the full pre-written read is delivered as chat
// messages, then straight to name capture. Deterministic, no model call.
// Version C ("LLM"): the card line + one open question, then HER answer is read
// by Claude. Version C is the incumbent — every tarot lander since `reunion`
// ships C-only — so C is the CONTROL arm and must stay variants[0].
//
// 🔴 ASSIGNED AT THE START OF THE CHAT, NOT AT LEAD CAPTURE. This is the one V1
// test that cannot bucket on the email hash the way the price test, commitment gate
// and order bump all do: it changes the FIRST message of the chat, so it has to be
// decided before an email exists. Subject is the anonymous `ab_vid` visitor cookie
// instead, and conversations.ab_visitor_id carries that id forward so the tally can
// still reach the purchase (see tallyV1MainByVisitor).
//
// Consequence worth knowing when reading the results: the denominator is everyone
// who REACHED THE CHAT, not everyone who left an email — deliberately, because B and
// C differ before the email step, so an email-time denominator would hide exactly
// the effect being measured. It is NOT comparable arm-for-arm with the gate/bump
// numbers, which count leads.
//
// Chat arrival rather than lander view is also the tighter measurement: the lander is
// IDENTICAL in both arms (B and C both skip the reveal card and hand straight to
// chat), so anyone who bounces before the chat is pure noise that would sit in both
// denominators. The first thing that actually differs is the opener.
//
// SCOPED PER AD URL via scope.landers — an explicit list of (hook, deck) pairs
// rather than a funnel-wide enrolment, because only four of the thirteen live
// tarot hooks are in this test.
export const V1_TAROT_VERSION_EXPERIMENT_KEY = 'v1_tarot_version_bc_2026';

/** The three tarot lander versions. Only 'b' and 'c' are ever A/B tested. */
export type TarotVersion = 'a' | 'b' | 'c';

/**
 * Which opener should this visitor get?
 *
 * `fallbackVersion` is what the URL alone would have served (path `/b` → b, `/c` →
 * c, else a). It is returned UNCHANGED whenever the experiment does not apply —
 * draft, paused, out of scope, no visitor id, or a malformed arm payload — so
 * deploying this code changes nothing at all until the experiment is started.
 *
 * 🔴 VERSION A IS NEVER ENROLLED. `/fb-tarot` (no path suffix) shows the reveal on
 * the LANDER before the chat, which is a different experience from both arms of
 * this test; flipping such a visitor into b or c would silently change a lander
 * that is not under test. An 'a' fallback returns immediately, before assignment.
 *
 * `enrolled` (running + in scope) tells the caller to log the exposure — the
 * denominator. No visitor id ⇒ no subject ⇒ fallback, never enrolled.
 */
export async function resolveTarotVersion(
  visitorId: string | null | undefined,
  fallbackVersion: TarotVersion,
  hook?: string | null,
  deck?: string | null,
  key: string = V1_TAROT_VERSION_EXPERIMENT_KEY, // overridable so tests never touch the live experiment
): Promise<{ version: TarotVersion; variant: string | null; enrolled: boolean; applied: boolean }> {
  const notEnrolled = { version: fallbackVersion, variant: null, enrolled: false, applied: false };
  if (fallbackVersion === 'a') return notEnrolled;

  // ── /c IS A PROMISE, AND THIS IS WHAT KEEPS IT ────────────────────────
  // A hook on TAROT_C_EXEMPT_HOOKS reaches the /c bridge instead of being 302'd to /b
  // (server/lib/tarotRedirect.ts). That exemption only decides which PAGE she lands on;
  // without this check the version test can still overrule the URL once she is there,
  // and a paid /c ad shows B's pre-written read instead of the interactive opener.
  //
  // 🔴 THIS IS A NO-OP FOR 46 OF THE 47 EXEMPT HOOKS, BY CONSTRUCTION — that is the
  // whole reason it is safe. v1_tarot_version_bc_2026 scopes to four landers
  // (cards-will-commit, cards-return, cards-who-he-is, cards-feels — LIVE scope re-read
  // against prod 2026-09-07, still exactly those four), and only cards-will-commit is
  // exempt. For every other exempt hook matchesLanderScope already returns false,
  // assign() already hands back the control arm with applied:false, and the code below
  // already returns the URL's own version. This early return gives the identical answer,
  // minus a DB round-trip.
  //
  // The one hook it changes is cards-will-commit: that test is done with winner B, and a
  // concluded test's winner is applied BEFORE the URL is consulted, so it served B on a
  // /c URL from 2026-09-04 until today.
  //
  // enrolled:false loses no data. The version test is CONCLUDED — it enrols nobody, so no
  // exposure was written for these hooks before this change either, and
  // /api/tarot/version only calls logExposure when enrolled is true.
  //
  // ⚠️ Keep this AFTER the fallbackVersion === 'a' guard: A is a third experience shown
  // on the lander, and is never something a /c URL asks for.
  if (fallbackVersion === 'c' && hook && TAROT_C_EXEMPT_HOOKS.has(hook.trim().toLowerCase())) {
    return { version: 'c', variant: null, enrolled: false, applied: false };
  }

  const subject = typeof visitorId === 'string' && visitorId.trim() ? visitorId.trim() : null;
  const a = await assign(key, subject, {
    funnel: 'v1-tarot',
    hook: hook ?? null,
    deck: deck ?? null,
  });
  if (!a) return notEnrolled;

  // Only 'b'/'c' are meaningful arm payloads. Anything else (a typo'd payload, an
  // arm carrying 'a') falls back rather than serving a version nobody configured —
  // same defensive shape as resolveV1Price refusing a half-present price.
  const assigned = a.payload?.version;
  const version: TarotVersion | null = assigned === 'b' || assigned === 'c' ? assigned : null;
  if (!a.applied || !version) {
    return { version: fallbackVersion, variant: a.variant, enrolled: false, applied: false };
  }
  return { version, variant: a.variant, enrolled: a.enrolled, applied: true };
}

// ── /fb-tarot INHERITED SHADOW vs NATURAL — which READ she gets ──────────────
// A SECOND axis on top of the version test, and only meaningful on Version B: B is
// the arm that delivers a whole pre-written read, so it is the only arm where the
// writing METHOD is a thing a visitor can experience. Version C writes her read live
// from her own answer, and Version A shows the reveal on the lander.
//
// natural ("Natural Tarot-Cut", fb-tarot/docs/natural-tarot-cut.md): the read ANSWERS
// her ad's question. This is what serves today, on every lander, and it is the CONTROL —
// so it must stay variants[0].
// shadow ("Inherited Shadow", fb-tarot/docs/inherited-shadow-cut.md): six beats that
// name a cause she did not start, and hand into the chat on an open loop.
//
// 🔴 THE FAILURE MODE MUST BE "NOTHING CHANGED". The shadow reads live in their own
// roster (client/src/content/tarotReadsShadow.ts); DECKS[deck].reads — the natural read —
// is never edited. So draft, paused, out of scope, no cookie, a malformed payload, a
// mid-deploy request or an outright error all hand back `natural`, which is byte-identical
// to today's funnel. These 37 hooks are most of the tarot traffic and this method has
// never served a live visitor, so the unproven arm must never be the one that leaks out.
//
// SUBJECT IS THE ANONYMOUS `ab_vid` COOKIE, for the same reason the version test uses it:
// this changes the FIRST message of the chat, so it is decided before an email exists.
// Denominator is everyone who REACHED THE CHAT, not everyone who left an email.
//
// SCOPED PER AD URL via scope.landers — the explicit list of 37 (hook, deck) pairs that
// have an approved shadow read. That list is also what keeps assignment and content in
// step: a lander with no shadow read would render the natural one anyway (the client
// falls back), so enrolling it would put a visitor in the shadow arm who saw the natural
// read. Scope is the guard against that; the client fallback is only the second net.
export const V1_TAROT_SHADOW_EXPERIMENT_KEY = 'v1_tarot_shadow_2026';

/** Which written method a Version-B read is authored to. */
export type TarotMethod = 'natural' | 'shadow';

/**
 * Which READ should this visitor get — the natural cut, or the inherited shadow?
 *
 * `version` is the ALREADY-RESOLVED arm of the version test, not the URL's version.
 * Anything but 'b' returns immediately, before assignment: A and C cannot serve a
 * shadow read at all, so minting an exposure for them would add visitors to the
 * population who can never experience the arm they were counted in.
 *
 * `enrolled` (running + in scope) tells the caller to log the exposure — the
 * denominator. No visitor id ⇒ no subject ⇒ natural, never enrolled.
 */
export async function resolveTarotMethod(
  visitorId: string | null | undefined,
  version: TarotVersion,
  hook?: string | null,
  deck?: string | null,
  key: string = V1_TAROT_SHADOW_EXPERIMENT_KEY, // overridable so tests never touch the live experiment
): Promise<{ method: TarotMethod; variant: string | null; enrolled: boolean; applied: boolean }> {
  const notEnrolled = {
    method: 'natural' as TarotMethod,
    variant: null,
    enrolled: false,
    applied: false,
  };
  if (version !== 'b') return notEnrolled;

  const subject = typeof visitorId === 'string' && visitorId.trim() ? visitorId.trim() : null;
  const a = await assign(key, subject, {
    funnel: 'v1-tarot',
    hook: hook ?? null,
    deck: deck ?? null,
  });
  if (!a) return notEnrolled;

  // Only 'natural'/'shadow' are meaningful arm payloads. Anything else (a typo'd
  // payload, an arm carrying nothing) serves the natural read rather than a method
  // nobody configured — same defensive shape as resolveTarotVersion refusing a
  // version outside b/c.
  const assigned = a.payload?.method;
  const method: TarotMethod | null =
    assigned === 'natural' || assigned === 'shadow' ? assigned : null;
  if (!a.applied || !method) {
    return { method: 'natural', variant: a.variant, enrolled: false, applied: false };
  }
  return { method, variant: a.variant, enrolled: a.enrolled, applied: true };
}

// ── Persona prompt A/B resolution (Phase 4b — live AI path) ───────────────────

export interface PromptAssignment {
  systemPrompt: string;         // the prompt to USE (variant override, or base)
  variant: string | null;       // assigned arm (for the exposure log); null if no test
  enrolled: boolean;            // running + in scope → caller logs an exposure
  key: string | null;           // the active experiment key; null if no test
}

/**
 * Resolve a user's persona system prompt for THIS persona. When a RUNNING prompt
 * experiment is active for the persona AND the assigned arm carries a non-empty
 * `payload.systemPrompt`, that prompt is used; otherwise `baseSystemPrompt`.
 * (Only running tests resolve — a concluded test reverts to base; see
 * getActivePromptExperimentKey.)
 *
 * SAFETY: with no running prompt experiment, or a draft/paused/concluded/out-of-scope
 * test, or the control arm (empty payload — enforced by the start guard), this returns
 * `baseSystemPrompt` and `enrolled:false` — byte-identical to today, no exposure logged.
 * The control arm of a RUNNING test still returns `enrolled:true` (it's the denominator)
 * but the base prompt — so control users are counted yet see no behaviour change.
 */
export async function resolvePersonaPrompt(
  userId: string | null | undefined,
  personaId: string,
  baseSystemPrompt: string,
): Promise<PromptAssignment> {
  const off: PromptAssignment = { systemPrompt: baseSystemPrompt, variant: null, enrolled: false, key: null };
  if (!userId) return off;
  const key = await getActivePromptExperimentKey(personaId);
  if (!key) return off;
  const a = await assign(key, userId, { personaId });
  if (!a) return { ...off, key };
  let systemPrompt = baseSystemPrompt;
  if (a.applied) {
    const sp = (a.payload as { systemPrompt?: unknown }).systemPrompt;
    if (typeof sp === 'string' && sp.trim().length > 0) systemPrompt = sp;
  }
  return { systemPrompt, variant: a.variant, enrolled: a.enrolled, key };
}

// ── Paywall-specific wrappers (keep credits.ts + the test wiring stable) ──────

/** Authoritative paywall variant for a (user, persona) — thin wrapper over assign(). */
export async function paywallVariant(
  userId: string | null | undefined,
  personaId: string | null | undefined,
): Promise<PaywallVariant> {
  const res = await assign(PAYWALL_EXPERIMENT_KEY, userId, { personaId: personaId ?? null });
  return res?.variant === 'B' ? 'B' : 'A';
}

/**
 * The persona the paywall test is scoped to (its `scope.personaId`), or null if
 * unscoped/unknown. Cached ~30s via getExperiment. Used to resolve the paywall
 * variant on shared surfaces that carry no persona in the request (e.g. the
 * universal /credits nav tab) — a sensible fallback so an enrolled user still
 * sees THEIR arm there, without hardcoding a persona at the call site.
 */
export async function paywallScopePersonaId(): Promise<string | null> {
  const exp = await getExperiment(PAYWALL_EXPERIMENT_KEY);
  return (exp?.scope as { personaId?: string } | null | undefined)?.personaId ?? null;
}

/**
 * Variant for a request, honouring a `?paywallVariant=A|B` QA override in
 * non-production only (so devs/QA can force a variant; inert for real prod users).
 */
export async function resolvePaywallVariant(opts: {
  userId?: string | null;
  personaId?: string | null;
  override?: string | null;
  allowOverride?: boolean;
}): Promise<PaywallVariant> {
  if (opts.allowOverride && (opts.override === 'A' || opts.override === 'B')) {
    return opts.override;
  }
  return paywallVariant(opts.userId, opts.personaId);
}

// ── BE booking treatment A/B: the form-style PAGE vs the Evelyn CHAT ──────────
// Offer 02's booking screen ships in two forms and we run them as a straight A/B
// — show both as built, keep the winner. Arm 'A' (control) is the page, 'B' the
// chat, carried in payload.treatment. Scored as an 'event' test (tallyEvent),
// because a backend sale lands in be_orders, not conversations/credit_purchases.
// The subject is a per-browser visitor id, threaded through checkout so the
// purchase can be attributed back to the arm she saw.
export const BE_BOOKING_EXPERIMENT_KEY = 'be_02_booking_treatment_2026';

export type BookingTreatmentArm = 'page' | 'chat';

/** Read the treatment off an assignment's payload, defaulting to the page. Pure. */
export function bookingTreatmentOf(
  assignment: { payload?: Record<string, unknown> | null } | null | undefined,
): BookingTreatmentArm {
  return assignment?.payload?.treatment === 'chat' ? 'chat' : 'page';
}

/**
 * Assign a visitor to a booking treatment and log the exposure (idempotent).
 *
 * Mirrors resolvePalmGate — a thin wrapper over assign(). A missing subject, an
 * off/out-of-scope test, or a draft all fall through to the page, so the booking
 * screen always has something to render. The exposure is logged only for an
 * enrolled subject, and onConflictDoNothing makes a re-open a no-op.
 */
export async function resolveBeBookingTreatment(
  subjectId: string | null | undefined,
  key: string = BE_BOOKING_EXPERIMENT_KEY,
): Promise<{ treatment: BookingTreatmentArm; variant: string | null; enrolled: boolean }> {
  const a = await assign(key, subjectId, {});
  if (!a) return { treatment: 'page', variant: null, enrolled: false };
  const treatment = bookingTreatmentOf(a);
  if (a.enrolled && subjectId) {
    await logExposure(key, subjectId, a.variant, 'be_02_booking', { treatment });
  }
  return { treatment, variant: a.variant, enrolled: a.enrolled };
}

/**
 * Record a backend-booking purchase as this test's conversion, keyed on the SAME
 * visitor subject that was exposed (threaded through checkout in Stripe metadata).
 *
 * No exposure for the subject → she was never in the test (bought from a /preview
 * URL, or before it started), so nothing is logged and she is not counted. One
 * conversion per (subject, event), because Stripe retries checkout.session.completed
 * and the thank-you page records the same order. Failures are logged, never thrown:
 * a measurement miss must not fail a paid order.
 *
 * `key`/`event` default to 02's booking-treatment test, which logs one event only, so
 * its behaviour is unchanged. 04's price test passes its own key and BE_04_BOOKING_EVENT.
 */
export async function logBeBookingConversion(
  subjectId: string | null | undefined,
  valueCents: number,
  key: string = BE_BOOKING_EXPERIMENT_KEY,
  event: string = 'be_02_booking_purchased',
): Promise<void> {
  if (!subjectId) return;
  await recordBeConversion(key, subjectId, event, valueCents, 'BE booking conversion insert failed');
}

/**
 * The shared write behind every backend conversion: look up the subject's exposure (no
 * exposure ⇒ not in the test ⇒ nothing written), skip a (key, subject, event) already on
 * record, else insert one row carrying the exposed arm. ⛔ Never throws.
 */
async function recordBeConversion(
  key: string,
  subjectId: string,
  event: string,
  valueCents: number,
  failureMessage: string,
): Promise<void> {
  try {
    const [exposure] = await db
      .select({ variant: experimentExposures.variant })
      .from(experimentExposures)
      .where(and(eq(experimentExposures.experimentKey, key), eq(experimentExposures.subjectId, subjectId)))
      .limit(1);
    if (!exposure) return; // not enrolled — do not manufacture a denominator-less conversion

    const [existing] = await db
      .select({ id: experimentConversions.id })
      .from(experimentConversions)
      .where(
        and(
          eq(experimentConversions.experimentKey, key),
          eq(experimentConversions.subjectId, subjectId),
          eq(experimentConversions.event, event),
        ),
      )
      .limit(1);
    if (existing) return;

    await db.insert(experimentConversions).values({
      experimentKey: key,
      subjectId,
      variant: exposure.variant,
      event,
      value: Number.isFinite(valueCents) ? Math.round(valueCents) : 0,
    });
  } catch (err) {
    logger.error(failureMessage, { key, event, error: (err as Error).message });
  }
}

// ── BE 04 PRICE SPLIT TEST: $35 (A, control) vs $45 (B) ───────────────────────
// Offer 04 (The Turn) charges ONE fixed price, and this test decides which: arm A $35
// (control, variants[0]) or arm B $45, carried in payload.priceCents. Operator
// 2026-10-11: no price hike — the old day ladder is gone, and this split replaces it.
//
// Same shape as the 02 booking-treatment test above: subject = the per-browser visitor
// id (client/src/lib/backendVisitor.ts), assigned when the booking screen asks for its
// price (GET /api/backend/offers/tea-reading/price) and RE-RESOLVED at checkout, which
// charges the server's arm and refuses (409) a page that printed another one. Scored as
// an 'event' test (tallyEvent): one conversion for the booking (amount_total, bump
// included) and one per upsell payment, so revenue per visitor per arm counts all three.
//
// 🔴 FAILS SAFE TO $35. Draft, paused, out of scope, no visitor id, a DB read error, or a
// payload outside the closed set {3500, 4500} — every one of them is arm A at $35 and no
// exposure. A concluded test with a declared winner rolls that winner's price out
// (applied, not enrolled), exactly as every other framework test does.
export const BE_04_PRICE_KEY = 'be_04_price_2026';

/** The control arm's key — what every fallback reports, because it is what it charges. */
export const BE_04_CONTROL_ARM = 'A';

/** 04's booking conversion: the order's amount_total, bump included. */
export const BE_04_BOOKING_EVENT = 'be_04_booking_purchased';

/** 04's upsell conversion — one event per upsell PRODUCT, so U1 and U2 both count once. */
export function be04UpsellEvent(productKey: string): string {
  return `be_04_upsell_purchased:${productKey}`;
}

/**
 * The visitor subject exactly as checkout writes it to Stripe metadata (`expSubject`, capped
 * at 64 characters), so the exposure, the metadata and the conversion all share one id.
 */
function be04Subject(subjectId: string | null | undefined): string | null {
  return typeof subjectId === 'string' && subjectId ? subjectId.slice(0, 64) : null;
}

/**
 * Which price does this visitor pay for 04 — and log her exposure if she is in the test.
 *
 * Mirrors resolveBeBookingTreatment: a thin wrapper over assign(). `payload.priceCents` is
 * read only when the assignment is `applied`, and only a value in TEA_READING_TEST_CENTS is
 * used; anything else is the control ($35, arm 'A', not enrolled — so a typo'd arm can
 * never charge a number nobody configured, and never lands in the denominator).
 *
 * Called from TWO places that must agree: the price endpoint (what the page prints) and
 * checkout (what Stripe charges). Same subject + scope.freezeAssignment ⇒ same arm. The
 * exposure insert is idempotent, so the second call is a no-op.
 */
export async function resolveBe04Price(
  subjectId: string | null | undefined,
  key: string = BE_04_PRICE_KEY, // overridable so tests never touch the live experiment
): Promise<{ key: string; arm: string; cents: number; variant: string | null; enrolled: boolean }> {
  const subject = be04Subject(subjectId);
  const control = { key, arm: BE_04_CONTROL_ARM, cents: TEA_READING_PRICE_CENTS, enrolled: false };
  let a: Assignment | null;
  try {
    a = await assign(key, subject, {});
  } catch (err) {
    // assign() already fails safe on a config read error; this is the belt to its braces —
    // a price must always come back, and the only safe one is the control.
    logger.error('BE 04 price assignment failed — charging the control', { key, error: (err as Error).message });
    return { ...control, variant: null };
  }
  if (!a) return { ...control, variant: null };
  const cents = (a.payload as { priceCents?: unknown } | null)?.priceCents;
  if (!a.applied || typeof cents !== 'number' || !TEA_READING_TEST_CENTS.includes(cents)) {
    return { ...control, variant: a.variant };
  }
  if (a.enrolled && subject) {
    await logExposure(key, subject, a.variant, 'be_04_price', { priceCents: cents });
  }
  return { key, arm: a.variant, cents, variant: a.variant, enrolled: a.enrolled };
}

/**
 * Credit an UPSELL payment to the 04 price arm she booked under. The booking session's
 * `priceExp` / `expSubject` ride onto every upsell charge (server/routes/backendOffers.ts),
 * so this reads them off the upsell's own metadata. No `priceExp` ⇒ she was not booked under
 * the price test (every other offer) ⇒ a no-op. Deduped per upsell product; never throws.
 */
export async function logBe04UpsellConversion(
  meta: { priceExp?: string | null; expSubject?: string | null } | null | undefined,
  productKey: string,
  valueCents: number,
): Promise<void> {
  if (meta?.priceExp !== BE_04_PRICE_KEY) return;
  const subject = be04Subject(meta.expSubject);
  if (!subject) return;
  await recordBeConversion(
    BE_04_PRICE_KEY,
    subject,
    be04UpsellEvent(productKey),
    valueCents,
    'BE 04 upsell conversion insert failed',
  );
}
