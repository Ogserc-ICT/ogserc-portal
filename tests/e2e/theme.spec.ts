import { expect, test, type Page } from '@playwright/test'
import { axe } from './support/axe'

import { DARK_THEME_LIVE, THEME_STORAGE_KEY } from '../../src/lib/theme'

// Light and dark themes (FR-WEB-14, D-129, D-135, D-145). Dark mode is live since D-145: the site
// follows the device, a saved choice wins, and the switch is in the header and the phone menu.
// /design-system previews both themes side by side.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

const main = (page: Page) => page.getByRole('main')

const rootRole = (role: string) =>
  `getComputedStyle(document.documentElement).getPropertyValue('--theme-${role}').trim()`

test.describe('while dark mode is not live', () => {
  test.skip(DARK_THEME_LIVE, 'dark mode is live')

  test('a dark device setting and a saved choice leave the site light', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.addInitScript((key) => localStorage.setItem(key, 'dark'), THEME_STORAGE_KEY)
    await page.goto('/')
    const html = page.locator('html')
    await expect(html).not.toHaveAttribute('data-theme')
    await expect(html).not.toHaveClass(/theme-auto/)
    expect(await page.evaluate(rootRole('page'))).toBe('#f1fbf5')
    expect(
      await page.locator('head script').evaluateAll((s) => s.map((el) => el.textContent ?? '')),
    ).not.toContainEqual(expect.stringContaining(THEME_STORAGE_KEY))
  })
})

test.describe('with dark mode live', () => {
  test.skip(!DARK_THEME_LIVE, 'dark mode is not live')

  test('the site follows a dark device setting, before the first paint', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/')
    await expect(page.locator('html')).toHaveClass(/theme-auto/)
    expect(await page.evaluate(rootRole('page'))).toBe('#06231a')
    expect(
      await page.locator('head script').evaluateAll((s) => s.map((el) => el.textContent ?? '')),
    ).toContainEqual(expect.stringContaining(THEME_STORAGE_KEY))
  })

  test('a light device setting gives the light theme', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/about')
    expect(await page.evaluate(rootRole('page'))).toBe('#f1fbf5')
  })

  test('a saved choice wins over the device setting', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.addInitScript((key) => localStorage.setItem(key, 'light'), THEME_STORAGE_KEY)
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    expect(await page.evaluate(rootRole('page'))).toBe('#f1fbf5')
  })

  test('the header switch changes the theme and remembers it on the next page', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'On phones the switch is in the menu (next test)')
    await page.goto('/')
    await page.getByRole('banner').getByRole('button', { name: 'Switch to dark theme' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.goto('/contact')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.getByRole('banner').getByRole('button', { name: 'Switch to light theme' })).toBeVisible()
  })

  test('the phone menu has the switch', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'The phone menu is for small screens')
    await page.goto('/')
    // On phones the header shows only the menu button, not a second switch.
    await expect(page.getByRole('banner').getByRole('button', { name: /Switch to/ })).toHaveCount(0)
    await page.getByRole('button', { name: 'Menu', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Menu' })
    await dialog.getByRole('button', { name: 'Switch to dark theme' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(dialog.getByRole('button', { name: 'Switch to light theme' })).toBeFocused()
  })

  // Every kind of page in dark: no WCAG 2.1 AA violations, no sideways scrolling.
  for (const path of [
    '/',
    '/about',
    '/about/structure',
    '/regulatory-instruments',
    '/regulatory-instruments/orders-and-directives',
    '/mandate/licensing-and-registration',
    '/licences',
    '/media-center/news',
    '/media-center/notices',
    '/media-center/events',
    '/resources/downloads',
    '/contact',
    '/search?q=consultation',
    '/privacy-policy',
    '/no-such-page',
  ]) {
    test(`${path} passes axe in dark`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'dark' })
      await page.goto(path)
      const results = await (await axe(page)).withTags(WCAG_21_AA).analyze()
      expect(results.violations).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    })
  }
})

test.describe('/design-system theme preview', () => {
  test('shows both themes side by side, whatever the device setting', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/design-system')
    await expect(page.getByTestId('theme-sample-light')).toHaveCSS(
      'background-color',
      'rgb(241, 251, 245)',
    )
    await expect(page.getByTestId('theme-sample-dark')).toHaveCSS(
      'background-color',
      'rgb(6, 35, 26)',
    )
  })

  test('the switch names the theme it offers, is 44px, and changes and remembers the theme', async ({
    page,
  }) => {
    await page.goto('/design-system')
    const toDark = main(page).getByRole('button', { name: 'Switch to dark theme' })
    await expect(toDark).toBeVisible()
    const box = (await toDark.boundingBox())!
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)

    await toDark.click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(main(page).getByRole('button', { name: 'Switch to light theme' })).toBeFocused()
    expect(await page.evaluate((key) => localStorage.getItem(key), THEME_STORAGE_KEY)).toBe('dark')

    await main(page).getByRole('button', { name: 'Switch to light theme' }).press('Enter')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    expect(await page.evaluate((key) => localStorage.getItem(key), THEME_STORAGE_KEY)).toBe('light')
  })

  test('still switches when storage is blocked', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('blocked')
        },
      })
    })
    await page.goto('/design-system')
    await main(page).getByRole('button', { name: 'Switch to dark theme' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  })

  for (const width of [360, 1280]) {
    test(`both theme panels pass axe at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/design-system')
      await expect(main(page).getByRole('button', { name: 'Switch to dark theme' })).toBeVisible()
      const results = await (await axe(page))
        .withTags(WCAG_21_AA)
        .include('[aria-labelledby="ds-themes"]')
        .analyze()
      expect(results.violations).toEqual([])
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true)
    })
  }
})
