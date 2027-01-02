import { expect, test } from '@playwright/test'

import { SEASONAL_LIGHTS } from '../../src/lib/season'

// D-164: the lights above the header, switched by hand in src/lib/season.ts. Desktop only,
// decorative, and they push the header down instead of covering it.

test('the lights hang above the header on desktop and cover nothing', async ({ page }, testInfo) => {
  await page.goto('/about')
  const lights = page.locator('[data-seasonal-lights]')
  if (!SEASONAL_LIGHTS) {
    await expect(lights).toHaveCount(0)
    return
  }
  await expect(lights).toHaveAttribute('data-seasonal-lights', SEASONAL_LIGHTS)
  await expect(lights).toHaveAttribute('aria-hidden', 'true')
  if (testInfo.project.name === 'mobile') {
    await expect(lights).toBeHidden()
    return
  }
  const strip = (await lights.boundingBox())!
  const header = (await page.locator('[data-site-header]').boundingBox())!
  expect(strip.y).toBe(0)
  expect(strip.width).toBe(await page.evaluate(() => document.documentElement.clientWidth))
  expect(header.y).toBeGreaterThanOrEqual(strip.y + strip.height)

  // They scroll away with the page; the header then sticks as usual.
  await page.evaluate(() => window.scrollTo(0, 600))
  await expect(lights).not.toBeInViewport()
  await expect(page.locator('[data-site-header]')).toBeInViewport()

  await page.emulateMedia({ media: 'print' })
  await expect(lights).toBeHidden()
})
