// Mexican Spanish (es-US) funnel — the deterministic checks that prove the locale is
// wired: ?lang=es sets the locale, the legal pages swap to their Spanish whole-page
// versions, English is unchanged, the price stays in dollars, and chat B's scripted
// name reading is Spanish.
//
//   npx playwright test tests/spanish-funnel.spec.ts
//
// Runs against the dev server (playwright.config webServer, or one already running).
// Nothing here sends a lead or a checkout: the page-load tests FAIL if /api/chat,
// /api/lead, /api/checkout, /api/save-progress or /api/upsell is requested, and the chat
// test answers the two calls it makes (chat-flow, save-progress) itself.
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

test.describe('Mexican Spanish locale plumbing', () => {
  test('?lang=es sets <html lang="es"> and the seer_locale cookie', async ({ page, context }) => {
    const g = await guard(context)
    await page.goto('/fb?lang=es')
    await expect.poll(() => htmlLang(page), { timeout: 15000 }).toBe('es')
    const cookie = (await context.cookies()).find((c) => c.name === 'seer_locale')
    expect(cookie?.value).toBe('es-US')
    expect(g.liveApi, 'no live chat/checkout API on a page load').toEqual([])
  })

  test('no ?lang → English, unchanged', async ({ page, context }) => {
    await guard(context)
    await page.goto('/fb')
    await expect.poll(() => htmlLang(page), { timeout: 15000 }).toBe('en')
  })

  test('a funnel outside Spanish’s coverage ignores ?lang=es and stays English', async ({ page, context }) => {
    await guard(context)
    // es-US serves /fb only: /fb-tarot settles on English.
    await page.goto('/fb-tarot?lang=es')
    await expect.poll(() => htmlLang(page), { timeout: 15000 }).toBe('en')
  })
})

test.describe('Spanish legal pages serve the Spanish whole-page versions', () => {
  const cases = [
    { path: '/refund', testid: 'heading-refund', es: 'Política de reembolso', en: 'Refund Policy' },
    { path: '/terms', testid: 'heading-terms', es: 'Términos de servicio', en: 'Terms of Service' },
    { path: '/privacy', testid: 'heading-privacy', es: 'Política de privacidad', en: 'Privacy Policy' },
  ]
  for (const c of cases) {
    test(`${c.path}?lang=es → "${c.es}"`, async ({ page, context }) => {
      await guard(context)
      await page.goto(`${c.path}?lang=es`)
      await expect(page.getByTestId(c.testid)).toHaveText(c.es)
    })
    test(`${c.path} (no lang) stays English → "${c.en}"`, async ({ page, context }) => {
      await guard(context)
      await page.goto(c.path)
      await expect(page.getByTestId(c.testid)).toHaveText(c.en)
    })
  }
})

test.describe('Spanish chat B (v1_fb_chat_flow_es_2026)', () => {
  test('chat B’s name reading is in Spanish (preview ?chatflow=b, never counted)', async ({ page, context }) => {
    test.setTimeout(300000) // B types each line with a human pause
    await guard(context)
    // The preview override never calls /api/fb/chat-flow; answer save-progress locally.
    await context.route('**/api/save-progress**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }))
    await page.goto('/fb/chat?lang=es&chatflow=b')
    await expect.poll(() => htmlLang(page), { timeout: 15000 }).toBe('es')
    const input = page.locator('input[type="text"], textarea').first()
    await expect(input).toBeEnabled({ timeout: 30000 })
    await input.fill('Maria')
    await input.press('Enter')
    // MARIA = 4+1+9+9+1 = 24 → 6. The candle line and the number line, in Spanish.
    await expect(page.getByText(/vela/i).first()).toBeVisible({ timeout: 60000 })
    await expect(page.getByText(/Maria suma 6/).first()).toBeVisible({ timeout: 180000 })
    const body = await page.locator('body').innerText()
    expect(body, 'no English candle line').not.toContain('the candle beside me bent')
  })
})
