import { expect, test } from '@playwright/test'

import { axe } from './support/axe'

// Step 13 slice 1 (D-151): every menu link and homepage slide leads to its own page; the Mandate
// information pages say "being prepared" at their own address until staff publish their text; a
// security.txt tells researchers where to report a problem.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const MANDATE_PAGES = [
  { label: 'Whistleblowing', path: '/mandate/whistleblowing' },
  { label: 'Petitions', path: '/mandate/petitions' },
  { label: 'Hearings & Dispute Resolution', path: '/mandate/hearings-and-dispute-resolution' },
]

test.describe('Mandate information pages', () => {
  for (const { label, path } of MANDATE_PAGES) {
    test(`${label}: its own address, "being prepared" until published, out of search engines`, async ({ page }) => {
      const response = await page.goto(path)
      expect(response?.status()).toBe(200)
      // The test database has no Pages entry for it, as the live site until OGSERC supplies the text.
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('This section is being prepared')
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
      const results = await (await axe(page)).withTags(WCAG_21_AA).analyze()
      expect(results.violations).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    })
  }

  test('any other Mandate address is a 404', async ({ request }) => {
    expect((await request.get('/mandate/complaints')).status()).toBe(404)
  })

  test('the menu leads to each page, and nothing on the homepage leads to "being prepared"', async ({ request }) => {
    const html = await (await request.get('/')).text()
    for (const { path } of MANDATE_PAGES) expect(html).toContain(`href="${path}"`)
    expect(html).not.toContain('href="/being-prepared"')
  })

  test('unpublished pages stay out of the sitemap', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text()
    for (const { path } of MANDATE_PAGES) expect(xml).not.toContain(`${path}<`)
  })
})

test('homepage slides 2 and 3 lead to Energy Caps and Regulatory Instruments', async ({ request }) => {
  const html = await (await request.get('/')).text()
  const start = html.indexOf('aria-roledescription="carousel"')
  const hero = html.slice(start, html.indexOf('</section>', start))
  expect(hero).toContain('href="/regulatory-instruments/energy-caps"')
  expect(hero).toContain('href="/regulatory-instruments"')
})

test('security.txt names a contact and an expiry under a year away', async ({ request }) => {
  const response = await request.get('/.well-known/security.txt')
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('text/plain')
  const text = await response.text()
  expect(text).toMatch(/^Contact: mailto:\S+@\S+$/m)
  expect(text).toMatch(/^Canonical: https?:\/\/\S+\/\.well-known\/security\.txt$/m)
  const expires = Date.parse(text.match(/^Expires: (\S+)$/m)?.[1] ?? '')
  const days = (expires - Date.now()) / 86_400_000
  expect(days).toBeGreaterThan(30)
  expect(days).toBeLessThan(365)
})

test('the design review page is gone', async ({ request }) => {
  expect((await request.get('/design-system')).status()).toBe(404)
})
