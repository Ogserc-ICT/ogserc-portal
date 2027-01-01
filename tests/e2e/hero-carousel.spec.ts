import { expect, test, type Page } from '@playwright/test'
import { axe } from './support/axe'
import sharp from 'sharp'

// FR-WEB-08 / D-037 / D-130 / D-138: hero carousel with a slide strip and a pause/play button, a
// 6-second interval, and autoplay rules (reduced motion, hover, focus, pause).

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const INTERVAL = 6000 // HERO_INTERVAL_MS in HeroCarousel.tsx
// The slides the migrations put in: the three photographs (20261124_103400). The stakeholders meeting
// slide (20261208_085100) led them until the meeting was held (20261217_090000, D-150).
const SLIDES = 3
const FIRST_IMAGE = 'hero-1'
const HERO_IMAGE = /<img[^>]+(hero-\d|stakeholder-meeting-hero)\.[^"]*\.jpg/g

const hero = (page: Page) => page.getByRole('region', { name: 'Highlights' })
const slide = (page: Page, n: number) => hero(page).getByRole('group', { name: `${n} of ${SLIDES}` })
const pauseButton = (page: Page) => hero(page).getByRole('button', { name: 'Pause slideshow' })
const playButton = (page: Page) => hero(page).getByRole('button', { name: 'Play slideshow' })
const activeSlide = (page: Page) =>
  hero(page).locator('[aria-roledescription="slide"]:not([inert])')
const slidesRegion = (page: Page) => hero(page).locator('[aria-live]')
const strip = (page: Page) => hero(page).getByRole('list', { name: 'Slides' })

/** The visible slide's label, for example "2 of 3". */
const activeLabel = (page: Page) => activeSlide(page).getAttribute('aria-label')

/** Moves the pointer off the hero, so hovering does not hold the slideshow. */
const pointerAway = (page: Page) => page.mouse.move(5, 5)

/**
 * Lets React finish rendering after a timer fired. React schedules renders with a MessageChannel,
 * which the fake clock does not control, so one MessageChannel round trip is enough.
 */
const settleReact = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const channel = new MessageChannel()
        channel.port1.onmessage = () => resolve()
        channel.port2.postMessage(null)
      }),
  )

