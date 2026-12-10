import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { DARK_THEME_LIVE, THEME_STORAGE_KEY } from '../../src/lib/theme'

// Light and dark themes (FR-WEB-14, D-129, D-135). Until DARK_THEME_LIVE, the site stays light for
// everyone and /design-system previews both themes and the switch.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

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
    const toDark = page.getByRole('button', { name: 'Switch to dark theme' })
    await expect(toDark).toBeVisible()
    const box = (await toDark.boundingBox())!
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)

    await toDark.click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeFocused()
    expect(await page.evaluate((key) => localStorage.getItem(key), THEME_STORAGE_KEY)).toBe('dark')

    await page.getByRole('button', { name: 'Switch to light theme' }).press('Enter')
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
    await page.getByRole('button', { name: 'Switch to dark theme' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  })

  for (const width of [360, 1280]) {
    test(`both theme panels pass axe at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/design-system')
      await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible()
      const results = await new AxeBuilder({ page })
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
