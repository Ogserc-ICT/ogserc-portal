import { expect, test } from '@playwright/test'

import {
  applyFilters,
  groupByCodeFamily,
  isFiltered,
  parseFilters,
  yearsOf,
} from '../../src/lib/documents/filters'
import type { RegulatoryDocument } from '../../src/lib/documents/types'

// The Regulatory Instruments overview's filters (FR-DOC-04, D-104) and the Codes page's groups
// (FR-CODE-01).

const doc = (
  slug: string,
  category: string,
  date: string,
  status: RegulatoryDocument['status'] = 'published',
  codeFamily?: string,
) =>
  ({
    slug,
    title: slug,
    categoryPath: `/regulatory-instruments/${category}`,
    publicationDate: date,
    status,
    ...(codeFamily ? { codeFamily } : {}),
  }) as RegulatoryDocument

const docs = [
  doc('order-1', 'orders-and-directives', '2026-10-26'),
  doc('reg-old', 'rules-and-regulations', '2025-03-01', 'superseded'),
  doc('reg-new', 'rules-and-regulations', '2026-05-01'),
  doc('code-x', 'codes', '2024-01-01', 'revoked'),
]
const slugs = (list: RegulatoryDocument[]) => list.map((d) => d.slug)

test('parseFilters keeps only known values and defaults to newest first', () => {
  expect(parseFilters({})).toEqual({ sort: 'newest' })
  expect(
    parseFilters({ category: 'codes', year: '2026', status: 'revoked', sort: 'oldest' }),
  ).toEqual({
    category: 'codes',
    year: '2026',
    status: 'revoked',
    sort: 'oldest',
  })
  // Drafts are never public, so "draft" is not a status a visitor can ask for.
  expect(parseFilters({ category: 'secret', year: '26', status: 'draft', sort: 'random' })).toEqual(
    { sort: 'newest' },
  )
  expect(parseFilters({ year: "2026' OR 1=1", category: ['codes', 'forms'] })).toEqual({
    category: 'codes',
    sort: 'newest',
  })
})

test('applyFilters narrows by category, year and status and sorts by date', () => {
  expect(slugs(applyFilters(docs, { sort: 'newest' }))).toEqual([
    'order-1',
    'reg-new',
    'reg-old',
    'code-x',
  ])
  expect(slugs(applyFilters(docs, { sort: 'oldest' }))).toEqual([
    'code-x',
    'reg-old',
    'reg-new',
    'order-1',
  ])
  expect(slugs(applyFilters(docs, { category: 'rules-and-regulations', sort: 'newest' }))).toEqual([
    'reg-new',
    'reg-old',
  ])
  expect(slugs(applyFilters(docs, { year: '2026', sort: 'newest' }))).toEqual([
    'order-1',
    'reg-new',
  ])
  expect(slugs(applyFilters(docs, { status: 'superseded', sort: 'newest' }))).toEqual(['reg-old'])
  expect(applyFilters(docs, { category: 'codes', status: 'published', sort: 'newest' })).toEqual([])
})

test('yearsOf lists each year once, newest first; isFiltered ignores the sort', () => {
  expect(yearsOf(docs)).toEqual(['2026', '2025', '2024'])
  expect(isFiltered({ sort: 'oldest' })).toBe(false)
  expect(isFiltered({ year: '2026', sort: 'newest' })).toBe(true)
})

test('groupByCodeFamily orders families by name and puts codes without one last', () => {
  const codes = [
    doc('m1', 'codes', '2026-01-01', 'published', 'Metering Code'),
    doc('loose', 'codes', '2026-01-01'),
    doc('d1', 'codes', '2026-02-01', 'published', 'Distribution Code'),
    doc('m2', 'codes', '2026-03-01', 'published', 'Metering Code'),
  ]
  expect(groupByCodeFamily(codes).map(({ family, docs: list }) => [family, slugs(list)])).toEqual([
    ['Distribution Code', ['d1']],
    ['Metering Code', ['m1', 'm2']],
    ['Other codes', ['loose']],
  ])
})

// D-140: the list search box. Every word must appear, in any order and any case.
test('the search words are tidied, capped and match title, reference and summary', () => {
  expect(parseFilters({ q: '  grid   ORDER ' })).toEqual({ q: 'grid ORDER', sort: 'newest' })
  expect(parseFilters({ q: '   ' })).toEqual({ sort: 'newest' })
  expect(parseFilters({ q: 'x'.repeat(500) }).q).toHaveLength(100)
  expect(isFiltered({ q: 'grid', sort: 'newest' })).toBe(true)

  const found = [
    {
      ...doc('a', 'orders-and-directives', '2026-10-26'),
      title: 'Order on the Ogun State Grid',
      reference: 'OGSERC/ORD/2026/001',
      description: '',
    },
    {
      ...doc('b', 'codes', '2026-01-01'),
      title: 'Grid Code',
      reference: '',
      description: 'Operating the network',
    },
  ] as RegulatoryDocument[]
  expect(slugs(applyFilters([...found], { q: 'grid', sort: 'newest' }))).toEqual(['a', 'b'])
  expect(slugs(applyFilters([...found], { q: 'grid order', sort: 'newest' }))).toEqual(['a'])
  expect(slugs(applyFilters([...found], { q: 'ord/2026', sort: 'newest' }))).toEqual(['a'])
  expect(slugs(applyFilters([...found], { q: 'NETWORK', sort: 'newest' }))).toEqual(['b'])
  expect(slugs(applyFilters([...found], { q: 'tariff', sort: 'newest' }))).toEqual([])
})
