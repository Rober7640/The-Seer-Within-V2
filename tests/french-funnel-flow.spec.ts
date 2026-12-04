import { test, expect, type Page } from '@playwright/test'

// ─────────────────────────────────────────────────────────────────────────────
// FRENCH /fb FUNNEL — FLOW tests (the deeper half of french-funnel.spec.ts, which
// is page-load-only). This drives the chat input and the two upsell pages and
// asserts a French visitor sees FRENCH, not English — the exact surfaces that
// leaked English in dev testing (Dec 2026): chat-input placeholders, the Upsell 2
// CTA, the upsell quick-reply buttons, and the checkout product name.
//
// Runs against a running app (local webServer by default, or the dev deployment
// via playwright.staging.config.ts). The upsell pages are fed MOCKED user-data so
// the test needs no real purchase, no LLM and no Stripe — only the client's own
// French rendering is under test.
//
//   npx playwright test tests/french-funnel-flow.spec.ts
//   STAGING_URL=... npx playwright test --config=playwright.staging.config.ts tests/french-funnel-flow.spec.ts
// ─────────────────────────────────────────────────────────────────────────────

// English strings that must NEVER appear on a French page — the ones that leaked.
const ENGLISH_LEAKS = [
  'Tell me what you want', 'Where did this start', 'Type your answer',
  "Share what's", 'Your name', 'Your email',
  'Eight stones. One intention', 'includes attuned bracelet', 'Not right now',
  'Yes, send me the Manifestation Bracelet', 'Yes, protect what we clear',
  'Let me set up a secure payment', 'Something went wrong',
]

// Collapse the 1–5s cosmetic typing pauses so the scripted upsell chat reaches its
// CTA fast. Question GATES still gate (they wait on a click, not a timer).
async function collapseTimers(page: Page) {
  await page.addInitScript(() => {
    const real = window.setTimeout
    // @ts-expect-error test shim
    window.setTimeout = (fn, ms, ...rest) => real(fn, Math.min(Number(ms) || 0, 40), ...rest)
  })
}

async function blockAnalytics(page: Page) {
  await page.context().route('**/*', (r) => {
    const u = r.request().url()
    if (u.includes('facebook.com') || u.includes('connect.facebook.net') || u.includes('googletagmanager')) return r.abort()
    return r.continue()
  })
  await page.context().route('**/api/fb-event', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }))
}

// Click through the scripted upsell chat — quick-reply and continue gates — until
// the accept CTA shows. Wall-clock bounded (the chat has many typing-delayed beats
// between questions), so a typing gap just means "wait", not "give up".
async function advanceToCta(page: Page, ctaTestId: string, timeoutMs = 90000) {
  const cta = page.getByTestId(ctaTestId)
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (await cta.isVisible().catch(() => false)) return true
    const reply = page.locator('[data-testid^="button-quick-reply-"]').first()
    if (await reply.isVisible().catch(() => false) && await reply.isEnabled().catch(() => false)) {
      await reply.click().catch(() => {})
    }
    await page.waitForTimeout(500)
  }
  return cta.isVisible().catch(() => false)
}

test.describe('French recovery link resumes in French', () => {
  // The resume_url fix: buildResumeUrl now emits ?resume=<id>&lang=fr&src=recovery for a
  // French lead. This proves that exact link — opened in a FRESH session (no seer_locale
  // cookie) — captures French, so she resumes in her language (not English).
  const htmlLang = (page: import('@playwright/test').Page) =>
    page.evaluate(() => document.documentElement.getAttribute('lang'))

  test('a recovery link with lang=fr sets French (fresh session)', async ({ page, context }) => {
    await blockAnalytics(page)
    await collapseTimers(page)
    await page.goto('/fb/chat?resume=qa-nonexistent&lang=fr&src=recovery', { waitUntil: 'domcontentloaded' })
    await expect.poll(() => htmlLang(page), { timeout: 20000 }).toBe('fr')
    const cookie = (await context.cookies()).find((c) => c.name === 'seer_locale')
    expect(cookie?.value).toBe('fr-FR')
  })

  test('a recovery link WITHOUT lang stays English (before-the-fix behaviour)', async ({ page, context }) => {
    await blockAnalytics(page)
    await collapseTimers(page)
    await page.goto('/fb/chat?resume=qa-nonexistent&src=recovery', { waitUntil: 'domcontentloaded' })
    await expect.poll(() => htmlLang(page), { timeout: 20000 }).toBe('en')
    const cookie = (await context.cookies()).find((c) => c.name === 'seer_locale')
    expect(cookie?.value, 'no French cookie on an English recovery link').toBeFalsy()
  })
})

