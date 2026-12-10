import { expect, test, type Page } from '@playwright/test'

// While Public Sans loads, or if it never does, text is drawn in a metric-matched local font
// (D-124). These tests block the web font and check that text keeps about the same width, so
// lines do not reflow when Public Sans arrives. CI runs on Linux, which uses Liberation Sans.

const SAMPLES = [
  'Ogun State Electricity Regulatory Commission',
  'Regulations, orders, codes and guidelines published by the Commission',
  'Consumer Complaint · Licences · Energy Caps · Media Center',
]

// Average-width matching cannot be exact for every string (up to 3.8% on Windows), and headless
// Chrome on Linux rounds each glyph's advance to whole pixels, adding a little more (D-124).
// An unmatched system font is about 14% wider (D-032).
const TOLERANCE = 0.05

type Measurement = { family: string; weight: number; width: number }

async function measureSamples(page: Page): Promise<Measurement[]> {
  return page.evaluate(
    async ({ samples }) => {
      const probes = [400, 600, 700].flatMap((weight) =>
        samples.map((text) => {
          const probe = document.createElement('span')
          probe.textContent = text
          probe.style.cssText = `position:absolute;left:0;top:0;white-space:nowrap;font-size:16px;font-weight:${weight};visibility:hidden`
          document.body.append(probe)
          return { probe, text, weight }
        }),
      )
      // Laying the probes out starts any font loads; fonts.ready waits for them. (fonts.load would
      // reject whenever a local() face in the stack is missing, as Roboto is on Windows.)
      probes.forEach(({ probe }) => probe.getBoundingClientRect())
      await document.fonts.ready
      return probes.map(({ probe, text, weight }) => {
        const width = probe.getBoundingClientRect().width
        probe.remove()
        return { family: text, weight, width }
      })
    },
    { samples: SAMPLES },
  )
}

// Every fallback face with its weight and load status ("error" means the local font is missing).
async function fallbackFaces(page: Page): Promise<string> {
  return page.evaluate(() =>
    [...document.fonts]
      .filter((f) => f.family.includes('Fallback'))
      .map((f) => `${f.family.replace(/"/g, '')} ${f.weight} ${f.status}`)
      .join('; '),
  )
}

async function loadedFamilies(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')),
  )
}

test.describe('Font fallback', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Measured in Chromium only')

  test('text keeps its width when Public Sans is blocked', async ({ browser }, testInfo) => {
    // Separate contexts, so the blocked page cannot reuse the first page's cached font.
    const newPage = async () =>
      (await browser.newContext({ baseURL: testInfo.project.use.baseURL })).newPage()
    const withFont = await newPage()
    await withFont.goto('/')
    const expected = await measureSamples(withFont)
    expect(await loadedFamilies(withFont)).toContain('Public Sans')
    await withFont.context().close()

    const blocked = await newPage()
    await blocked.route(/\.woff2?$/, (route) => route.abort())
    await blocked.goto('/')
    const actual = await measureSamples(blocked)
    const families = await loadedFamilies(blocked)
    console.log(`[font-fallback] ${await fallbackFaces(blocked)}`)
    await blocked.context().close()

    expect(families, 'the web font should be blocked').not.toContain('Public Sans')
    expect(
      families.some((f) => f.startsWith('Public Sans Fallback')),
      `a metric-matched fallback face should be in use; loaded: ${families.join(', ')}`,
    ).toBe(true)

    const report = actual.map((a, i) => {
      const ratio = a.width / expected[i].width
      return { weight: a.weight, text: a.family, ratio: Number(ratio.toFixed(3)) }
    })
    console.log(
      `[font-fallback] faces: ${families.join(', ')}; ratios: ${report.map((r) => `${r.weight}:${r.ratio}`).join(' ')}`,
    )
    for (const row of report) {
      expect(
        Math.abs(row.ratio - 1),
        `fallback/Public Sans width ${row.ratio} at weight ${row.weight}: "${row.text}" (${families.join(', ')})`,
      ).toBeLessThanOrEqual(TOLERANCE)
    }
  })
})
