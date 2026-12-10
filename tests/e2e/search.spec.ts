import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Site search (D-121) on the content the migrations put in the test database (the consultation's
// notice, paper and news). tests/e2e-db/search-index.spec.ts proves drafts never appear.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const results = (page: import('@playwright/test').Page) => page.locator('main h3 a')

for (const width of [360, 1280]) {
  for (const path of ['/search', '/search?q=consultation']) {
    test(`${path} at ${width}px: no WCAG 2.1 AA violations and no sideways scrolling`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(path)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow).toBe(0)
      const axe = await new AxeBuilder({ page }).withTags(WCAG_21_AA).analyze()
      expect(axe.violations).toEqual([])
    })
  }
}

test('results are grouped by type, with title, date, excerpt with the words marked, and a working link', async ({ page }) => {
  await page.goto('/search?q=consultation')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Search the site')
  await expect(page.getByRole('status')).toContainText(/\d+ results? for/)
  await expect(page.getByRole('heading', { level: 2, name: /Regulatory instruments/ })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: /Public notices/ })).toBeVisible()
  await expect(page.locator('main mark').first()).toHaveText(/consultation/i)
  await expect(page.locator('main time').first()).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}$/)
  // The search box keeps the words; the page is kept out of search engines.
  await expect(page.getByRole('searchbox', { name: 'Search for' })).toHaveValue('consultation')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  const first = results(page).first()
  const href = await first.getAttribute('href')
  await first.click()
  await expect(page).toHaveURL((url) => url.pathname + url.hash === href)
})

test('an unfinished word matches longer words ("consult" finds "consultation")', async ({ page }) => {
  await page.goto('/search?q=consult')
  await expect(results(page).first()).toBeVisible()
})

test('words found only inside a PDF find the document it belongs to (D-122)', async ({ page }) => {
  // "waterfall" is in the consultation paper's PDF, not in its title, summary or page.
  await page.goto('/search?q=waterfall')
  await expect(results(page).filter({ hasText: 'Regularization of Unlicensed Electricity Distribution' })).toHaveAttribute(
    'href',
    '/regulatory-instruments/consultation/ogserc-cp-2026-001',
  )
})

test('a misspelt word offers "Did you mean", which finds results', async ({ page }) => {
  await page.goto('/search?q=consultaton')
  await expect(page.getByText('No results for')).toBeVisible()
  const suggestion = page.getByRole('link', { name: 'consultation', exact: true })
  await suggestion.click()
  await expect(page).toHaveURL(/\/search\?q=consultation$/)
  await expect(results(page).first()).toBeVisible()
})

test('empty, too short and unmatched searches each say what to do', async ({ page }) => {
  await page.goto('/search')
  await expect(page.getByRole('status')).toHaveCount(0)
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0)
  await page.goto('/search?q=a')
  await expect(page.getByText('Type at least 2 letters or numbers.')).toBeVisible()
  await page.goto('/search?q=zqxjkvw')
  await expect(page.getByText('No results for')).toBeVisible()
  await expect(page.getByText('Did you mean')).toHaveCount(0)
})

test('search operators and odd characters are only words', async ({ page }) => {
  const response = await page.goto(`/search?q=${encodeURIComponent("consultation:* | !') -- <script>")}`)
  expect(response?.status()).toBe(200)
  // Structured data blocks (D-125) are data, never run; any other script would be injected.
  await expect(page.locator('main script:not([type="application/ld+json"])')).toHaveCount(0)
  for (const block of await page.locator('script[type="application/ld+json"]').allTextContents()) {
    expect(block).not.toContain('<')
  }
})

test('a search answers within 2 seconds (FR-SRCH-03)', async ({ request }) => {
  await request.get('/search?q=order') // warm up the route
  for (const q of ['consultation', 'regul', 'consultaton']) {
    const started = Date.now()
    const response = await request.get(`/search?q=${q}`)
    expect(response.status()).toBe(200)
    expect(Date.now() - started, q).toBeLessThan(2000)
  }
})

test('the utility bar Search link opens the search; the homepage has no search box', async ({ page }, testInfo) => {
  await page.goto('/')
  await expect(page.getByRole('search')).toHaveCount(0)
  if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('navigation', { name: 'Utility' }).getByRole('link', { name: 'Search' }).click()
  await expect(page).toHaveURL(/\/search$/)
  const box = page.getByRole('search', { name: 'Site search' })
  await box.getByRole('searchbox', { name: 'Search for' }).fill('consultation')
  await box.getByRole('button', { name: 'Search' }).click()
  await expect(page).toHaveURL(/\/search\?q=consultation$/)
  await expect(results(page).first()).toBeVisible()
})
