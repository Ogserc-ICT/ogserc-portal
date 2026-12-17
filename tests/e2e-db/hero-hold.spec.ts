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
