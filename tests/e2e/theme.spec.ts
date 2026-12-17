import { expect, test } from '@playwright/test'
import { axe } from './support/axe'

import { DARK_THEME_LIVE, THEME_STORAGE_KEY } from '../../src/lib/theme'

// Light and dark themes (FR-WEB-14, D-129, D-135, D-145, D-146). Dark mode is live since D-145 and
// the default since D-146, whatever the device; a saved "light" wins; the switch is in the header bar.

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

test.describe('with dark mode live', () => {
  test.skip(!DARK_THEME_LIVE, 'dark mode is not live')

  test('the site is dark by default, even on a light device and without JavaScript', async ({ browser }) => {
    for (const javaScriptEnabled of [true, false]) {
      const context = await browser.newContext({ colorScheme: 'light', javaScriptEnabled })
      const page = await context.newPage()
      await page.goto('/')
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
      expect(await page.evaluate(rootRole('page'))).toBe('#06231a')
      // The body takes the page colour too, so nothing white shows under a dark page (D-146).
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(6, 35, 26)')
      await context.close()
    }
  })

  test('a saved "light" gives the light theme before the first paint', async ({ page }) => {
    await page.addInitScript((key) => localStorage.setItem(key, 'light'), THEME_STORAGE_KEY)
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    expect(await page.evaluate(rootRole('page'))).toBe('#f1fbf5')
    expect(
      await page.locator('head script').evaluateAll((s) => s.map((el) => el.textContent ?? '')),
    ).toContainEqual(expect.stringContaining(THEME_STORAGE_KEY))
  })

  test('the header switch changes the theme and remembers it on the next page', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('banner').getByRole('button', { name: 'Switch to light theme' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await page.goto('/contact')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect(page.getByRole('banner').getByRole('button', { name: 'Switch to dark theme' })).toBeVisible()
  })

  test('the header switch still works when storage is blocked', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('blocked')
        },
      })
    })
    await page.goto('/')
    // With storage blocked no saved choice can be read, so the page starts dark (D-146).
    await page.getByRole('banner').getByRole('button', { name: 'Switch to light theme' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  })

  // The header, the homepage hero and every page's title band stay dark in light; the rest of the
  // page turns light (owner, D-147).
  for (const path of ['/', '/contact']) {
    test(`in light, ${path} keeps the header and its top band dark`, async ({ page }) => {
      await page.addInitScript((key) => localStorage.setItem(key, 'light'), THEME_STORAGE_KEY)
      await page.goto(path)
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
      const pageColour = (el: Element) => getComputedStyle(el).getPropertyValue('--theme-page').trim()
      expect(await page.locator('header[data-site-header]').evaluate(pageColour)).toBe('#06231a')
      const band = path === '/' ? page.locator('section[aria-roledescription="carousel"]') : page.locator('main section').first()
      expect(await band.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(6, 35, 26)')
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(241, 251, 245)')
      // The switch still offers the theme the page is not in, though the header around it is dark.
      await expect(page.getByRole('banner').getByRole('button', { name: 'Switch to dark theme' })).toBeVisible()
      await expect(page.getByRole('banner').getByRole('button', { name: 'Switch to light theme' })).toBeHidden()
    })
  }

  test('on phones the switch sits just before the Menu button, 44px, and not in the menu', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'The Menu button is for small screens')
    await page.goto('/')
    const toggle = page.getByRole('banner').getByRole('button', { name: /Switch to (light|dark) theme/ })
    const menu = page.getByRole('button', { name: 'Menu', exact: true })
    const [t, m] = [(await toggle.boundingBox())!, (await menu.boundingBox())!]
    expect(t.width).toBeGreaterThanOrEqual(44)
    expect(t.height).toBeGreaterThanOrEqual(44)
    expect(t.x + t.width).toBeLessThanOrEqual(m.x)
    expect(m.x - (t.x + t.width)).toBeLessThan(24)
    expect(Math.abs(t.y + t.height / 2 - (m.y + m.height / 2))).toBeLessThan(2)
    await menu.click()
    await expect(page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: /Switch to/ })).toHaveCount(0)
  })

  // Dark is the default, so every other spec checks dark; here every kind of page is checked in
  // light: no WCAG 2.1 AA violations, no sideways scrolling.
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
    test(`${path} passes axe in light`, async ({ page }) => {
      await page.addInitScript((key) => localStorage.setItem(key, 'light'), THEME_STORAGE_KEY)
      await page.goto(path)
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
      const results = await (await axe(page)).withTags(WCAG_21_AA).analyze()
      expect(results.violations).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    })
  }
})
