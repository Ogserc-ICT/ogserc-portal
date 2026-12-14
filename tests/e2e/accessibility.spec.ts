import { expect, test, type Page } from '@playwright/test'

import { THEME_STORAGE_KEY } from '../../src/lib/theme'

// Step 11 accessibility pass (D-148, docs/accessibility-review.md): what axe cannot check. Every
// page type: the keyboard reaches everything with a visible focus ring and never gets stuck; one
// h1 and no skipped heading levels; a page title of its own; no sideways scrolling when the visitor
// sets larger text or wider text spacing. axe itself runs in each page's own spec.

const pageTypes = [
  '/',
  '/about',
  '/regulatory-instruments',
  '/regulatory-instruments/orders-and-directives',
  '/regulatory-instruments/orders-and-directives/ogserc-ord-2026-002',
  '/regulatory-instruments/consultation/ogserc-cp-2026-001',
  '/mandate/licensing-and-registration',
  '/licences',
  '/licences/verify',
  '/media-center/news',
  '/media-center/news/ogserc-visits-nerc',
  '/media-center/notices/stakeholders-meeting-16-december-2026',
  '/resources/downloads',
  '/faqs',
  '/contact',
  '/search?q=consultation',
  '/privacy-policy',
  '/no-such-page',
]

const DEFAULT_TITLE = 'Ogun State Electricity Regulatory Commission (OGSERC)'

/** Shows content the scroll reveal holds back, so every element can be measured (D-145). */
async function revealAll(page: Page) {
  await page.waitForSelector('html[data-reveal-ready]', { state: 'attached', timeout: 5_000 }).catch(() => undefined)
  await page.evaluate(() => {
    for (const el of Array.from(document.querySelectorAll('.reveal-pending, .rule-pending'))) {
      el.classList.remove('reveal-pending', 'rule-pending')
    }
  })
}

type Stop = { id: string; label: string; ring: boolean }

/** Presses Tab until focus comes back round to the skip link, recording each stop. */
async function tabRound(page: Page): Promise<Stop[]> {
  const stops: Stop[] = []
  for (let i = 0; i < 300; i++) {
    await page.keyboard.press('Tab')
    const stop = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null
      // nextjs-portal: the development server's own badge (not in the production build CI tests).
      if (!el || el === document.body || el.tagName === 'NEXTJS-PORTAL') return null
      const w = window as unknown as { stopCount?: number }
      if (!el.dataset.stop) el.dataset.stop = String((w.stopCount = (w.stopCount ?? 0) + 1))
      const style = getComputedStyle(el)
      const outline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2
      const shadow = style.boxShadow !== 'none' && style.boxShadow !== ''
      // Focus inside a frame (the PDF preview) is on a control of the frame's own document, which
      // draws its own ring (Chrome's PDF viewer does); no CSS in this page can match it (D-148).
      if (el.tagName === 'IFRAME') return { id: el.dataset.stop, label: 'iframe', ring: true }
      const label = (el.getAttribute('aria-label') ?? el.innerText ?? el.tagName).replace(/\s+/g, ' ').trim().slice(0, 50)
      return { id: el.dataset.stop, label: `${el.tagName.toLowerCase()} "${label}"`, ring: outline || shadow }
    })
    if (!stop) continue
    if (stops.length > 0 && stop.label.includes('Skip to main content')) return stops
    // The same element three times in a row: focus is stuck.
    if (stops.length >= 2 && stops.at(-1)!.id === stop.id && stops.at(-2)!.id === stop.id) {
      throw new Error(`Keyboard trap at ${stop.label}`)
    }
    stops.push(stop)
  }
  throw new Error(`Focus did not come back to the skip link after ${stops.length} stops`)
}

for (const path of pageTypes) {
  test.describe(path, () => {
    test('the keyboard reaches the whole page with a visible focus ring, from the skip link round to it again', async ({
      page,
    }) => {
      await page.goto(path)
      await revealAll(page)
      const stops = await tabRound(page)
      expect(stops[0].label).toContain('Skip to main content')
      expect(stops.length).toBeGreaterThan(10)
      expect(stops.filter((s) => !s.ring).map((s) => s.label)).toEqual([])
    })

    test('has one h1, no skipped heading levels and a title of its own', async ({ page }) => {
      await page.goto(path)
      await page.waitForLoadState('load')
      const headings = await page.evaluate(() =>
        Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'))
          .filter((h) => !h.closest('dialog:not([open]), [hidden], [aria-hidden="true"], [inert]'))
          .filter((h) => getComputedStyle(h).display !== 'none')
          .map((h) => ({ level: Number(h.tagName[1]), text: (h.textContent ?? '').trim() })),
      )
      expect(headings.filter((h) => h.level === 1)).toHaveLength(1)
      expect(headings[0].level).toBe(1)
      const skips = headings.filter((h, i) => i > 0 && h.level > headings[i - 1].level + 1).map((h) => `h${h.level} ${h.text}`)
      expect(skips).toEqual([])
      await expect(page.locator('html')).toHaveAttribute('lang', 'en-NG')
      // The homepage keeps the site's name; every other page names itself, also after the 404
      // page renders again in the browser (D-148).
      if (path !== '/') await expect(page).not.toHaveTitle(DEFAULT_TITLE)
    })

    test('text spacing widened as WCAG 1.4.12 allows causes no sideways scrolling', async ({ page }) => {
      await page.goto(path)
      await revealAll(page)
      await page.addStyleTag({
        content:
          '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important } p { margin-bottom: 2em !important }',
      })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    })
  })
}

// Larger text set in the browser (WCAG 1.4.4): Chromium's own default font size, as its settings
// page sets it ("Large" 20px, "Very large" 24px). The breakpoints are in rem, so they move with the
// text; the header's Menu word hides by rem and its controls stay 44px, so the header fits (D-148).
// Phones at 360px up to "Very large"; desktop at twice the normal size.
for (const [size, project] of [[20, 'mobile'], [24, 'mobile'], [32, 'desktop']] as const) {
  test(`with the browser's text at ${size}px nothing scrolls sideways`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== project, `checked on ${project}`)
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Page.enable')
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: size, fixed: Math.round((size * 13) / 16) } })
    for (const path of ['/', '/about', '/mandate/licensing-and-registration', '/media-center/news', '/contact', '/licences']) {
      await page.goto(path)
      await revealAll(page)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow, `${path} at ${size}px`).toBe(0)
    }
    // The Menu button keeps its name when its word is hidden.
    await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeVisible()
  })
}

test('focus is visible in the light theme too, including in the dark header', async ({ page }) => {
  await page.addInitScript((key) => localStorage.setItem(key, 'light'), THEME_STORAGE_KEY)
  for (const path of ['/', '/contact', '/regulatory-instruments/orders-and-directives/ogserc-ord-2026-002']) {
    await page.goto(path)
    await revealAll(page)
    const stops = await tabRound(page)
    expect(stops.filter((s) => !s.ring).map((s) => s.label), path).toEqual([])
  }
})
