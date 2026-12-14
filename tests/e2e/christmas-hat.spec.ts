import { expect, test } from '@playwright/test'

import { todayInLagos } from '../../src/lib/documents/consultation'
import { isChristmasSeason } from '../../src/lib/season'

// The Christmas hat on the header logo (D-114, D-134): there only from 1 December to 6 January,
// decorative only, sitting on the wordmark's top-left corner, and the logo link keeps its name.

test('the logo wears the hat only in the Christmas season, hidden from assistive technology', async ({
  page,
}) => {
  await page.goto('/')
  const logo = page.getByRole('link', {
    name: 'OGSERC, Ogun State Electricity Regulatory Commission: home',
  })
  await expect(logo).toBeVisible()
  const hat = logo.locator('img[src*="santa-hat"]')
  if (isChristmasSeason(todayInLagos())) {
    await expect(hat).toHaveCount(1)
    await expect(hat).toHaveAttribute('alt', '')
    await expect(hat).toHaveAttribute('aria-hidden', 'true')
    await expect(hat).toHaveCSS('pointer-events', 'none')
    // Loaded, and on the "O": over the wordmark's left end, its top above the wordmark.
    expect(
      await hat.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
    ).toBe(true)
    // The visible wordmark: the white one in dark, the green one in light.
    const wordmark = (await logo
      .locator('img:not([src*="santa-hat"]):visible')
      .first()
      .boundingBox())!
    const box = (await hat.boundingBox())!
    expect(box.width).toBeCloseTo(wordmark.width * 0.205, 0)
    expect(box.x).toBeLessThan(wordmark.x + wordmark.width * 0.2)
    expect(box.y).toBeLessThan(wordmark.y)
  } else {
    await expect(hat).toHaveCount(0)
  }
})
