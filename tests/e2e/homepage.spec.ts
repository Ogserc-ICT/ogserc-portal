import { expect, test } from '@playwright/test'
import { axe } from './support/axe'

import { waitForSettledPage } from './support/settle'

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

// The design's order (FR-WEB-02, D-132), after the hero (which holds the page's only h1, and one h2
// per slide). The registration deadline notice's heading is in a dialog, not a section (D-133).
const SECTION_HEADINGS = ['Quick services', 'Latest updates', 'Public notices', 'Contact us']

const NOTICE_PATH = '/media-center/notices/commencement-of-operations-and-mandatory-registration'
const STORY_PATH = '/media-center/news/ogserc-visits-nerc'
const CONSULTATION_PATH = '/regulatory-instruments/consultation/ogserc-cp-2026-001'

test.describe('Homepage', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('has header, main, and footer landmarks with sections in FR-WEB-02 order', async ({
    page,
  }) => {
    await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.getByRole('contentinfo')).toBeVisible()

    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { level: 1 })).toHaveCount(1)
    const sectionHeadings = main.locator(
      'h2:not([aria-roledescription="carousel"] h2):not(dialog h2)',
    )
    await expect(sectionHeadings).toHaveText(SECTION_HEADINGS)
  })

  test('hero has the h1, and the visible slide has a headline and exactly one primary action', async ({
    page,
  }) => {
    const hero = page.getByRole('region', { name: 'Highlights' })
    await expect(hero.getByRole('heading', { level: 1 })).toBeVisible()
    const current = hero.locator('[aria-roledescription="slide"]:not([inert])')
    await expect(current).toHaveCount(1)
    // The stakeholders meeting slide leads (migration 20261208_085100), then the photographs.
    await expect(current.getByRole('heading', { level: 2 })).toHaveText(
      'Stakeholders meeting on 16 December',
    )
    await expect(current.getByRole('link')).toHaveCount(1)
    await expect(current.getByRole('link')).toHaveAccessibleName(
      'See the details of the stakeholders meeting',
    )
  })

  test('holds the stakeholders meeting slide: one slide, no Pause button, no rotation', async ({
    page,
  }) => {
    // Site Settings "Show only the first slide" (migration 20261208_110100, D-112). The slideshow
    // itself is tested with the hold lifted (tests/e2e-db/hero-unhold.spec.ts).
    await page.clock.install()
    await page.goto('/')
    const hero = page.getByRole('region', { name: 'Highlights' })
    await expect(page.locator('[aria-roledescription="carousel"][data-hydrated]')).toBeAttached()
    const slides = hero.locator('[aria-roledescription="slide"]')
    await expect(slides).toHaveCount(1)
    await expect(slides.first()).toHaveAttribute('aria-label', '1 of 1')
    await expect(hero.getByRole('button')).toHaveCount(0)
    await page.clock.fastForward(20_000)
    await expect(slides.first().getByRole('heading', { level: 2 })).toHaveText(
      'Stakeholders meeting on 16 December',
    )
  })

  test('has the OGSERC favicon and home-screen icon', async ({ page, request }) => {
    for (const rel of ['icon', 'apple-touch-icon']) {
      const href = await page.locator(`link[rel="${rel}"]`).first().getAttribute('href')
      expect(href, rel).toBeTruthy()
      const response = await request.get(href ?? '')
      expect(response.status(), rel).toBe(200)
      expect(response.headers()['content-type'], rel).toBe('image/png')
    }
  })

  // The five SRS services, then Registered Operators (D-088).
  test('quick services list the six services', async ({ page }) => {
    const services = page
      .locator('section[aria-labelledby="quick-services-heading"]')
      .getByRole('link')
    await expect(services).toHaveText([
      'Consumer Complaint',
      'Licences',
      'Regulatory Instruments',
      'Energy Caps',
      'FAQs',
      'Registered Operators',
    ])
  })

  // Every homepage section now holds real OGSERC content (D-062); sample text must not return.
  test('shows no placeholder content', async ({ page }) => {
    await expect(page.getByText(/OGSERC to supply|\[Sample/)).toHaveCount(0)
  })

  test('the first slide shows its text', async ({ page }) => {
    // The stakeholders meeting slide, held first (D-112).
    await expect(
      page.getByText(
        "On the draft Order on the State's Grid and Electricity Market. Wednesday, 10:00 am, Kuto, Abeokuta.",
      ),
    ).toBeVisible()
  })

  test('public notices are listed newest first: the stakeholders meeting, the consultation, Order 002, the registration notice, then the forms', async ({
    page,
  }) => {
    const section = page.locator('section[aria-labelledby="public-notices-heading"]')
    const dates = await section
      .locator('time')
      .evaluateAll((els) => els.map((el) => el.getAttribute('datetime') ?? ''))
    expect(dates).toHaveLength(5)
    expect(dates).toEqual([...dates].sort().reverse())
    const links = section.getByRole('listitem').getByRole('link')
    await expect(links.nth(0)).toHaveAttribute(
      'href',
      '/media-center/notices/stakeholders-meeting-16-december-2026',
    )
    await expect(section.getByRole('listitem').nth(0)).toContainText('Consultation notice')
    await expect(links.nth(1)).toHaveAttribute('href', CONSULTATION_PATH)
    // The closing date as extended (migration 20261208_085200), not the original 30 November.
    await expect(links.nth(1)).toHaveText(/comments by 7 December 2026$/)
    await expect(links.nth(2)).toHaveAttribute(
      'href',
      '/regulatory-instruments/orders-and-directives/ogserc-ord-2026-002',
    )
    await expect(links.nth(3)).toHaveAttribute('href', NOTICE_PATH)
    await expect(links.nth(4)).toHaveAttribute('href', '/regulatory-instruments/forms')
    // Five at most: Order 001's notice is now on the Notices page only.
    await expect(section.getByRole('link', { name: 'View all notices' })).toHaveAttribute(
      'href',
      '/media-center/notices',
    )
  })

  test('latest updates show the stakeholders meeting, the consultation, the NERC visit, Order 002, the registration notice, then the forms', async ({
    page,
  }) => {
    const section = page.locator('section[aria-labelledby="latest-updates-heading"]')
    const cards = section.getByRole('article')
    await expect(cards).toHaveCount(6)
    // The meeting (migration 20261208_110000) links to its notice and has its own graphic.
    await expect(cards.nth(0).getByRole('link')).toHaveAttribute(
      'href',
      '/media-center/notices/stakeholders-meeting-16-december-2026',
    )
    await expect(cards.nth(0).locator('img:not([aria-hidden])')).toHaveAttribute('alt', '')
    await expect(cards.nth(1).getByRole('link')).toHaveAttribute('href', CONSULTATION_PATH)
    await expect(cards.nth(1)).toContainText('open for comment until 7 December 2026')
    // The consultation card has its own graphic, not the placeholder.
    await expect(cards.nth(1).locator('img:not([aria-hidden])')).toHaveAttribute('alt', '')
    await expect(cards.nth(2).getByRole('link')).toHaveAttribute('href', STORY_PATH)
    await expect(cards.nth(3).getByRole('link')).toHaveAttribute(
      'href',
      '/regulatory-instruments/orders-and-directives/ogserc-ord-2026-002',
    )
    await expect(cards.nth(4).getByRole('link')).toHaveAttribute('href', NOTICE_PATH)
    await expect(cards.nth(5).getByRole('link')).toHaveAttribute(
      'href',
      '/regulatory-instruments/forms',
    )
    // Six at most: Order 001 is on the News page only.
  })

  test('latest updates: three cards of the same size with 16:9 pictures, then headlines', async ({
    page,
  }) => {
    // D-146 (owner): equal cards whose pictures fit their frames. Side by side from 768px; stacked on
    // phones, within the screen's width.
    const section = page.locator('section[aria-labelledby="latest-updates-heading"]')
    const cards = section.getByRole('article')
    for (const n of [0, 1, 2])
      await expect(cards.nth(n).locator('img:not([aria-hidden])')).toHaveCount(1)
    for (const n of [3, 4, 5]) await expect(cards.nth(n).locator('img')).toHaveCount(0)
    const frames = await cards.evaluateAll((els) =>
      els.slice(0, 3).map((el) => {
        const frame = el
          .querySelector('img:not([aria-hidden])')!
          .parentElement!.getBoundingClientRect()
        const card = el.getBoundingClientRect()
        return {
          w: frame.width,
          h: frame.height,
          cardW: card.width,
          cardH: card.height,
          top: card.top,
        }
      }),
    )
    for (const f of frames) {
      expect(Math.abs(f.w / f.h - 16 / 9)).toBeLessThan(0.02)
      expect(Math.round(f.w)).toBe(Math.round(frames[0].w))
      expect(Math.round(f.cardW)).toBe(Math.round(frames[0].cardW))
    }
    if (page.viewportSize()!.width >= 768) {
      for (const f of frames) {
        expect(Math.round(f.top)).toBe(Math.round(frames[0].top))
        expect(Math.round(f.cardH)).toBe(Math.round(frames[0].cardH))
      }
    }
    const width = page.viewportSize()!.width
    for (const box of await cards.evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().right),
    )) {
      expect(box).toBeLessThanOrEqual(width)
    }
  })

  test('quick services on phones: same-height cards, the icon centred above the name, no arrow', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'The stacked card layout is for phones')
    // D-146 (owner): below 1024px each card is the icon above the name, centred, with no arrow; at
    // 360px and 320px every card is the same height.
    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 780 })
      const layout = await page
        .locator('section[aria-labelledby="quick-services-heading"] li > a')
        .evaluateAll((cards) =>
          cards.map((card) => {
            const box = card.getBoundingClientRect()
            const icon = card.querySelector('svg')!.getBoundingClientRect()
            const visibleArrows = Array.from(card.querySelectorAll('svg')).filter(
              (svg) => svg.getClientRects().length > 0,
            ).length
            return {
              height: Math.round(box.height),
              iconOffset: Math.round(icon.left + icon.width / 2 - (box.left + box.width / 2)),
              visibleIcons: visibleArrows,
            }
          }),
        )
      expect(layout).toHaveLength(6)
      for (const card of layout) {
        expect(card.height).toBe(layout[0].height)
        expect(Math.abs(card.iconOffset)).toBeLessThanOrEqual(1)
        expect(card.visibleIcons).toBe(1)
      }
    }
  })

  test('latest updates: flyers are shown whole, photographs fill their frames', async ({
    page,
  }) => {
    // D-139: the meeting card and the consultation cover are ticked "Show the whole image"
    // (migration 20261212_010000), so their text is never cropped; the NERC visit photo fills its frame.
    const cards = page
      .locator('section[aria-labelledby="latest-updates-heading"]')
      .getByRole('article')
    const fit = (n: number) =>
      cards
        .nth(n)
        .locator('img:not([aria-hidden])')
        .evaluate((img) => getComputedStyle(img).objectFit)
    expect(await fit(0)).toBe('contain')
    expect(await fit(1)).toBe('contain')
    expect(await fit(2)).toBe('cover')
    // Each image, and the blurred backdrop behind a flyer, sits exactly in its frame.
    for (const n of [0, 1, 2]) {
      // Let the scroll reveal's picture settle (D-145) finish before measuring.
      await cards.nth(n).scrollIntoViewIfNeeded()
      await expect(cards.nth(n).locator('xpath=ancestor::li[1]')).not.toHaveClass(
        /reveal-(pending|in)/,
        {
          timeout: 10_000,
        },
      )
      await page.evaluate(() =>
        Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
      )
      const boxes = await cards
        .nth(n)
        .locator('img')
        .evaluateAll((imgs) =>
          imgs.map((img) => {
            const own = img.getBoundingClientRect()
            const frame = img.parentElement!.getBoundingClientRect()
            return [
              own.left - frame.left,
              own.top - frame.top,
              own.width - frame.width,
              own.height - frame.height,
            ]
          }),
        )
      // The backdrop is scaled up slightly and clipped by the frame; the image itself matches it.
      const visible = boxes.at(-1)!
      for (const gap of visible) expect(Math.abs(gap)).toBeLessThan(1)
    }
  })

  test('the hero fills most of a phone screen', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'The taller hero applies to phones only')
    const hero = page.getByRole('region', { name: 'Highlights' })
    const height = (await hero.boundingBox())?.height ?? 0
    const viewport = page.viewportSize()?.height ?? 0
    expect(height).toBeGreaterThanOrEqual(viewport * 0.69)
  })

  test('the page does not scroll sideways', async ({ page }) => {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test('skip link moves focus to the main content', async ({ page }) => {
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: 'Skip to main content' })
    await expect(skip).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#main$/)
  })

  test('has no WCAG 2.1 AA violations', async ({ page }) => {
    // Once the hero carousel has hydrated, every section is faded in and settled, so axe checks all
    // of them at full opacity.
    await expect(page.locator('[aria-roledescription="carousel"][data-hydrated]')).toBeAttached()
    await waitForSettledPage(page)
    const results = await (await axe(page)).withTags(WCAG_21_AA).analyze()
    expect(results.violations).toEqual([])
  })
})
