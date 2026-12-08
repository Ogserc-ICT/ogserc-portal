import { test } from '@playwright/test'
// Temporary: screenshots for review. Delete after use.
test('shots', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [1280, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await page.waitForTimeout(1500)
    await page.screenshot({ path: 'C:/Users/DELLUS~1/AppData/Local/Temp/claude/s/392404583471/scratchpad/home-' + width + '.png' })
  }
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/media-center/notices/stakeholders-meeting-16-december-2026')
  await page.getByRole('region', { name: 'Flyers' }).scrollIntoViewIfNeeded()
  await page.waitForTimeout(1500)
  await page.getByRole('region', { name: 'Flyers' }).screenshot({ path: 'C:/Users/DELLUS~1/AppData/Local/Temp/claude/s/392404583471/scratchpad/flyers.png' })
})
