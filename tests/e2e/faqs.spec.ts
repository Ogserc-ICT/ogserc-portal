import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// The FAQs page (D-119). The public test database has no FAQs, so this checks the empty page and the
// links to it; tests/e2e-db/content-collections.spec.ts checks published and draft questions.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const PAGE = '/faqs'

for (const width of [360, 1280]) {
  test(`${PAGE} at ${width}px: no WCAG 2.1 AA violations and no sideways scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(PAGE)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBe(0)
    const results = await new AxeBuilder({ page }).withTags(WCAG_21_AA).analyze()
    expect(results.violations).toEqual([])
  })
}

test('with no questions, the page says so', async ({ page }) => {
  const response = await page.goto(PAGE)
  expect(response?.status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Frequently Asked Questions')
  await expect(page.getByText('No questions have been published yet.')).toBeVisible()
})

test('the utility bar and the homepage quick services link to the page', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator(`header a[href="${PAGE}"]`).first()).toHaveAttribute('href', PAGE)
  await expect(page.locator(`main a[href="${PAGE}"]`).first()).toHaveAttribute('href', PAGE)
})
