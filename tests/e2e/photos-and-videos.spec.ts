import { expect, test } from '@playwright/test'
import { axe } from './support/axe'

// Media Center > Photos & Videos (D-116, D-154). The public test database has no galleries, but its
// news stories have photographs, which show here; tests/e2e-db/content-collections.spec.ts checks
// categories, pages of photos, drafts, and that videos load only on play.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const PAGE = '/media-center/photos-and-videos'

for (const width of [360, 1280]) {
  test(`${PAGE} at ${width}px: no WCAG 2.1 AA violations and no sideways scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(PAGE)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBe(0)
    const results = await (await axe(page)).withTags(WCAG_21_AA).analyze()
    expect(results.violations).toEqual([])
  })
}

test('all photos shows the news stories’ photographs, each linking to its story', async ({ page }) => {
  await page.goto(PAGE)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Photos & Videos')
  await expect(page.getByRole('heading', { level: 2, name: 'All Photos' })).toBeVisible()
  const photo = page.getByRole('link', { name: /opens larger/ }).first()
  await photo.click()
  const viewer = page.getByRole('dialog')
  await expect(viewer.getByRole('link', { name: /^From: / })).toHaveAttribute('href', /^\/media-center\/news\//)
  await page.keyboard.press('Escape')
  await expect(photo).toBeFocused()
})

test('an unknown category or page shows all photos', async ({ page }) => {
  const response = await page.goto(`${PAGE}?category=no-such&page=999`)
  expect(response?.status()).toBe(200)
  await expect(page.getByRole('heading', { level: 2, name: 'All Photos' })).toBeVisible()
})

test('an unknown gallery is a 404', async ({ page }) => {
  const response = await page.goto(`${PAGE}/no-such-gallery`)
  expect(response?.status()).toBe(404)
})

test('the Media Center menu links to the page', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator(`header a[href="${PAGE}"]`).first()).toHaveAttribute('href', PAGE)
})
