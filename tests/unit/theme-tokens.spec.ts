import { readFileSync } from 'node:fs'

import { expect, test } from '@playwright/test'

import { THEME_SCRIPT, THEME_STORAGE_KEY } from '../../src/lib/theme'

// The redesign's theme roles (D-129, D-135): every role has a light and a dark value, the two
// copies of the dark values agree, and the pairings the design uses meet WCAG 2.1 AA in both themes.

const css = readFileSync('src/app/(frontend)/globals.css', 'utf8')

/** The `--theme-*` declarations of the first block whose selector ends with `opener`. */
function block(opener: string): Record<string, string> {
  const start = css.indexOf(opener)
  expect(start, `block "${opener}" in globals.css`).toBeGreaterThan(-1)
  const body = css.slice(start + opener.length, css.indexOf('}', start))
  return Object.fromEntries(
    Array.from(body.matchAll(/--theme-([a-z-]+):\s*(#[0-9a-f]{6});/gi), (m) => [
      m[1],
      m[2].toLowerCase(),
    ]),
  )
}

const light = block(":root,\n[data-theme='light'] {")
const dark = block("[data-theme='dark'] {")
const darkByDevice = block("html.theme-auto:not([data-theme='light']) {")

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

test('every role has a light and a dark value, and the device-setting copy matches', () => {
  expect(Object.keys(light).length).toBeGreaterThanOrEqual(13)
  expect(Object.keys(dark).sort()).toEqual(Object.keys(light).sort())
  expect(darkByDevice).toEqual(dark)
})

test('every role used by Tailwind is defined', () => {
  const used = Array.from(css.matchAll(/--color-[a-z-]+:\s*var\(--theme-([a-z-]+)\)/g), (m) => m[1])
  expect(used.length).toBe(Object.keys(light).length)
  for (const role of used) expect(light, role).toHaveProperty(role)
})

// [text role, background role, minimum]: 4.5 for text, 3 for form control borders (non-text).
const pairs: [string, string, number][] = [
  ['heading', 'page', 4.5],
  ['heading', 'surface', 4.5],
  ['heading', 'panel', 4.5],
  ['body', 'page', 4.5],
  ['body', 'surface', 4.5],
  ['body', 'panel', 4.5],
  ['muted', 'page', 4.5],
  ['muted', 'surface', 4.5],
  ['muted', 'surface-raised', 4.5],
  ['accent', 'page', 4.5],
  ['accent', 'surface', 4.5],
  ['accent', 'surface-raised', 4.5],
  ['accent', 'surface-tag', 4.5],
  ['emphasis', 'page', 4.5],
  ['emphasis', 'panel', 4.5],
  ['control', 'surface', 3],
  ['control', 'page', 3],
  // D-136: secondary buttons, error text and borders, and the focus outline (non-text, 3:1).
  ['on-accent', 'accent', 4.5],
  ['heading', 'surface-raised', 4.5],
  ['error', 'page', 4.5],
  ['error', 'surface', 4.5],
  ['error', 'surface-raised', 4.5],
  ['focus', 'page', 3],
  ['focus', 'surface', 3],
  ['focus', 'surface-raised', 3],
  // D-138: the hero's small heading (the commission's name).
  ['kicker', 'page', 4.5],
]

for (const [name, values] of [
  ['light', light],
  ['dark', dark],
] as const) {
  for (const [fg, bg, min] of pairs) {
    test(`${name}: ${fg} on ${bg} is at least ${min}:1`, () => {
      expect(contrast(values[fg], values[bg])).toBeGreaterThanOrEqual(min)
    })
  }
}

// D-138: the hero's text sits on the photograph under a veil of the page colour, at least
// --hero-veil-min opaque. Check it against the darkest and the lightest pixel a photograph can
// have, in both themes: 4.5:1 for normal text, 3:1 for the headline's large highlighted line.
const veilMatch = css.match(/--hero-veil-min:\s*(\d+)%;/)

/** The page colour at `alpha` over a pure black or white pixel. */
function veiled(page: string, alpha: number, pixel: 0 | 255): string {
  const channel = (i: number) =>
    Math.round(alpha * parseInt(page.slice(i, i + 2), 16) + (1 - alpha) * pixel)
  return `#${[1, 3, 5].map((i) => channel(i).toString(16).padStart(2, '0')).join('')}`
}

const heroText: [string, number][] = [
  ['heading', 4.5],
  ['body', 4.5],
  ['kicker', 4.5],
  ['emphasis', 3],
]

test('the hero veil has a minimum opacity', () => {
  expect(veilMatch, '--hero-veil-min in globals.css').not.toBeNull()
})

for (const [name, values] of [
  ['light', light],
  ['dark', dark],
] as const) {
  for (const pixel of [0, 255] as const) {
    for (const [role, min] of heroText) {
      test(`${name}: hero ${role} over a ${pixel ? 'white' : 'black'} pixel is at least ${min}:1`, () => {
        const alpha = Number(veilMatch?.[1]) / 100
        expect(contrast(values[role], veiled(values.page, alpha, pixel))).toBeGreaterThanOrEqual(
          min,
        )
      })
    }
  }
}

// D-140: the inner-page band's text (breadcrumbs, label, title, intro) sits on the same photograph
// under --band-veil-min of the page colour. All of it is normal-size text, so 4.5:1 throughout.
const bandVeilMatch = css.match(/--band-veil-min:\s*(\d+)%;/)
const bandText = ['heading', 'body', 'muted', 'emphasis', 'accent']

test('the band veil has a minimum opacity', () => {
  expect(bandVeilMatch, '--band-veil-min in globals.css').not.toBeNull()
})

for (const [name, values] of [
  ['light', light],
  ['dark', dark],
] as const) {
  for (const pixel of [0, 255] as const) {
    for (const role of bandText) {
      test(`${name}: band ${role} over a ${pixel ? 'white' : 'black'} pixel is at least 4.5:1`, () => {
        const alpha = Number(bandVeilMatch?.[1]) / 100
        expect(contrast(values[role], veiled(values.page, alpha, pixel))).toBeGreaterThanOrEqual(
          4.5,
        )
      })
    }
  }
}

// D-163: the footer's text over the lightest spot the decoration can make: an Adire line, the gold
// glow at its centre and the pylon outline all on top of each other, before the fade darkens it.
test('footer text over the lightest part of the Adire pattern is at least 4.5:1', () => {
  const token = (name: string) => css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6});`))![1]
  const over = (top: string, alpha: number, under: string) =>
    `#${[1, 3, 5]
      .map((i) =>
        Math.round(
          alpha * parseInt(top.slice(i, i + 2), 16) + (1 - alpha) * parseInt(under.slice(i, i + 2), 16),
        )
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`
  const line = over(token('footer-subtle'), 0.38 * 0.22, token('footer'))
  const glow = over(token('gold-400'), 0.38 * 0.35 * 0.32, line)
  const lightest = over('#ffffff', 0.05, glow)
  for (const text of ['footer-text', 'gold-400']) {
    expect(contrast(token(text), lightest), text).toBeGreaterThanOrEqual(4.5)
  }
  expect(contrast('#ffffff', lightest), 'white').toBeGreaterThanOrEqual(4.5)
})

test('the theme script applies a saved choice, ignores anything else, and survives blocked storage', () => {
  const run = (storage: { getItem: (key: string) => string | null }) => {
    const attributes: Record<string, string> = {}
    const document = {
      documentElement: { setAttribute: (k: string, v: string) => (attributes[k] = v) },
    }
    new Function('localStorage', 'document', THEME_SCRIPT)(storage, document)
    return attributes['data-theme']
  }
  const saved = (value: string | null) => ({
    getItem: (key: string) => (key === THEME_STORAGE_KEY ? value : null),
  })

  expect(run(saved('dark'))).toBe('dark')
  expect(run(saved('light'))).toBe('light')
  expect(run(saved(null))).toBeUndefined()
  expect(run(saved('purple'))).toBeUndefined()
  expect(
    run({
      getItem: () => {
        throw new Error('blocked')
      },
    }),
  ).toBeUndefined()
})

// D-147: the header, hero and bands set data-theme="dark" on themselves. A role's --color-* variable
// resolves once on :root, so plain CSS that used it would take the page's theme there (light veils
// under white text). Plain CSS must use the --theme-* variables, which each data-theme resets.
test('plain CSS uses --theme-* variables, never a role through var(--color-*)', () => {
  const roles = [...css.matchAll(/--color-([a-z-]+):\s*var\(--theme-/g)].map((m) => m[1])
  expect(roles.length).toBeGreaterThan(10)
  const misuse = roles.filter((role) => css.includes(`var(--color-${role})`))
  expect(misuse).toEqual([])
})
