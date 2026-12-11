import { expect, test, type Page } from '@playwright/test'

// The page loading bar (D-138): a click on a link to another page of the site starts it, and it
// finishes when that page arrives. Links within the page and to other sites leave it alone.

const bar = (page: Page) => page.locator('.nav-progress')

/** Records every state the bar passes through, however briefly. */
async function recordStates(page: Page) {
  await page.evaluate(() => {
    const el = document.querySelector('.nav-progress')!
    const states: string[] = []
    ;(window as unknown as { barStates: string[] }).barStates = states
    new MutationObserver(() => states.push(el.getAttribute('data-state') ?? '')).observe(el, {
      attributes: true,
    })
  })
}
/**
 * Waits until React has taken over the bar. On a slow server the page can load, and Next's links
 * work, before the bar's own code runs; a click then would not reach it.
 */
async function waitForBar(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() =>
        Object.keys(document.querySelector('.nav-progress')!).some((key) =>
          key.startsWith('__reactFiber'),
        ),
      ),
    )
    .toBe(true)
}
const states = (page: Page) =>
  page.evaluate(() => (window as unknown as { barStates: string[] }).barStates)

test('a link to another page starts the bar, and it finishes when the page arrives', async ({
  page,
}) => {
  await page.goto('/')
  await expect(bar(page)).toHaveAttribute('data-state', 'idle')
  await expect(bar(page)).toHaveAttribute('aria-hidden', 'true')
  await waitForBar(page)
  // Slow the next page down, so the bar has something to show.
  await page.route('**/media-center/notices**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    await route.continue()
  })
  await recordStates(page)
  await page
    .locator('section[aria-labelledby="public-notices-heading"]')
    .getByRole('link', { name: 'View all notices' })
    .click()
  // The next page is held back a second, and the dev server may first compile it.
  await expect(page).toHaveURL(/\/media-center\/notices$/, { timeout: 30_000 })
  await expect(bar(page)).toHaveAttribute('data-state', 'idle')
  expect(await states(page)).toEqual(['loading', 'done', 'idle'])
})

test('a link within the page does not start it', async ({ page }) => {
  await page.goto('/')
  await waitForBar(page)
  await recordStates(page)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter') // the skip link, to #main
  await expect(page).toHaveURL(/#main$/)
  expect(await states(page)).toEqual([])
})