// The slideshow tests need more than one slide. If staff hold the first slide (Site Settings,
// "Show only the first slide", D-112) the homepage has one, so they skip; the hold itself is tested in
// the database-backed suite (tests/e2e-db/hero-hold.spec.ts).
test.describe('Hero carousel', () => {
  test.beforeEach(async ({ request }) => {
    const html = await (await request.get('/')).text()
    const slides = html.match(/aria-roledescription="slide"/g)?.length ?? 0
    test.skip(slides < 2, 'The homepage holds one slide (D-112)')
  })

  test('has a button for each slide and a pause/play button with a 44px target and a visible focus ring', async ({
    page,
  }, testInfo) => {
    await page.goto('/')
    await expect(strip(page).getByRole('button')).toHaveCount(SLIDES)
    // Phones have short bars instead of the desktop strip's titles and links (D-161).
    const phone = testInfo.project.name === 'mobile'
    await expect(strip(page).getByRole('link')).toHaveCount(phone ? 0 : SLIDES)
    await expect(strip(page).getByRole('button').first()).toHaveAccessibleName(
      phone ? 'Slide 1: Electricity for all in Ogun State' : 'Electricity for all in Ogun State',
    )
    expect((await strip(page).getByRole('button').first().boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await expect(hero(page).getByRole('button')).toHaveCount(SLIDES + 1)
    await expect(strip(page).getByRole('button').first()).toHaveAttribute('aria-current', 'true')
    await expect(pauseButton(page)).toBeVisible()

    const box = await pauseButton(page).boundingBox()
    expect(box?.width).toBeGreaterThanOrEqual(44)
    expect(box?.height).toBeGreaterThanOrEqual(44)

    // Keyboard focus shows the gold outline (from the global :focus-visible rule).
    await page.keyboard.press('Tab') // skip link
    await pauseButton(page).focus()
    await expect(pauseButton(page)).toHaveCSS('outline-style', 'solid')
    await expect(pauseButton(page)).toHaveCSS('outline-width', '3px')
  })

  test('advances every 6 seconds, wrapping round', async ({ page }) => {
    await page.clock.install()
    await page.goto('/')
    await pointerAway(page)
    await expect(pauseButton(page)).toBeVisible() // hydrated: the interval is running
    await expect(activeSlide(page)).toHaveAttribute('aria-label', `1 of ${SLIDES}`)

    // Freeze the fake clock (a second ahead, so the target is never in the past), then step it
    // 100ms at a time and note when the slide changes.
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)
    const changes: { at: number; label: string | null }[] = []
    const startLabel = await activeLabel(page)
    let current = startLabel
    for (let at = 100; at <= INTERVAL * (SLIDES + 1) && changes.length < SLIDES; at += 100) {
      await page.clock.runFor(100)
      await settleReact(page)
      const label = await activeLabel(page)
      if (label !== current) changes.push({ at, label })
      current = label
    }

    // Each change moves to the next slide, wrapping from the last back to 1.
    const next = (label: string | null) => `${(Number(label?.split(' ')[0]) % SLIDES) + 1} of ${SLIDES}`
    let previous = startLabel
    for (const change of changes) {
      expect(change.label).toBe(next(previous))
      previous = change.label
    }
    expect(changes).toHaveLength(SLIDES)
    expect(changes[0].at).toBeLessThanOrEqual(INTERVAL)
    for (let n = 1; n < SLIDES; n++) expect(changes[n].at - changes[n - 1].at).toBe(INTERVAL)
    // Back on slide 1, the others are inert, so their links cannot be focused or clicked.
    for (let n = 2; n <= SLIDES; n++) await expect(slide(page, n)).toHaveAttribute('inert', '')
  })

  test('choosing a slide in the strip shows it and stops the rotation', async ({ page }) => {
    await page.clock.install()
    await page.goto('/')
    await expect(pauseButton(page)).toBeVisible()
    const third = strip(page).getByRole('button').nth(2)
    await third.click()
    expect(await activeLabel(page)).toBe(`3 of ${SLIDES}`)
    await expect(third).toHaveAttribute('aria-current', 'true')
    await expect(strip(page).locator('[aria-current]')).toHaveCount(1)
    // The click put focus in the carousel, so it stays on the chosen slide until Play.
    await expect(playButton(page)).toBeVisible()
    await pointerAway(page)
    await page.clock.fastForward(INTERVAL * 3)
    expect(await activeLabel(page)).toBe(`3 of ${SLIDES}`)
  })

  test('Pause stops the slides until Play is pressed; aria-live follows', async ({ page }) => {
    await page.clock.install()
    await page.goto('/')
    await expect(slidesRegion(page)).toHaveAttribute('aria-live', 'off')

    await pauseButton(page).click()
    await expect(playButton(page)).toBeVisible()
    await expect(slidesRegion(page)).toHaveAttribute('aria-live', 'polite')
    await pointerAway(page)
    await page.clock.fastForward(INTERVAL * 4)
    expect(await activeLabel(page)).toBe(`1 of ${SLIDES}`)

    await playButton(page).click()
    await expect(pauseButton(page)).toBeVisible()
    await expect(slidesRegion(page)).toHaveAttribute('aria-live', 'off')
    await pointerAway(page)
    await page.clock.fastForward(INTERVAL)
    await expect.poll(() => activeLabel(page)).toBe(`2 of ${SLIDES}`)
  })

  test('hovering pauses it, and leaving resumes it', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'Hover is a desktop pointer interaction')
    await page.clock.install()
    await page.goto('/')
    await expect(pauseButton(page)).toBeVisible()
    await hero(page).getByRole('heading', { level: 1 }).hover()
    await page.clock.fastForward(INTERVAL * 3)
    expect(await activeLabel(page)).toBe(`1 of ${SLIDES}`)
    // Hover is a temporary pause: the button still offers Pause.
    await expect(pauseButton(page)).toBeVisible()

    await pointerAway(page)
    await page.clock.fastForward(INTERVAL)
    await expect.poll(() => activeLabel(page)).toBe(`2 of ${SLIDES}`)
  })

  test('keyboard focus entering a slide stops it until Play is pressed', async ({ page }) => {
    await page.clock.install()
    await page.goto('/')
    await expect(pauseButton(page)).toBeVisible()
    await activeSlide(page).getByRole('link').focus()
    await expect(playButton(page)).toBeVisible()
    await expect(slidesRegion(page)).toHaveAttribute('aria-live', 'polite')
    await page.clock.fastForward(INTERVAL * 4)
    expect(await activeLabel(page)).toBe(`1 of ${SLIDES}`)

    await playButton(page).focus()
    await page.keyboard.press('Enter')
    await expect(pauseButton(page)).toBeFocused()
    await page.clock.fastForward(INTERVAL)
    await expect.poll(() => activeLabel(page)).toBe(`2 of ${SLIDES}`)
  })

  test('does not autoplay when the user prefers reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.clock.install()
    await page.goto('/')
    await expect(playButton(page)).toBeVisible()
    await expect(slidesRegion(page)).toHaveAttribute('aria-live', 'polite')
    await page.clock.fastForward(INTERVAL * 4)
    expect(await activeLabel(page)).toBe(`1 of ${SLIDES}`)
  })

  test('without JavaScript, slide 1 shows in full, the strip is plain links, and there is no button', async ({ browser }, testInfo) => {
    const { viewport } = testInfo.project.use
    const context = await browser.newContext({ javaScriptEnabled: false, viewport })
    const page = await context.newPage()
    await page.goto('/')
    await expect(activeSlide(page)).toHaveAttribute('aria-label', `1 of ${SLIDES}`)
    await expect(activeSlide(page).getByRole('link')).toBeVisible()
    await expect(strip(page).getByRole('link')).toHaveCount(testInfo.project.name === 'mobile' ? 0 : SLIDES)
    await expect(hero(page).getByRole('button')).toHaveCount(0)
    await context.close()
  })
})

