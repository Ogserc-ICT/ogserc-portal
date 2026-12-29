import { expect, test } from '@playwright/test'

import { loadAdminAccount, signIn } from './support/auth'

// Site Settings "Show only the first slide" (D-112). The migrations leave the homepage with its three
// photographs rotating (the stakeholders meeting's hold ended with the meeting, D-150), so the public
// suite tests the slideshow. This ticks the box as staff would, checks the homepage then holds one
// slide that never moves, and unticks it, which brings every slide back.

const slideCount = (html: string) => html.match(/aria-roledescription="slide"/g)?.length ?? 0

test('"Show only the first slide" holds the first slide, and unticking it brings the slideshow back', async ({
  baseURL,
  page,
  request,
}) => {
  const admin = await signIn(baseURL!, await loadAdminAccount())
  try {
    expect(slideCount(await (await request.get('/')).text())).toBe(3)

    const held = await admin.post('/api/globals/site-settings', { data: { heroFirstSlideOnly: true } })
    expect(held.status()).toBe(200)

    await page.clock.install()
    await page.goto('/')
    const hero = page.getByRole('region', { name: 'Highlights' })
    await expect(page.locator('[aria-roledescription="carousel"][data-hydrated]')).toBeAttached()
    const slides = hero.locator('[aria-roledescription="slide"]')
    await expect(slides).toHaveCount(1)
    await expect(slides.first()).toHaveAttribute('aria-label', '1 of 1')
    await expect(hero.getByRole('button')).toHaveCount(0) // one slide: no strip, no Pause button
    await page.clock.fastForward(20_000)
    await expect(slides.first().getByRole('heading', { level: 2 })).toHaveText('Electricity for all in Ogun State')
  } finally {
    const lifted = await admin.post('/api/globals/site-settings', { data: { heroFirstSlideOnly: false } })
    await admin.dispose()
    expect(lifted.status()).toBe(200)
  }
  expect(slideCount(await (await request.get('/')).text())).toBe(3)
})

// "Show this slide longer" (D-158): a marked slide stays 15 seconds; the others keep 6.
test('"Show this slide longer" keeps that slide up for 15 seconds and the others for 6', async ({ baseURL, page }) => {
  const admin = await signIn(baseURL!, await loadAdminAccount())
  const settings = await (await admin.get('/api/globals/site-settings?depth=0')).json()
  const original = settings.heroSlides as Record<string, unknown>[]
  try {
    const heroSlides = original.map((slide, i) => ({ ...slide, showLonger: i === 0 }))
    const saved = await admin.post('/api/globals/site-settings', { data: { heroSlides } })
    expect(saved.status()).toBe(200)

    await page.clock.install()
    await page.goto('/')
    const hero = page.getByRole('region', { name: 'Highlights' })
    await expect(hero.getByRole('button', { name: 'Pause slideshow' })).toBeVisible()
    await page.mouse.move(5, 5) // hovering would hold the slideshow
    const active = hero.locator('[aria-roledescription="slide"]:not([inert])')
    const bar = hero.locator('.hero-progress')
    await expect(bar).toHaveCSS('animation-duration', '15s')

    // Choosing nothing, only time passes: still on slide 1 at 13 seconds, on slide 2 by 15.
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)
    await page.clock.runFor(12_000)
    await expect(active).toHaveAttribute('aria-label', '1 of 3')
    await page.clock.runFor(3_000)
    await expect(active).toHaveAttribute('aria-label', '2 of 3')
    await expect(bar).toHaveCSS('animation-duration', '6s')
    await page.clock.runFor(6_000)
    await expect(active).toHaveAttribute('aria-label', '3 of 3')
    await page.clock.runFor(6_000)
    await expect(active).toHaveAttribute('aria-label', '1 of 3') // back to the long slide
    await expect(bar).toHaveCSS('animation-duration', '15s')
    await page.clock.runFor(14_000)
    await expect(active).toHaveAttribute('aria-label', '1 of 3')
    await page.clock.runFor(1_000)
    await expect(active).toHaveAttribute('aria-label', '2 of 3')
  } finally {
    const restored = await admin.post('/api/globals/site-settings', { data: { heroSlides: original } })
    await admin.dispose()
    expect(restored.status()).toBe(200)
  }
})
