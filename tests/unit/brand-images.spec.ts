import { stat } from 'node:fs/promises'

import { expect, test } from '@playwright/test'
import sharp from 'sharp'

// The header, footer and splash use display copies of the brand images, made by
// scripts/brand-display-images.mjs at twice their largest display size, because the VPS serves
// images as they are (D-056, D-127). This keeps them from growing back to the 300 KB originals.

for (const [file, height] of [
  ['src/assets/brand/ogun-state-crest-128.png', 128],
  ['src/assets/brand/ogserc-wordmark-96.png', 96],
  ['src/assets/brand/santa-hat-66.png', 66],
] as const) {
  test(`${file} is ${height}px tall, under 30 KB and has no metadata`, async () => {
    const meta = await sharp(file).metadata()
    expect(meta.height).toBe(height)
    expect((await stat(file)).size).toBeLessThan(30 * 1024)
    expect({ exif: !!meta.exif, xmp: !!meta.xmp, iptc: !!meta.iptc, icc: !!meta.icc }).toEqual({
      exif: false,
      xmp: false,
      iptc: false,
      icc: false,
    })
  })
}

// D-141: the page band's photograph, on every inner page, stays a small copy of the hero photograph.
test('src/assets/hero/band-1600.jpg is at most 1600px wide, under 90 KB and has no metadata', async () => {
  const file = 'src/assets/hero/band-1600.jpg'
  const meta = await sharp(file).metadata()
  expect(meta.width).toBeLessThanOrEqual(1600)
  expect((await stat(file)).size).toBeLessThan(90 * 1024)
  expect({ exif: !!meta.exif, xmp: !!meta.xmp, iptc: !!meta.iptc, icc: !!meta.icc }).toEqual({
    exif: false,
    xmp: false,
    iptc: false,
    icc: false,
  })
})

// D-139: the crest has no white square behind it. Its corners are see-through; its centre and the
// white inside the artwork are not.
for (const file of [
  'public/brand/ogun-state-crest.png',
  'src/assets/brand/ogun-state-crest-128.png',
]) {
  test(`${file} has a transparent surround and an opaque crest`, async () => {
    const { data, info } = await sharp(file)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })
    const alpha = (x: number, y: number) => data[(y * info.width + x) * 4 + 3]
    const w = info.width - 1
    const h = info.height - 1
    expect([alpha(0, 0), alpha(w, 0), alpha(0, h), alpha(w, h)]).toEqual([0, 0, 0, 0])
    expect(alpha(Math.round(w / 2), Math.round(h / 2))).toBe(255)
  })
}