test.describe('Hero images and accessibility', () => {
  test('only the first photo is in the initial HTML, preloaded', async ({ request }) => {
    const html = await (await request.get('/')).text()
    const heroImages = [...html.matchAll(HERO_IMAGE)].map((m) => m[1])
    expect(heroImages).toEqual([FIRST_IMAGE])
    const preloads = [...html.matchAll(/<link[^>]*>/g)]
      .map((m) => m[0])
      .filter((tag) => tag.includes('rel="preload"') && (tag.includes('hero-') || tag.includes(FIRST_IMAGE)))
    expect(preloads).toHaveLength(1)
    expect(preloads[0]).toContain(FIRST_IMAGE)
  })

  test('serves the hero photo as AVIF or WebP with no metadata', async ({ page, request }) => {
    await page.goto('/')
    const src = await hero(page)
      .locator('img')
      .first()
      .evaluate((img: HTMLImageElement) => img.currentSrc)
    const response = await request.get(src, { headers: { accept: 'image/avif,image/webp,*/*' } })
    expect(response.headers()['content-type']).toMatch(/image\/(avif|webp)/)
    const body = await response.body()
    const meta = await sharp(body).metadata()
    expect({ exif: !!meta.exif, xmp: !!meta.xmp, iptc: !!meta.iptc }).toEqual({
      exif: false,
      xmp: false,
      iptc: false,
    })
    // Keep the hero light: the size a phone or desktop actually downloads.
    expect(body.length, `hero image is ${Math.round(body.length / 1024)} KB`).toBeLessThan(
      200 * 1024,
    )
  })

  for (const motion of ['no-preference', 'reduce'] as const) {
    test(`has no WCAG 2.1 AA violations (${motion} motion)`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: motion })
      await page.goto('/')
      // Where the slides rotate, pause first: a scan during a crossfade measures text at partial
      // opacity. The axe helper then waits for the crossfade in progress, if any, to finish.
      await expect(page.locator('[aria-roledescription="carousel"][data-hydrated]')).toBeAttached()
      const pause = page.getByRole('button', { name: 'Pause slideshow' })
      if (await pause.count()) await pause.click()
      const results = await (await axe(page))
        .include('[aria-roledescription="carousel"]')
        .withTags(WCAG_21_AA)
        .analyze()
      expect(results.violations).toEqual([])
    })
  }
})
