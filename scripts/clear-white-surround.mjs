// Makes the white surround of an image transparent, for the Ogun State crest (D-139).
//
//   node scripts/clear-white-surround.mjs public/brand/ogun-state-crest.png
//
// Only white that touches the image's edge is cleared, by filling inwards from the border, so
// white inside the artwork (the crest's inner ring, its lettering) stays. Pixels on the rim that
// blend the artwork with white get the white taken back out, so no pale fringe shows on a dark
// header. Running it again on its own output changes nothing. Writes no metadata.

import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

/** Near-white: every channel at least this. The crest's light gold rim stays below it. */
const WHITE_FROM = 236

/** Returns PNG bytes of `input` with its edge-connected white surround transparent. */
export async function clearWhiteSurround(input) {
  const { data, info } = await sharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const { width, height } = info
  const at = (x, y) => (y * width + x) * 4
  const isSurround = (i) =>
    data[i + 3] === 0 ||
    (data[i] >= WHITE_FROM && data[i + 1] >= WHITE_FROM && data[i + 2] >= WHITE_FROM)

  // Flood fill from every border pixel through near-white or already transparent pixels.
  const surround = new Uint8Array(width * height)
  const queue = []
  const visit = (x, y) => {
    const p = y * width + x
    if (surround[p] || !isSurround(p * 4)) return
    surround[p] = 1
    queue.push(p)
  }
  for (let x = 0; x < width; x++) (visit(x, 0), visit(x, height - 1))
  for (let y = 0; y < height; y++) (visit(0, y), visit(width - 1, y))
  while (queue.length) {
    const p = queue.pop()
    const x = p % width
    const y = (p - x) / width
    if (x > 0) visit(x - 1, y)
    if (x < width - 1) visit(x + 1, y)
    if (y > 0) visit(x, y - 1)
    if (y < height - 1) visit(x, y + 1)
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x
      const i = p * 4
      if (surround[p]) {
        data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0
        continue
      }
      const nextToSurround =
        (x > 0 && surround[p - 1]) ||
        (x < width - 1 && surround[p + 1]) ||
        (y > 0 && surround[p - width]) ||
        (y < height - 1 && surround[p + width])
      if (!nextToSurround || data[i + 3] < 255) continue
      // Rim pixel: treat it as artwork laid over white and recover the artwork's colour and cover.
      const alpha = Math.max(255 - data[i], 255 - data[i + 1], 255 - data[i + 2]) / 255
      if (alpha <= 0) {
        data[i + 3] = 0
        continue
      }
      for (let c = 0; c < 3; c++)
        data[i + c] = Math.round((data[i + c] - 255 * (1 - alpha)) / alpha)
      data[i + 3] = Math.round(alpha * 255)
    }
  }
  return sharp(data, { raw: { width, height, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toBuffer()
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2]
  if (!file) throw new Error('Give the image to clear, e.g. public/brand/ogun-state-crest.png')
  const out = await clearWhiteSurround(file)
  await sharp(out).toFile(file)
  const meta = await sharp(file).metadata()
  console.log(`${file}  ${meta.width}x${meta.height}  alpha: ${meta.hasAlpha}`)
}
