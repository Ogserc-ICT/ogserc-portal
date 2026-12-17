import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'

/**
 * Pauses the hero slideshow where it rotates, so no crossfade starts during the scan (a scan mid-fade
 * measures text over a half-blended background, D-150). The button is clicked in the page, not with the
 * mouse: no pointerdown, so an open menu stays open, and keyboard focus does not move.
 */
async function pauseSlideshow(page: Page): Promise<void> {
  const carousel = page.locator('[aria-roledescription="carousel"]')
  if ((await carousel.count()) === 0) return
  await page.waitForSelector('[aria-roledescription="carousel"][data-hydrated]', { state: 'attached', timeout: 5_000 }).catch(() => undefined)
  const pause = carousel.getByRole('button', { name: 'Pause slideshow' })
  if ((await pause.count()) === 0) return
  await pause.evaluate((button: HTMLButtonElement) => button.click())
  await carousel.getByRole('button', { name: 'Play slideshow' }).waitFor({ state: 'attached', timeout: 5_000 })
}

/**
 * An axe scan of the whole page as visitors finally see it (D-145).
 *
 * The scroll reveal hides content that starts below the screen (opacity 0) until it scrolls into
 * view, and axe skips hidden content, so a scan straight after load would not check the contrast of
 * most of an inner page. This waits for the reveal to have run (where the page has it), pauses a
 * rotating slideshow, shows everything still waiting, lets running animations (and a crossfade in
 * progress) finish, then hands back the usual AxeBuilder.
 */
export async function axe(page: Page): Promise<AxeBuilder> {
  await pauseSlideshow(page)
  await page.waitForSelector('html[data-reveal-ready]', { state: 'attached', timeout: 5_000 }).catch(() => undefined)
  await page.evaluate(async () => {
    for (const el of Array.from(document.querySelectorAll('.reveal-pending, .rule-pending'))) {
      el.classList.remove('reveal-pending', 'rule-pending')
    }
    const finite = document
      .getAnimations()
      .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity && a.playState === 'running')
    await Promise.all(finite.map((a) => a.finished.catch(() => undefined)))
  })
  return new AxeBuilder({ page })
}
