import { expect, test } from '@playwright/test'
import sharp from 'sharp'

// D-034: full-size originals are not served, and optimised images carry no metadata.

test('the full-size originals are no longer served', async ({ request }) => {
  for (const path of [
    '/brand/electricity1.jpg',
    '/brand/electricity2.jpg',
    '/brand/electricity3.jpg',
    '/brand/electricity4.jpg',
    "/brand/Nigeria's%20logo.png",
  ]) {
    expect((await request.get(path)).status(), path).toBe(404)
  }
})

test('the published crest file carries no metadata', async ({ request }) => {
  const response = await request.get('/brand/ogun-state-crest.png')
  expect(response.status()).toBe(200)
  const meta = await sharp(await response.body()).metadata()
  expect({ exif: !!meta.exif, xmp: !!meta.xmp, iptc: !!meta.iptc, icc: !!meta.icc }).toEqual({
    exif: false,
    xmp: false,
    iptc: false,
    icc: false,
  })
})

test('the header loads small display copies of the crest and wordmark (D-127)', async ({ page }) => {
  const sizes = new Map<string, number>()
  page.on('response', async (response) => {
    const url = response.url()
    if (/ogun-state-crest|ogserc-wordmark/.test(url)) sizes.set(url, (await response.body()).length)
  })
  await page.goto('/', { waitUntil: 'networkidle' })
  expect(sizes.size, 'crest and wordmark requested').toBeGreaterThanOrEqual(2)
  for (const [url, bytes] of sizes) expect(bytes, url).toBeLessThan(30 * 1024)
})

test('CMS images may be cached by browsers for a day (D-127)', async ({ request }) => {
  const html = await (await request.get('/media-center/news/ogserc-visits-nerc')).text()
  const image = html.match(/<meta property="og:image" content="[^"]*?(\/api\/media\/file\/[^"]+)"/)?.[1]
  expect(image, 'the story has an image').toBeTruthy()
  const response = await request.get(image!)
  expect(response.status()).toBe(200)
  expect(response.headers()['cache-control']).toBe('public, max-age=86400, stale-while-revalidate=604800')
})
