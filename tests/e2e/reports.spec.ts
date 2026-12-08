import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Resources > Reports & Publications and Statistics (D-117). The public test database has no
// reports, so this checks the empty pages; tests/e2e-db/content-collections.spec.ts checks
// published and draft reports, the filters and the statistics page.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const REPORTS = '/resources/reports-and-publications'
const STATISTICS = '/resources/statistics'

for (const path of [REPORTS, STATISTICS]) {
  for (const width of [360, 1280]) {
    test(`${path} at ${width}px: no WCAG 2.1 AA violations and no sideways scrolling`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(path)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow).toBe(0)
      const results = await new AxeBuilder({ page }).withTags(WCAG_21_AA).analyze()
      expect(results.violations).toEqual([])
    })
  }
}

test('with no reports, both pages say so', async ({ page }) => {
  await page.goto(REPORTS)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Reports & Publications')
  await expect(page.getByText('No reports or publications have been published yet.')).toBeVisible()
  // With nothing to filter, the filters stay out of the way.
  await expect(page.getByRole('search')).toHaveCount(0)
  await page.goto(STATISTICS)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Statistics')
  await expect(page.getByText('No statistics have been published yet.')).toBeVisible()
})

test('an unknown report is a 404', async ({ page }) => {
  const response = await page.goto(`${REPORTS}/no-such-report`)
  expect(response?.status()).toBe(404)
})

test('the Resources menu links to both pages', async ({ page }) => {
  await page.goto('/')
  for (const path of [REPORTS, STATISTICS]) {
    await expect(page.locator(`header a[href="${path}"]`).first()).toHaveAttribute('href', path)
  }
})
