import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Regulatory Instruments > Energy Caps (FR-TAR-01, FR-TAR-02, D-107). The test database holds no
// tariffs (OGSERC has supplied none), so this checks the page as the live site shows it today; the
// lookup, tables and history are tested with data in tests/e2e-db/energy-caps.spec.ts.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const PATH = '/regulatory-instruments/energy-caps'

test('says no tariffs are published yet, and keeps the documents list', async ({ page }) => {
  await page.goto(PATH)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Energy Caps')
  await expect(page.getByText('No tariffs have been published yet.')).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Energy Caps documents' })).toBeVisible()
  const nav = page.getByRole('navigation', { name: 'Instrument types' })
  await expect(nav.locator('[aria-current="page"]')).toContainText('Energy Caps')
})

test('ignores lookup values it does not offer', async ({ request }) => {
  const response = await request.get(`${PATH}?provider=x&category=1%27%20OR%201%3D1&date=2026-02-30`)
  expect(response.status()).toBe(200)
  expect(await response.text()).not.toContain('Your tariff')
})

test('the menu and quick services link to it', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator(`a[href="${PATH}"]`).first()).toBeAttached()
})

test('no WCAG 2.1 AA violations and no sideways scrolling at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto(PATH)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBe(0)
  const results = await new AxeBuilder({ page }).withTags(WCAG_21_AA).analyze()
  expect(results.violations).toEqual([])
})
