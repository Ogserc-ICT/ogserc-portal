import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Resources > Tariff & Metering Information, Consumer Education and Useful Links (D-118). Their
// words are Pages entries staff write; the public test database has none, so each address says
// "being prepared", is kept out of search engines and the sitemap. The published pages are tested
// against the test database (tests/e2e-db/content-collections.spec.ts).

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const PAGES = ['/resources/tariff-and-metering', '/resources/consumer-education', '/resources/useful-links']

for (const path of PAGES) {
  test(`${path} is in the menu and, unpublished, is being prepared and not indexed`, async ({ page }) => {
    await page.goto('/')
    await expect(page.locator(`header a[href="${path}"]`).first()).toHaveAttribute('href', path)
    const response = await page.goto(path)
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This section is being prepared')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  })
}

for (const width of [360, 1280]) {
  test(`unpublished at ${width}px: no WCAG 2.1 AA violations and no sideways scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(PAGES[0])
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBe(0)
    const results = await new AxeBuilder({ page }).withTags(WCAG_21_AA).analyze()
    expect(results.violations).toEqual([])
  })
}

test('unpublished pages are left out of the sitemap, and other Resources addresses are 404s', async ({ page, request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text()
  for (const path of PAGES) expect(sitemap, path).not.toContain(`${path}<`)
  const response = await page.goto('/resources/no-such-page')
  expect(response?.status()).toBe(404)
})
