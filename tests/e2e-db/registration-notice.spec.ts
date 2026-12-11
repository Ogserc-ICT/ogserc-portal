import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

import { todayInLagos } from '../../src/lib/documents/consultation'
import { loadAdminAccount, signIn } from './support/auth'

// The registration deadline notice (D-133, D-138). Staff switch it on in Site settings; it is off in
// the migrations' content, so this turns it on for these tests and off again afterwards.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const TEXT = '[Test] Existing operators must register by the deadline.'
const LINK = '/mandate/licensing-and-registration'
const DAYS = 24

/** A date `days` from today in Lagos, as Payload stores a day-only date. */
const lagosDay = (days: number) =>
  new Date(Date.parse(`${todayInLagos()}T12:00:00Z`) + days * 86_400_000).toISOString()

async function setNotice(baseURL: string, notice: Record<string, unknown>) {
  const admin = await signIn(baseURL, await loadAdminAccount())
  try {
    const saved = await admin.post('/api/globals/site-settings', {
      data: { registrationNotice: notice },
    })
    expect(saved.status()).toBe(200)
  } finally {
    await admin.dispose()
  }
}

const dialog = (page: Page) => page.getByRole('dialog', { name: 'Registration deadline' })
const pill = (page: Page) =>
  page.getByRole('button', { name: `Registration deadline: ${DAYS} days left` })

// The notice opens 0.8 s after the page's code starts, which a dev server can take a while to reach;
// saving the settings in the hooks is slow there too.
test.describe.configure({ mode: 'serial', timeout: 120_000 })
const OPENS_WITHIN = { timeout: 20_000 }

test.beforeAll(async ({ baseURL }) => {
  await setNotice(baseURL!, {
    enabled: true,
    deadline: lagosDay(DAYS),
    label: 'Registration deadline',
    text: TEXT,
    actionLabel: 'Register now',
    actionLink: LINK,
  })
})

test.afterAll(async ({ baseURL }) => {
  await setNotice(baseURL!, { enabled: false })
})

test('opens by itself once per visit, with the days left, and focus inside', async ({ page }) => {
  await page.goto('/')
  await expect(dialog(page)).toBeVisible(OPENS_WITHIN)
  await expect(dialog(page)).toContainText(`${DAYS}days left`)
  await expect(dialog(page)).toContainText(TEXT)
  await expect(dialog(page).getByRole('link', { name: 'Register now' })).toHaveAttribute(
    'href',
    LINK,
  )
  await expect(dialog(page).getByRole('button', { name: 'Close' })).toBeFocused()
  // Page scrolling is locked while it is open.
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden')

  await page.keyboard.press('Escape')
  await expect(dialog(page)).toBeHidden()
  await expect(pill(page)).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('')

  // Not again in the same visit.
  await page.reload()
  await expect(pill(page)).toBeVisible(OPENS_WITHIN)
  await page.waitForTimeout(2000)
  await expect(dialog(page)).toBeHidden()
})

test('the pill reopens it; Not now, the close button and a click outside close it; Tab stays inside', async ({
  page,
}) => {
  await page.goto('/')
  await expect(dialog(page)).toBeVisible(OPENS_WITHIN)
  await page.keyboard.press('Escape')

  for (const close of ['Not now', 'Close', 'outside']) {
    await pill(page).click()
    await expect(dialog(page)).toBeVisible(OPENS_WITHIN)
    if (close === 'outside') await page.mouse.click(5, 5)
    else await dialog(page).getByRole('button', { name: close, exact: true }).click()
    await expect(dialog(page), close).toBeHidden()
    await expect(pill(page)).toBeFocused()
  }

  await pill(page).click()
  // Close button, Register now, Not now, then round to the close button again.
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(dialog(page).getByRole('button', { name: 'Not now' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(dialog(page).getByRole('button', { name: 'Close' })).toBeFocused()
})

test('has no WCAG 2.1 AA violations, open or closed', async ({ page }) => {
  await page.goto('/')
  await expect(dialog(page)).toBeVisible(OPENS_WITHIN)
  await page.waitForTimeout(500) // the opening animation
  expect(
    (await new AxeBuilder({ page }).include('#deadline-notice').withTags(WCAG_21_AA).analyze())
      .violations,
  ).toEqual([])
  await page.keyboard.press('Escape')
  expect(
    (await new AxeBuilder({ page }).include('.deadline-pill').withTags(WCAG_21_AA).analyze())
      .violations,
  ).toEqual([])
})

test('does not open by itself for reduced motion; the pill is there', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await context.newPage()
  await page.goto('/')
  await expect(pill(page)).toBeVisible(OPENS_WITHIN)
  await page.waitForTimeout(2000)
  await expect(dialog(page)).toBeHidden()
  await context.close()
})

test('without JavaScript, the days are in the page and the pill links to the action', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/')
  const link = page.getByRole('link', { name: `Registration deadline: ${DAYS} days left` })
  await expect(link).toHaveAttribute('href', LINK)
  await expect(dialog(page)).toBeHidden()
  await context.close()
})

test('the pill stays clear of the footer', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Escape')
  await page.locator('footer').scrollIntoViewIfNeeded()
  await expect(pill(page)).toBeHidden()
})

test('after the deadline it disappears by itself', async ({ page, baseURL }) => {
  await setNotice(baseURL!, {
    enabled: true,
    deadline: lagosDay(-1),
    label: 'Registration deadline',
    text: TEXT,
    actionLabel: 'Register now',
    actionLink: LINK,
  })
  await page.goto('/')
  await expect(page.locator('#deadline-notice')).toHaveCount(0)
  await expect(page.locator('.deadline-pill')).toHaveCount(0)
})
