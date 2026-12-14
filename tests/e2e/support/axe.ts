import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'

/**
 * An axe scan of the whole page as visitors finally see it (D-145).
 *
 * The scroll reveal hides content that starts below the screen (opacity 0) until it scrolls into
 * view, and axe skips hidden content, so a scan straight after load would not check the contrast of
 * most of an inner page. This waits for the reveal to have run (where the page has it), shows
 * everything still waiting, lets running animations finish, then hands back the usual AxeBuilder.
 */
export async function axe(page: Page): Promise<AxeBuilder> {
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
