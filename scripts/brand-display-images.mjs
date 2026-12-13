// Makes the display copies of the brand images the header, footer and splash use (D-127), and the
// page band's photograph (D-141).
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

// The designer's Santa hat sits on the wordmark mirrored and tilted 8° anticlockwise (D-134).
// Rotating before resizing keeps the corners transparent and the edges clean.
const designerHat = async (file) =>
  sharp(file)
    .flop()
    .rotate(-8, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer()

// [original, display copy, height in pixels: twice the largest CSS height, optional preparation]
const images = [
  ['public/brand/ogun-state-crest.png', 'src/assets/brand/ogun-state-crest-128.png', 128], // shown at most 64px tall (Crest.tsx)
  ['public/brand/ogserc-wordmark.png', 'src/assets/brand/ogserc-wordmark-96.png', 96], // shown at most 48px tall (Logo.tsx)
  ['public/brand/ogserc-wordmark-white.png', 'src/assets/brand/ogserc-wordmark-white-64.png', 64], // the designer's white version on the dark footer, shown 32px tall (SiteFooter.tsx, D-137)
  ['public/brand/santa-hat.png', 'src/assets/brand/santa-hat-66.png', 66, designerHat], // shown at most 33px tall (ChristmasHat.tsx)
]

// The page band's photograph (PageBand.tsx, D-141): the hero photograph, made small enough to sit on
// every inner page. It is at least 92% hidden under the page-colour veil where text sits (D-140), so
// a light blur and low quality do not show; 1600px wide covers the band on most screens.
const photos = [['src/assets/hero/hero-2.jpg', 'src/assets/hero/band-1600.jpg', 1600]]

/** Checks a written file has no metadata left and prints its size. */
async function report(output) {
  const meta = await sharp(path.join(root, output)).metadata()
  const left = ['exif', 'xmp', 'iptc', 'icc'].filter((key) => meta[key])
  if (left.length) throw new Error(`${output} still has metadata: ${left.join(', ')}`)
  const { size } = await stat(path.join(root, output))
  console.log(
    `${output}  ${meta.width}x${meta.height}  ${(size / 1024).toFixed(1)} KB  no metadata`,
  )
}

for (const [input, output, width] of photos) {
  await sharp(path.join(root, input))
    .resize({ width, withoutEnlargement: true })
    .blur(1.5)
    .toColorspace('srgb')
    .jpeg({ quality: 45, mozjpeg: true, progressive: true })
    .toFile(path.join(root, output))
  await report(output)
}

for (const [input, output, height, prepare] of images) {
  const source = prepare ? await prepare(path.join(root, input)) : path.join(root, input)
  await sharp(source)
    .resize({ height, withoutEnlargement: true })
    .toColorspace('srgb')
    .png({ compressionLevel: 9, palette: true, quality: 90, effort: 10 })
    .toFile(path.join(root, output))
  await report(output)
}
