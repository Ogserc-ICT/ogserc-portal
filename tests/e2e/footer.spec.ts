import { expect, test, type Page } from '@playwright/test'
import { axe } from './support/axe'

// FR-WEB-12 / D-131, D-137, D-163: the footer's decorative pylon outline and Adire pattern. Text
// contrast over their lightest part is checked by calculation in tests/unit/theme-tokens.spec.ts.
// These tests check everything that can be checked in the browser.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const footer = (page: Page) => page.getByRole('contentinfo')

test.describe('Footer decoration', () => {
  for (const width of [360, 1280]) {
    test(`at ${width}px: decorative, behind the text, and no horizontal overflow`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      // The Next.js dev-tools badge (development only) is fixed over the bottom-left corner.
      await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
      for (const decoration of ['footer > svg', 'footer > [data-adire]']) {
        const layer = page.locator(decoration)
        await expect(layer).toHaveAttribute('aria-hidden', 'true')
        await expect(layer).toHaveCSS('pointer-events', 'none')
        await expect(layer).toHaveCSS('z-index', '-1')
      }
      // The Adire pattern shows at every width and fills the whole footer.
      const adire = await page.locator('footer > [data-adire]').boundingBox()
      const whole = await footer(page).boundingBox()
      expect(adire?.width).toBeCloseTo(whole?.width ?? 0, 0)
      expect(adire?.height).toBeCloseTo(whole?.height ?? 0, 0)

      // Every footer link is the element actually hit at its centre: the pattern never covers it.
      await footer(page).scrollIntoViewIfNeeded()
      const links = await footer(page).getByRole('link').all()
      for (const link of links) {
        await link.scrollIntoViewIfNeeded()
        const onTop = await link.evaluate((el) => {
          const r = el.getBoundingClientRect()
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
          return !!hit && (hit === el || el.contains(hit))
        })
        expect(onTop, (await link.textContent()) ?? '').toBe(true)
      }

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })
  }

  test('the footer has no WCAG 2.1 AA violations', async ({ page }) => {
    await page.goto('/')
    const results = await (await axe(page)).include('footer').withTags(WCAG_21_AA).analyze()
    expect(results.violations).toEqual([])
  })
})
