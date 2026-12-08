import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Media Center > Photos & Videos (D-116). The public test database has no galleries, so this checks
// the empty page; tests/e2e-db/content-collections.spec.ts checks published and draft galleries and
// that videos load only on play.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const PAGE = '/media-center/photos-and-videos'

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

test('with no galleries, the page says so', async ({ page }) => {
  await page.goto(PAGE)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Photos & Videos')
  await expect(page.getByText('No photos or videos have been published yet.')).toBeVisible()
})

test('an unknown gallery is a 404', async ({ page }) => {
  const response = await page.goto(`${PAGE}/no-such-gallery`)
  expect(response?.status()).toBe(404)
})

test('the Media Center menu links to the page', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator(`header a[href="${PAGE}"]`).first()).toHaveAttribute('href', PAGE)
})
