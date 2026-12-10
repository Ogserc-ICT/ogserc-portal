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
