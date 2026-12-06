import { DOCUMENT_CATEGORIES, PUBLIC_STATUSES } from './categories'
import type { RegulatoryDocument } from './types'

// The Regulatory Instruments overview's filters (FR-DOC-04, D-104): category, year and status, and
// newest or oldest first. They arrive in the page address, so a filtered list can be bookmarked or
// shared and the form works without JavaScript. Every value is checked against a fixed list (or,
// for the year, four digits) and anything else is ignored; nothing from the address reaches a query.

export type DocumentFilters = {
  category?: string
  year?: string
  status?: string
  sort: 'newest' | 'oldest'
}

type SearchParams = Record<string, string | string[] | undefined>

const CATEGORY_VALUES = new Set<string>(DOCUMENT_CATEGORIES.map(({ value }) => value))
const STATUS_VALUES = new Set<string>(PUBLIC_STATUSES.map(({ value }) => value))

/** The first value of a parameter, if it was given more than once. */
const first = (value: string | string[] | undefined): string => (Array.isArray(value) ? value[0] : value) ?? ''

/** The filters from a page address; unknown or malformed values are dropped. */
export function parseFilters(params: SearchParams): DocumentFilters {
  const category = first(params.category)
  const year = first(params.year)
  const status = first(params.status)
  return {
    ...(CATEGORY_VALUES.has(category) ? { category } : {}),
    ...(/^\d{4}$/.test(year) ? { year } : {}),
    ...(STATUS_VALUES.has(status) ? { status } : {}),
    sort: first(params.sort) === 'oldest' ? 'oldest' : 'newest',
  }
}

const yearOf = (doc: RegulatoryDocument) => doc.publicationDate.slice(0, 4)
const categoryOf = (doc: RegulatoryDocument) => doc.categoryPath.slice(doc.categoryPath.lastIndexOf('/') + 1)

/** The documents that match, newest or oldest first (by publication date, then title). */
export function applyFilters(docs: RegulatoryDocument[], filters: DocumentFilters): RegulatoryDocument[] {
  const matching = docs.filter(
    (doc) =>
      (!filters.category || categoryOf(doc) === filters.category) &&
      (!filters.year || yearOf(doc) === filters.year) &&
      (!filters.status || doc.status === filters.status),
  )
  const direction = filters.sort === 'oldest' ? 1 : -1
  return matching.sort(
    (a, b) => direction * a.publicationDate.localeCompare(b.publicationDate) || a.title.localeCompare(b.title),
  )
}

/** The years that have documents, newest first, for the year filter. */
export const yearsOf = (docs: RegulatoryDocument[]): string[] =>
  [...new Set(docs.map(yearOf))].sort((a, b) => b.localeCompare(a))

/** Whether any filter narrows the list (the sort alone does not). */
export const isFiltered = (filters: DocumentFilters): boolean =>
  Boolean(filters.category || filters.year || filters.status)

/**
 * Documents grouped by code family for the Codes page (FR-CODE-01), families in alphabetical order
 * and documents without one last, under "Other codes".
 */
export function groupByCodeFamily(docs: RegulatoryDocument[]): { family: string; docs: RegulatoryDocument[] }[] {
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
