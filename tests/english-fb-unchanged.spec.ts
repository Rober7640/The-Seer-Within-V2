// English /fb — proves the French locale work left the default English funnel
// untouched. Companion to tests/french-funnel.spec.ts and
// tests/french-funnel-flow.spec.ts (same analytics-blocking + timer-collapse
// helpers), but asserts the OPPOSITE direction: no ?lang=fr, no seer_locale
// cookie, the English name-capture placeholder (not "prénom"), and none of the
// French copy that leaked during French dev testing shows up on an English page.
//
//   npx playwright test tests/english-fb-unchanged.spec.ts
//
// Loading + a scripted chat input only: nothing here sends a chat turn to the
// LLM, a lead or a checkout for real money.
import { test, expect, type Page } from '@playwright/test'

const FRENCH_LEAKS = ['prénom', 'Oui, protégez', 'Pas pour le moment', 'Huit pierres']

// Collapse the 1–5s cosmetic typing pauses so the scripted chat reaches the
// name-capture input fast. Mirrors french-funnel-flow.spec.ts's collapseTimers.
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

const htmlLang = (page: Page) => page.evaluate(() => document.documentElement.lang)

test.describe('English /fb unchanged by the French work', () => {
  test('no ?lang → <html lang="en">, no seer_locale cookie', async ({ page, context }) => {
    await blockAnalytics(page)
    await page.goto('/fb')
    await expect.poll(() => htmlLang(page), { timeout: 15000 }).toBe('en')
    const cookie = (await context.cookies()).find((c) => c.name === 'seer_locale')
    expect(cookie?.value, 'no locale cookie for an English visit').toBeFalsy()
  })

  test('name-capture placeholder is the English literal, never "prénom"', async ({ page }) => {
    await blockAnalytics(page)
    await collapseTimers(page)
    await page.goto('/fb/chat', { waitUntil: 'domcontentloaded' })

    const input = page.locator('[data-testid="input-chat-message"]')
    await expect(input).toBeVisible({ timeout: 30000 })
    await expect.poll(async () => input.getAttribute('placeholder'), { timeout: 30000 })
      .toContain('Your name')

    const ph = (await input.getAttribute('placeholder')) || ''
    expect(ph, 'placeholder leaked French "prénom"').not.toContain('prénom')
  })

  test('no French copy leaks onto the English /fb page', async ({ page }) => {
    await blockAnalytics(page)
    await page.goto('/fb')
    await expect.poll(() => htmlLang(page), { timeout: 15000 }).toBe('en')
    const body = await page.locator('body').innerText()
    for (const leak of FRENCH_LEAKS) expect(body, `English /fb leaked French: "${leak}"`).not.toContain(leak)
  })
})
