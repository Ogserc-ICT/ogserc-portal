import { expect, test, type Page } from '@playwright/test'
import { axe } from './support/axe'

// D-131, D-137: the header pill sticks to the top; once the page has scrolled 40px its background
// shrinks from 72px to 60px on desktop and turns to glass, with transform and opacity only, so
// nothing below it moves.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const header = (page: Page) => page.locator('[data-site-header]')
const mainTop = (page: Page) =>
  page.evaluate(() => document.getElementById('main')!.getBoundingClientRect().top + window.scrollY)

test.describe('Header pill', () => {
  test('marks the header once scrolled, without moving the page below it', async ({ page }) => {
    await page.goto('/')
    await expect(header(page)).not.toHaveAttribute('data-scrolled')
    const before = await mainTop(page)
    const headerHeight = (await header(page).boundingBox())!.height

    await page.evaluate(() => window.scrollTo(0, 400))
    await expect(header(page)).toHaveAttribute('data-scrolled', '')
    expect(await mainTop(page)).toBe(before)
    expect((await header(page).boundingBox())!.height).toBe(headerHeight)

    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(header(page)).not.toHaveAttribute('data-scrolled')
  })

  test('stays at the top of the window while scrolling', async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => window.scrollTo(0, 1200))
    await expect(header(page)).toHaveAttribute('data-scrolled', '')
    // The utility bar (desktop) scrolls away; the pill itself stays in view.
    const logo = header(page).getByRole('link', { name: /OGSERC.*home/ })
    const box = (await logo.boundingBox())!
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeLessThan(80)
  })

  test('on desktop the pill background shrinks to 60px, by transform only', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'The pill shrinks from 1024px')
    await page.goto('/')
    const pill = header(page).locator('.header-pill')
    expect((await pill.boundingBox())!.height).toBe(72)
    await page.evaluate(() => window.scrollTo(0, 400))
    await expect.poll(async () => Math.round((await pill.boundingBox())!.height)).toBe(60)
    await expect(header(page).locator('.header-pill-glass')).toHaveCSS('opacity', '1')
  })

  test('on phones everything in the pill stays inside it', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'The Menu button shows below 1024px')
    await page.goto('/')
    for (const width of [320, 359, 360, 375, 383, 384, 390, 430]) {
      await page.setViewportSize({ width, height: 780 })
      const pill = (await header(page).locator('.header-pill').boundingBox())!
      const menu = (await header(page).getByRole('button', { name: 'Menu' }).boundingBox())!
      expect(menu.x + menu.width, `at ${width}px`).toBeLessThanOrEqual(pill.x + pill.width - 7)
      expect(Math.min(menu.width, menu.height), `at ${width}px`).toBeGreaterThanOrEqual(44)
    }
  })

  test('has no WCAG 2.1 AA violations, scrolled or not', async ({ page }) => {
    await page.goto('/')
    for (const y of [0, 400]) {
      await page.evaluate((top) => window.scrollTo(0, top), y)
      const results = await (await axe(page))
        .include('[data-site-header]')
        .withTags(WCAG_21_AA)
        .analyze()
      expect(results.violations, `scrolled to ${y}`).toEqual([])
    }
  })
})
