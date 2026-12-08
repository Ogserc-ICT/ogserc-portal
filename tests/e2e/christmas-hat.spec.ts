import { expect, test } from '@playwright/test'

import { todayInLagos } from '../../src/lib/documents/consultation'
import { isChristmasSeason } from '../../src/lib/season'

// The Christmas hat on the header logo (D-114): there only from 1 December to 6 January, decorative
// only, and the logo link keeps its name.

test('the logo wears the hat only in the Christmas season, hidden from assistive technology', async ({ page }) => {
  await page.goto('/')
  const logo = page.getByRole('link', { name: 'OGSERC, Ogun State Electricity Regulatory Commission: home' })
  await expect(logo).toBeVisible()
  const hat = logo.locator('svg')
  if (isChristmasSeason(todayInLagos())) {
    await expect(hat).toHaveCount(1)
    await expect(hat).toHaveAttribute('aria-hidden', 'true')
    await expect(hat).toHaveCSS('pointer-events', 'none')
  } else {
    await expect(hat).toHaveCount(0)
  }
})
