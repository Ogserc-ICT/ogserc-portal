import { expect, test, type Page } from '@playwright/test'

import { waitForSettledPage } from './support/settle'

// Content Security Policy (D-149), enforced. Browsers fire a securitypolicyviolation event for
// everything the policy blocks; these tests fail on any, so the policy never breaks a page.

const pageTypes = [
  '/',
  '/about',
  '/regulatory-instruments',
  '/regulatory-instruments/orders-and-directives',
  '/regulatory-instruments/orders-and-directives/ogserc-ord-2026-002',
  '/regulatory-instruments/consultation/ogserc-cp-2026-001',
  '/regulatory-instruments/energy-caps',
  '/mandate/licensing-and-registration',
  '/licences',
  '/licences/verify?number=OGSERC%2FX%2F0',
  '/media-center/news',
  '/media-center/photos-and-videos',
  '/media-center/notices/stakeholders-meeting-16-december-2026',
  '/resources/downloads',
  '/faqs',
  '/contact',
  '/search?q=consultation',
  '/privacy-policy',
  '/no-such-page',
]

type Violation = { directive: string; blocked: string; sample: string }

/** Collects violations from the very start of every page the browser opens. */
async function watchViolations(page: Page) {
  await page.addInitScript(() => {
    const seen: unknown[] = []
    Object.defineProperty(window, '__cspViolations', { value: seen })
    document.addEventListener('securitypolicyviolation', (e) => {
      seen.push({ directive: e.effectiveDirective, blocked: e.blockedURI, sample: e.sample })
    })
  })
}

const violations = (page: Page) =>
  page.evaluate(() => (window as unknown as { __cspViolations: Violation[] }).__cspViolations)

/** Scrolls to the bottom and back, so lazy images and scroll effects load. */
async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) {
      window.scrollTo(0, y)
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    window.scrollTo(0, 0)
  })
}

test.describe('Content Security Policy', () => {
  test('every page sends the policy with a nonce of its own, and its scripts carry it', async ({ request }) => {
    const first = await request.get('/')
    const second = await request.get('/')
    const policy = first.headers()['content-security-policy']
    expect(first.headers()['content-security-policy-report-only']).toBeUndefined()
    expect(policy).toContain("'strict-dynamic'")
    expect(policy).toContain('report-uri /api/csp-report')

    const nonceOf = (value: string | undefined) => value?.match(/'nonce-([^']+)'/)?.[1]
    const nonce = nonceOf(policy)
    expect(nonce).toBeTruthy()
    expect(nonceOf(second.headers()['content-security-policy'])).not.toBe(nonce)

    // Every script in the page carries the nonce, except structured data, which never runs (D-125).
    const html = await first.text()
    const scripts = html.match(/<script\b[^>]*>/g) ?? []
    expect(scripts.length).toBeGreaterThan(0)
    for (const tag of scripts) {
      if (tag.includes('application/ld+json')) continue
      expect(tag).toContain(`nonce="${nonce}"`)
    }
  })

  for (const path of pageTypes) {
    test(`${path} breaks no rule of the policy`, async ({ page }) => {
      await watchViolations(page)
      await page.goto(path)
      await waitForSettledPage(page)
      await scrollThrough(page)
      expect(await violations(page)).toEqual([])
    })
  }

  test('the menu, theme switch and office map break no rule', async ({ page }) => {
    // Never reach Google from the tests: answer the map embed with an empty page.
    await page.route(/^https:\/\/www\.google\.com\//, (route) =>
      route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>map</title>' }),
    )
    await watchViolations(page)
    await page.goto('/')
    await waitForSettledPage(page)
    await page.getByRole('banner').getByRole('button', { name: /Switch to/ }).filter({ visible: true }).first().click()
    const menu = page.getByRole('banner').getByRole('button', { name: 'Menu', exact: true })
    if (await menu.isVisible()) {
      await menu.click()
      await page.keyboard.press('Escape')
    }
    const map = page.locator('section[aria-labelledby="contact-heading"]')
    await map.scrollIntoViewIfNeeded()
    await map.getByRole('button', { name: 'Show map' }).click()
    await expect(map.locator('iframe')).toBeAttached()
    expect(await violations(page)).toEqual([])
  })

  test('an injected script without the nonce does not run', async ({ page }) => {
    await page.route('/contact', async (route) => {
      const response = await route.fetch()
      const html = (await response.text()).replace('</body>', '<script>window.__injected = true</script></body>')
      await route.fulfill({ response, body: html })
    })
    await watchViolations(page)
    await page.goto('/contact')
    await waitForSettledPage(page)
    expect(await page.evaluate(() => '__injected' in window)).toBe(false)
    expect((await violations(page)).map((v) => v.directive)).toContain('script-src-elem')
  })

  test('the report endpoint answers 204 to reports and to anything else', async ({ request }) => {
    const report = await request.post('/api/csp-report', {
      headers: { 'content-type': 'application/csp-report' },
      data: JSON.stringify({ 'csp-report': { 'effective-directive': 'img-src', 'blocked-uri': 'data', 'document-uri': '/' } }),
    })
    expect(report.status()).toBe(204)
    const other = await request.post('/api/csp-report', { headers: { 'content-type': 'text/plain' }, data: 'hello' })
    expect(other.status()).toBe(204)
    expect((await request.get('/api/csp-report')).status()).toBe(405)
  })
})
