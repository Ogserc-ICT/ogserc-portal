import { DOCUMENT_CATEGORIES, PUBLIC_STATUSES } from './categories'
import type { RegulatoryDocument } from './types'

// The Regulatory Instruments overview's filters (FR-DOC-04, D-104): category, year and status, and
// newest or oldest first; plus the list search box on every list (D-140), which matches words in the
// title, reference, summary and type. They arrive in the page address, so a filtered list can be bookmarked or
// shared and the form works without JavaScript. Every value is checked against a fixed list (or,
// for the year, four digits) and anything else is ignored; nothing from the address reaches a query.

export type DocumentFilters = {
  /** Words to search for, already trimmed and at most QUERY_MAX characters. */
  q?: string
  category?: string
  year?: string
  status?: string
  sort: 'newest' | 'oldest'
}

type SearchParams = Record<string, string | string[] | undefined>

const CATEGORY_VALUES = new Set<string>(DOCUMENT_CATEGORIES.map(({ value }) => value))
const STATUS_VALUES = new Set<string>(PUBLIC_STATUSES.map(({ value }) => value))

/** The first value of a parameter, if it was given more than once. */
const first = (value: string | string[] | undefined): string =>
  (Array.isArray(value) ? value[0] : value) ?? ''

export const QUERY_MAX = 100

/** The search words from a page address: spaces collapsed, cut to QUERY_MAX characters. */
export const parseQuery = (params: SearchParams): string =>
  first(params.q).replace(/\s+/g, ' ').trim().slice(0, QUERY_MAX)

/** The filters from a page address; unknown or malformed values are dropped. */
export function parseFilters(params: SearchParams): DocumentFilters {
  const q = parseQuery(params)
  const category = first(params.category)
  const year = first(params.year)
  const status = first(params.status)
  return {
    ...(q ? { q } : {}),
    ...(CATEGORY_VALUES.has(category) ? { category } : {}),
    ...(/^\d{4}$/.test(year) ? { year } : {}),
    ...(STATUS_VALUES.has(status) ? { status } : {}),
    sort: first(params.sort) === 'oldest' ? 'oldest' : 'newest',
  }
}

const yearOf = (doc: RegulatoryDocument) => doc.publicationDate.slice(0, 4)
const categoryOf = (doc: RegulatoryDocument) =>
  doc.categoryPath.slice(doc.categoryPath.lastIndexOf('/') + 1)

/** Whether a document has every word of the search, in any order and any case. */
export function matchesQuery(doc: RegulatoryDocument, q: string | undefined): boolean {
  if (!q) return true
  const text = [doc.title, doc.reference, doc.description, doc.typeLabel, doc.codeFamily]
    .filter(Boolean)
    .join(' ')
    .toLocaleLowerCase('en')
  return q
    .toLocaleLowerCase('en')
    .split(' ')
    .every((word) => text.includes(word))
}

/** The documents that match, newest or oldest first (by publication date, then title). */
export function applyFilters(
  docs: RegulatoryDocument[],
  filters: DocumentFilters,
): RegulatoryDocument[] {
  const matching = docs.filter(
    (doc) =>
      matchesQuery(doc, filters.q) &&
      (!filters.category || categoryOf(doc) === filters.category) &&
      (!filters.year || yearOf(doc) === filters.year) &&
      (!filters.status || doc.status === filters.status),
  )
  const direction = filters.sort === 'oldest' ? 1 : -1
  return matching.sort(
    (a, b) =>
      direction * a.publicationDate.localeCompare(b.publicationDate) ||
      a.title.localeCompare(b.title),
  )
}

/** The years that have documents, newest first, for the year filter. */
export const yearsOf = (docs: RegulatoryDocument[]): string[] =>
  [...new Set(docs.map(yearOf))].sort((a, b) => b.localeCompare(a))

/** Whether any filter narrows the list (the sort alone does not). */
export const isFiltered = (filters: DocumentFilters): boolean =>
  Boolean(filters.q || filters.category || filters.year || filters.status)

/**
 * Documents grouped by code family for the Codes page (FR-CODE-01), families in alphabetical order
 * and documents without one last, under "Other codes".
 */
export function groupByCodeFamily(
  docs: RegulatoryDocument[],
): { family: string; docs: RegulatoryDocument[] }[] {
  const groups = new Map<string, RegulatoryDocument[]>()
  for (const doc of docs) {
    const family = doc.codeFamily ?? ''
    groups.set(family, [...(groups.get(family) ?? []), doc])
  }
  const named = [...groups.keys()].filter(Boolean).sort((a, b) => a.localeCompare(b))
  return [
    ...named.map((family) => ({ family, docs: groups.get(family)! })),
    ...(groups.has('') ? [{ family: 'Other codes', docs: groups.get('')! }] : []),
  ]
}
