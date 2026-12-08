import { expect, test } from '@playwright/test'

import { loadAdminAccount, signIn } from './support/auth'

// The migrations hold the stakeholders meeting slide on the homepage (D-112), so the public suite sees
// one slide. This lifts the hold, as staff will after the meeting, so the hero-rotation project can run
// the slideshow tests (tests/e2e/hero-carousel.spec.ts, and back-to-top.spec.ts's pause-button check) with every slide.

test('lifting "Show only the first slide" brings the slideshow back with every slide', async ({ baseURL, request }) => {
  const admin = await signIn(baseURL!, await loadAdminAccount())
  try {
    const before = await (await request.get('/')).text()
    expect(before.match(/aria-roledescription="slide"/g)?.length).toBe(1)

    const saved = await admin.post('/api/globals/site-settings', { data: { heroFirstSlideOnly: false } })
    expect(saved.status()).toBe(200)

    const after = await (await request.get('/')).text()
    expect(after.match(/aria-roledescription="slide"/g)?.length).toBe(4)
  } finally {
    await admin.dispose()
  }
})
