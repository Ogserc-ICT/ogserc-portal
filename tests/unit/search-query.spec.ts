import { expect, test } from '@playwright/test'

import {
  HIGHLIGHT_END,
  HIGHLIGHT_START,
  MAX_QUERY_CHARS,
  MAX_QUERY_WORDS,
  editDistance,
  highlightParts,
  parseQuery,
  prefixTsquery,
  suggestSpelling,
} from '../../src/lib/search/query-text'

// The site search's words (D-121): only letters and digits reach the query, every word also matches
// as the start of a longer word, and "Did you mean" comes from the site's own words.

test('only letters and digits become words, lowercased; the text is kept for display', () => {
  expect(parseQuery('  Energy   Caps: Order 002!  ')).toEqual({ text: 'Energy Caps: Order 002!', words: ['energy', 'caps', 'order', '002'], tooShort: false })
  expect(parseQuery("meters:* & !tariff | (x) <-> 'y'").words).toEqual(['meters', 'tariff', 'x', 'y'])
  expect(parseQuery('Ìlànà àgbàrá').words).toEqual(['ìlànà', 'àgbàrá'])
})

test('empty, missing, repeated and too-short queries', () => {
  expect(parseQuery(undefined)).toEqual({ text: '', words: [], tooShort: false })
  expect(parseQuery(['tariff', 'other']).words).toEqual(['tariff'])
  expect(parseQuery('a').tooShort).toBe(true)
  expect(parseQuery('!!').tooShort).toBe(true)
  expect(parseQuery('ab').tooShort).toBe(false)
})

test('long queries are cut', () => {
  expect(parseQuery('x'.repeat(500)).text).toHaveLength(MAX_QUERY_CHARS)
  expect(parseQuery('a b c d e f g h i j k').words).toHaveLength(MAX_QUERY_WORDS)
})

test('every word must match, each as the start of a word', () => {
  expect(prefixTsquery(['regul', 'order'])).toBe('regul:* & order:*')
})

test('edit distance counts a swap of neighbours as one edit, and stops early past the limit', () => {
  expect(editDistance('tariff', 'tariff')).toBe(0)
  expect(editDistance('tarfif', 'tariff')).toBe(1)
  expect(editDistance('metre', 'meter')).toBe(1)
  expect(editDistance('licence', 'license')).toBe(1)
  expect(editDistance('abc', 'xyzxyz', 2)).toBe(3)
})

const site = [
  { word: 'consultation', items: 4 },
  { word: 'tariff', items: 6 },
  { word: 'tariffs', items: 2 },
  { word: 'meter', items: 3 },
  { word: 'order', items: 9 },
]

test('"Did you mean" fixes misspelt words from the site\'s words, preferring fewer edits, then common words', () => {
  expect(suggestSpelling(['consultaton'], site)).toBe('consultation')
  expect(suggestSpelling(['tarrif', 'order'], site)).toBe('tariff order')
  expect(suggestSpelling(['metre'], site)).toBe('meter')
})

test('no suggestion when every word is on the site, starts a site word, is short or has digits', () => {
  expect(suggestSpelling(['tariff'], site)).toBeNull()
  expect(suggestSpelling(['consul'], site)).toBeNull()
  expect(suggestSpelling(['ord'], site)).toBeNull()
  expect(suggestSpelling(['002'], site)).toBeNull()
  expect(suggestSpelling(['zebra'], site)).toBeNull()
})

test('excerpts split into plain and matching parts', () => {
  const excerpt = `The ${HIGHLIGHT_START}tariff${HIGHLIGHT_END} order sets ${HIGHLIGHT_START}tariffs${HIGHLIGHT_END}.`
  expect(highlightParts(excerpt)).toEqual([
    { text: 'The ', match: false },
    { text: 'tariff', match: true },
    { text: ' order sets ', match: false },
    { text: 'tariffs', match: true },
    { text: '.', match: false },
  ])
  expect(highlightParts('No matches here.')).toEqual([{ text: 'No matches here.', match: false }])
})