test.describe('French /fb chat input', () => {
  test('name-capture placeholder is French, never an English literal', async ({ page }) => {
    await blockAnalytics(page)
    await collapseTimers(page)
    await page.goto('/fb/chat?lang=fr', { waitUntil: 'domcontentloaded' })

    const input = page.locator('[data-testid="input-chat-message"]')
    await expect(input).toBeVisible({ timeout: 30000 })
    // The greeting + name capture are scripted (no LLM), so the French placeholder
    // is deterministic: "Votre prénom…" — never the raw English "Your name...".
    await expect.poll(async () => input.getAttribute('placeholder'), { timeout: 30000 })
      .toContain('prénom')

    const ph = (await input.getAttribute('placeholder')) || ''
    for (const leak of ENGLISH_LEAKS) expect(ph, `placeholder leaked English: "${leak}"`).not.toContain(leak)
  })
})

test.describe('French /fb Upsell 1 (Protection Ritual)', () => {
  test('the CTA and quick replies render in French', async ({ page }) => {
    await blockAnalytics(page)
    await collapseTimers(page)
    // Mocked buyer so the page runs its own French chat with no purchase/LLM.
    await page.route('**/api/upsell/user-data**', (r) => r.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({
        firstName: 'Marie', email: 'qa@test.fr', bucket: 'love', personName: null,
        stripeCustomerId: 'cus_test', mainPurchaseAmount: 3500, bumpAmountCents: 0, upsell1PriceCents: 4700,
      }),
    }))

    await page.goto('/fb/welcome1?session_id=cs_test_qa&lang=fr', { waitUntil: 'domcontentloaded' })

    const reached = await advanceToCta(page, 'button-upsell-accept')
    expect(reached, 'Upsell 1 reached its accept CTA').toBe(true)
    await expect(page.getByTestId('text-accept-button')).toContainText('Oui, protégez')
    await expect(page.getByTestId('text-decline-button')).toHaveText('Pas pour le moment')

    const body = (await page.locator('body').innerText())
    for (const leak of ENGLISH_LEAKS) expect(body, `Upsell 1 leaked English: "${leak}"`).not.toContain(leak)
  })
})

test.describe('French /fb Upsell 2 (Manifestation Bracelet)', () => {
  test('the Upsell 2 CTA renders in French (the reported bug)', async ({ page }) => {
    await blockAnalytics(page)
    await collapseTimers(page)
    // Path A (hasShipping) so no shipping form; mock the two AI reveal calls to
    // return French instantly so the scripted chat reaches the CTA with no LLM.
    await page.route('**/api/upsell2/user-data**', (r) => r.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({
        firstName: 'Marie', email: 'qa@test.fr', bucket: 'love', concern: 'je me sens bloquée',
        personName: '', upsellPurchased: true, upsellAmountCents: 4700, hasShipping: true,
        shipping: { name: 'Marie', line1: '1 rue de la Paix', line2: '', city: 'Paris', state: '', postal: '75001', country: 'FR' },
      }),
    }))
    await page.route('**/api/upsell2/reading**', (r) => r.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({ messages: ['Marie, je vois déjà une présence qui se forme près de vous.'], success: true }),
    }))

    await page.goto('/fb/welcome2?session_id=cs_test_qa&lang=fr', { waitUntil: 'domcontentloaded' })

    const reached = await advanceToCta(page, 'button-upsell2-accept')
    expect(reached, 'Upsell 2 reached its accept CTA').toBe(true)
    // The exact bug: this button + its surrounding copy used to be English.
    await expect(page.getByTestId('text-accept-upsell2')).toContainText('Oui, envoyez-moi le bracelet')
    await expect(page.getByTestId('text-decline-upsell2')).toHaveText('Pas pour le moment')
    await expect(page.getByTestId('container-upsell2-cta')).toContainText('Huit pierres')

    const body = (await page.locator('body').innerText())
    for (const leak of ENGLISH_LEAKS) expect(body, `Upsell 2 leaked English: "${leak}"`).not.toContain(leak)
  })
})
