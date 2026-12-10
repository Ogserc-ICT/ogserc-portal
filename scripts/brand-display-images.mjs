// Makes the display copies of the brand images the header, footer and splash use (D-127).
//
//   node scripts/brand-display-images.mjs
//
// OGSERC's VPS serves images as they are, without Next.js's optimiser (IMAGE_PROCESSING=off, D-056),
// so these are sized in advance: twice their largest display size, for sharp screens, as 8-bit
// palette PNGs. They are made from the files in public/brand/, which stay the full-size originals.
// Run again whenever one of those originals changes. Like optimise-images.mjs, it writes no
// metadata and re-reads every output to prove it.

import { stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// [original, display copy, height in pixels: twice the largest CSS height]
const images = [
  ['public/brand/ogun-state-crest.png', 'src/assets/brand/ogun-state-crest-128.png', 128], // shown at most 64px tall (Crest.tsx)
  ['public/brand/ogserc-wordmark.png', 'src/assets/brand/ogserc-wordmark-96.png', 96], // shown at most 48px tall (Logo.tsx)
]

for (const [input, output, height] of images) {
  await sharp(path.join(root, input))
    .resize({ height, withoutEnlargement: true })
    .toColorspace('srgb')
    .png({ compressionLevel: 9, palette: true, quality: 90, effort: 10 })
    .toFile(path.join(root, output))

  const meta = await sharp(path.join(root, output)).metadata()
  const left = ['exif', 'xmp', 'iptc', 'icc'].filter((key) => meta[key])
  if (left.length) throw new Error(`${output} still has metadata: ${left.join(', ')}`)
  const { size } = await stat(path.join(root, output))
  console.log(
    `${output}  ${meta.width}x${meta.height}  ${(size / 1024).toFixed(1)} KB  no metadata`,
  )
}
