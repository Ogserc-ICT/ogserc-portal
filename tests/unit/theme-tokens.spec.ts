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
