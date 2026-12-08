import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Media Center > Tenders (D-113). The public test database has no tenders, so this checks the empty
// page and the homepage without its Tenders section; tests/e2e-db/content-collections.spec.ts checks
// open, closed and draft tenders.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const PAGE = '/media-center/tenders'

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

test('with no tenders, the page says so and the homepage leaves the section out', async ({ page }) => {
  await page.goto(PAGE)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tenders')
  await expect(page.getByText('There are no open tenders at the moment.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Closed tenders' })).toHaveCount(0)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Tenders', exact: true })).toHaveCount(0)
})

test('an unknown tender is a 404', async ({ page }) => {
  const response = await page.goto(`${PAGE}/no-such-tender`)
  expect(response?.status()).toBe(404)
})

test('the Media Center menu links to the page', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator(`header a[href="${PAGE}"]`).first()).toHaveAttribute('href', PAGE)
})
