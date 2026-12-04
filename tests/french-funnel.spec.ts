// French (fr-FR) funnel — the deterministic, page-load-only checks that prove the
// locale is wired: ?lang=fr sets the locale, the legal pages swap to their French
// whole-page versions, English is unchanged, and no "$" leaks onto a French page.
//
//   npx playwright test tests/french-funnel.spec.ts
//
// Runs against the dev server (playwright.config webServer, or one already running).
// Loading pages only: nothing here sends a chat turn, a lead or a checkout, and the
// tests FAIL if /api/chat, /api/lead, /api/checkout or /api/save-progress is requested.
// Live analytics hosts are aborted at the browser.
import { test, expect, type BrowserContext } from '@playwright/test'

const ANALYTICS_HOST = /(^|\.)(facebook\.net|facebook\.com|fbcdn\.net|posthog\.com|googletagmanager\.com|google-analytics\.com|clarity\.ms|trackdesk\.com)$/i
const LIVE_APIS = /\/api\/(chat|lead|checkout|save-progress|upsell)/

async function guard(context: BrowserContext) {
  const liveApi: string[] = []
  await context.route((url) => ANALYTICS_HOST.test(url.hostname), (route) => route.abort())
  context.on('request', (r) => {
    if (LIVE_APIS.test(new URL(r.url()).pathname)) liveApi.push(r.url())
  })
  return { liveApi }
}

const htmlLang = (page: import('@playwright/test').Page) =>
  page.evaluate(() => document.documentElement.lang)

test.describe('French locale plumbing', () => {
  test('?lang=fr sets <html lang="fr"> and the seer_locale cookie', async ({ page, context }) => {
    const g = await guard(context)
    await page.goto('/fb?lang=fr')
    await expect.poll(() => htmlLang(page), { timeout: 15000 }).toBe('fr')
    const cookie = (await context.cookies()).find((c) => c.name === 'seer_locale')
    expect(cookie?.value).toBe('fr-FR')
    expect(g.liveApi, 'no live chat/checkout API on a page load').toEqual([])
  })

  test('no ?lang → English (<html lang="en">), unchanged', async ({ page, context }) => {
    await guard(context)
    await page.goto('/fb')
    await expect.poll(() => htmlLang(page), { timeout: 15000 }).toBe('en')
    const cookie = (await context.cookies()).find((c) => c.name === 'seer_locale')
    expect(cookie?.value, 'no locale cookie for an English visit').toBeFalsy()
  })

  test('a page outside French’s coverage ignores ?lang=fr and stays English', async ({ page, context }) => {
    await guard(context)
    // /login is the V2 app, not in fr-FR `serves` → the visit settles on English.
    await page.goto('/login?lang=fr')
    await expect.poll(() => htmlLang(page), { timeout: 15000 }).toBe('en')
  })
})

test.describe('French legal pages serve the French whole-page versions', () => {
  const cases = [
    { path: '/refund', testid: 'heading-refund', fr: 'Politique de remboursement', en: 'Refund Policy' },
    { path: '/terms', testid: 'heading-terms', fr: 'Conditions générales de vente', en: 'Terms of Service' },
    { path: '/privacy', testid: 'heading-privacy', fr: 'Politique de confidentialité', en: 'Privacy Policy' },
  ]

  for (const c of cases) {
    test(`${c.path}?lang=fr → "${c.fr}"`, async ({ page, context }) => {
      await guard(context)
      await page.goto(`${c.path}?lang=fr`)
      await expect(page.getByTestId(c.testid)).toHaveText(c.fr)
    })

    test(`${c.path} (no lang) stays English → "${c.en}"`, async ({ page, context }) => {
      await guard(context)
      await page.goto(c.path)
      await expect(page.getByTestId(c.testid)).toHaveText(c.en)
    })
  }
})

test.describe('French money copy', () => {
  test('no "$" leaks onto a French /fb page', async ({ page, context }) => {
    await guard(context)
    await page.goto('/fb?lang=fr')
    await expect.poll(() => htmlLang(page), { timeout: 15000 }).toBe('fr')
    const body = await page.locator('body').innerText()
    expect(body, 'no dollar sign on a French page').not.toContain('$')
  })
})
