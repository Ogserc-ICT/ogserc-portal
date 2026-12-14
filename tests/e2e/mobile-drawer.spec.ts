import { expect, test, type Page } from '@playwright/test'

import { DARK_THEME_LIVE } from '../../src/lib/theme'

// D-036, D-131: below lg, a compact header pill (crest, logo, Menu button) and a full-screen menu
// that slides down from the top. It keeps D-036's dialog behaviour (focus trap, Escape, scroll lock).

const menuButton = (page: Page) => page.getByRole('button', { name: 'Menu', exact: true })
const drawer = (page: Page) => page.getByRole('dialog', { name: 'Menu' })
const closeButton = (page: Page) => drawer(page).getByRole('button', { name: 'Close menu' })

const pageOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test.describe('Mobile header and drawer', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'The drawer is used below 1024px')
    await page.goto('/')
  })

  for (const width of [320, 360]) {
    test(`the header at ${width}px shows the logo, crest and Menu button only, without overflow`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 780 })
      const header = page.locator('header')
      await expect(header.getByRole('link', { name: /OGSERC.*home/ })).toBeVisible()
      await expect(header.getByRole('img', { name: 'Ogun State Government crest' })).toBeVisible()
      await expect(menuButton(page)).toBeVisible()
      await expect(
        header.getByText('Ogun State Electricity Regulatory Commission', { exact: true }),
      ).toBeHidden()
      await expect(page.getByRole('navigation', { name: 'Utility' })).toHaveCount(0)
      expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
    })
  }

  test('opens with focus inside, and the Menu button reports it', async ({ page }) => {
    await menuButton(page).click()
    await expect(drawer(page)).toBeVisible()
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true')
    await expect(closeButton(page)).toBeFocused()
    // It fills the screen once it has slid down.
    await expect.poll(async () => (await drawer(page).boundingBox())?.y).toBe(0)
    const box = (await drawer(page).boundingBox())!
    expect(box.x).toBe(0)
    expect(box.width).toBe(page.viewportSize()!.width)
  })

  test('traps focus: Tab and Shift+Tab wrap inside the drawer', async ({ page }) => {
    await menuButton(page).click()
    await expect(closeButton(page)).toBeFocused()

    // The menu's own header pill starts with the home link; the last control is the theme switch
    // at the foot of the menu (D-145), or the email address while dark mode is off (D-137).
    // Shift+Tab from the first wraps to the last.
    const home = drawer(page).getByRole('link', { name: /OGSERC.*home/ })
    const last = DARK_THEME_LIVE
      ? drawer(page).getByRole('button', { name: /Switch to (dark|light) theme/ })
      : drawer(page).getByRole('link', { name: /@/ })
    await page.keyboard.press('Shift+Tab')
    await expect(home).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(last).toBeFocused()

    await page.keyboard.press('Tab')
    await expect(home).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(closeButton(page)).toBeFocused()

    // Walk forwards through every control; focus never leaves the drawer.
    for (let i = 0; i < 15; i++) {
      await page.keyboard.press('Tab')
      expect(await page.evaluate(() => !!document.activeElement?.closest('#mobile-menu'))).toBe(
        true,
      )
    }
  })

  test('Escape closes it and returns focus to the Menu button', async ({ page }) => {
    await menuButton(page).click()
    await page.keyboard.press('Escape')
    await expect(drawer(page)).toBeHidden()
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false')
    await expect(menuButton(page)).toBeFocused()
  })

  test('the close button and Escape close it, returning focus to the Menu button', async ({
    page,
  }) => {
    await menuButton(page).click()
    await closeButton(page).click()
    await expect(drawer(page)).toBeHidden()
    await expect(menuButton(page)).toBeFocused()

    await menuButton(page).click()
    await expect(drawer(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(drawer(page)).toBeHidden()
    await expect(menuButton(page)).toBeFocused()
  })

  test('shows the phone number and email address from the contact details', async ({ page }) => {
    await menuButton(page).click()
    await expect(drawer(page).getByRole('link', { name: /^\+?[\d\s]+$/ })).toHaveAttribute(
      'href',
      /^tel:\+?\d+$/,
    )
    await expect(drawer(page).getByRole('link', { name: /@/ })).toHaveAttribute('href', /^mailto:/)
  })

  test('locks page scrolling while open and restores it on close', async ({ page }) => {
    await menuButton(page).click()
    await expect(drawer(page)).toBeVisible()
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe(
      'hidden',
    )
    await page.mouse.move(350, 400)
    await page.mouse.wheel(0, 800)
    await page.waitForTimeout(300)
    expect(await page.evaluate(() => window.scrollY)).toBe(0)

    await page.keyboard.press('Escape')
    await page.mouse.wheel(0, 800)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  })

  test('a link in the drawer navigates and closes it', async ({ page }) => {
    await menuButton(page).click()
    await drawer(page).getByRole('link', { name: 'FAQs' }).click()
    await expect(page).toHaveURL(/\/faqs$/)
    await expect(drawer(page)).toBeHidden()
  })

  test('works without the slide animation (no @starting-style or allow-discrete)', async ({
    page,
  }) => {
    // A browser without @starting-style or `transition-behavior: allow-discrete` runs no
    // transition at all (an unknown keyword drops the whole declaration). Removing the
    // transitions reproduces that: the menu must be fully open, then fully gone, at once.
    await page.addStyleTag({
      content: '.menu-sheet, .menu-sheet::backdrop { transition: none !important; }',
    })
    await menuButton(page).click()
    const box = await drawer(page).boundingBox()
    expect(box?.x).toBe(0)
    expect(box?.y).toBe(0)
    expect(box?.width).toBe(page.viewportSize()!.width)
    await expect(closeButton(page)).toBeFocused()

    await page.keyboard.press('Escape')
    expect(await drawer(page).isVisible()).toBe(false)
    await expect(menuButton(page)).toBeFocused()
  })
})
