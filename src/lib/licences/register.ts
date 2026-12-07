import { AUTHORISATION_KINDS, type AuthorisationKind, type AuthorisationStatus, type Issuer } from './kinds'
import { numberKey } from './numbers'

// The licencee register and verification (FR-LIC-01, FR-LIC-03, D-109). Pure, so it can be unit
// tested: the pages read the published records once, then search, filter and verify here. Values
// from the page address are checked against fixed lists or trimmed and capped, and only compared;
// none reaches a database query.

export const LICENCES_PATH = '/licences'
/** A licencee's profile page (FR-LIC-02). */
export const licenceeHref = (slug: string) => `${LICENCES_PATH}/${slug}`

/** A licence category on the Licensing & Registration page (FR-LICP-01, D-110). */
export const licensingHref = (slug: string) => `/mandate/licensing-and-registration/${slug}`
/** The Pages entry holding staff's introduction and text for that page. */
export const LICENSING_PAGE_SLUG = 'licensing-and-registration'

/** One published licence, permit or registration, with its holder. */
export type RegisterEntry = {
  holder: { name: string; slug: string; shortName?: string; location?: string }
  kind: AuthorisationKind
  number: string
  /** The number as compared: no spaces, capitals (D-108). */
  key: string
  category?: { title: string; slug: string }
  issuedBy: Issuer
  issueDate?: string
  expiryDate?: string
  status: AuthorisationStatus
}

/**
 * What the record means on a given day: its status, except that a current authorisation past its
 * expiry date (Lagos date) counts as expired.
 */
export const standingOf = (entry: Pick<RegisterEntry, 'status' | 'expiryDate'>, today: string): AuthorisationStatus =>
  entry.status === 'current' && entry.expiryDate && entry.expiryDate < today ? 'expired' : entry.status

export type RegisterFilters = { q?: string; kind?: AuthorisationKind; category?: string; status?: AuthorisationStatus }

type SearchParams = Record<string, string | string[] | undefined>

/** The longest search kept: longer than any name or number staff can enter. */
export const MAX_QUERY = 200

const first = (value: string | string[] | undefined): string => (Array.isArray(value) ? value[0] : value) ?? ''
const trimmed = (value: string | string[] | undefined) => first(value).trim().slice(0, MAX_QUERY)

const KINDS = new Set<string>(AUTHORISATION_KINDS.map(({ value }) => value))
const STATUSES = new Set<string>(['current', 'suspended', 'expired', 'revoked'])

/** The register's filters from a page address; unknown values are dropped. */
export function parseRegisterFilters(params: SearchParams, categorySlugs: readonly string[]): RegisterFilters {
  const q = trimmed(params.q)
  const kind = first(params.kind)
  const category = first(params.category)
  const status = first(params.status)
  return {
    ...(q ? { q } : {}),
    ...(KINDS.has(kind) ? { kind: kind as AuthorisationKind } : {}),
    ...(categorySlugs.includes(category) ? { category } : {}),
    ...(STATUSES.has(status) ? { status: status as AuthorisationStatus } : {}),
  }
}

export const isFiltered = (filters: RegisterFilters): boolean => Object.keys(filters).length > 0

/** Whether the search words match the holder's name or short name, or the number. */
function matchesQuery(entry: RegisterEntry, q: string): boolean {
  const words = q.toLowerCase()
  const names = [entry.holder.name, entry.holder.shortName ?? ''].map((name) => name.toLowerCase())
  if (names.some((name) => name.includes(words))) return true
  const key = numberKey(q)
  return key !== '' && entry.key.includes(key)
}

const KIND_ORDER = AUTHORISATION_KINDS.map(({ value }) => value) as string[]

/** By holder, then kind (licence, permit, registration), then number. */
export const byHolder = (a: RegisterEntry, b: RegisterEntry): number =>
  a.holder.name.localeCompare(b.holder.name) ||
  KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
  a.number.localeCompare(b.number, 'en', { numeric: true })

/** The entries that match, in register order. */
export function filterRegister(entries: readonly RegisterEntry[], filters: RegisterFilters, today: string): RegisterEntry[] {
  return entries
    .filter(
      (entry) =>
        (!filters.q || matchesQuery(entry, filters.q)) &&
        (!filters.kind || entry.kind === filters.kind) &&
        (!filters.category || entry.category?.slug === filters.category) &&
        (!filters.status || standingOf(entry, today) === filters.status),
    )
    .sort(byHolder)
}

/** The number a visitor asked to verify, as typed (trimmed), or undefined. */
export function parseVerifyNumber(params: SearchParams): string | undefined {
  const typed = first(params.number).trim().slice(0, MAX_QUERY)
  return numberKey(typed) ? typed : undefined
}

export type Verification =
  | { found: false; number: string }
  | { found: true; number: string; entry: RegisterEntry; standing: AuthorisationStatus }

/**
 * The published authorisation with this number, ignoring spaces and letter case (D-108), and its
 * standing today. Numbers are unique, so there is at most one.
 */
export function verify(entries: readonly RegisterEntry[], number: string, today: string): Verification {
  const key = numberKey(number)
  const entry = entries.find((candidate) => candidate.key === key)
  return entry ? { found: true, number, entry, standing: standingOf(entry, today) } : { found: false, number }
}
