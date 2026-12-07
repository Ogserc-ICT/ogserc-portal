import { cache } from 'react'

import { type ImageSource, altOf, cms, imageOf } from '@/lib/cms/content'
import { categoryPathOf, documentHref } from '@/lib/documents/store'
import { DOCUMENT_STATUS_LABEL, type DocumentStatus } from '@/lib/documents/types'
import { hasRichText } from '@/fields/common'
import { safeHref } from '@/lib/safe-href'
import type { Document as CmsDocument, LicenceCategory, Licencee } from '@/payload-types'

import { numberKey } from './numbers'
import { type RegisterEntry, byHolder, licenceeHref } from './register'

// Licencees from the CMS (D-108, D-109), read as a visitor (`overrideAccess: false`, no user), so
// only published records come back (D-049). A link to a category or document that is not published
// comes back as a bare id and is left out. Nothing from the request reaches a query here except a
// profile's own address, which is only compared.

const PUBLIC = { overrideAccess: false } as const
const LIMIT = 1000

export type RegisteredOperator = { name: string; registrationNumber: string }

/**
 * Operators holding a current registration (D-088, D-108), in the order OGSERC registered them: by
 * issue date where given, then by number (numbers run in order of registration).
 */
export const registeredOperators = cache(async (): Promise<RegisteredOperator[]> => {
  const { docs } = await (await cms()).find({ collection: 'licencees', ...PUBLIC, limit: LIMIT, depth: 0, select: { title: true, authorisations: true } })
  const rows = docs.flatMap((doc) =>
    (doc.authorisations ?? [])
      .filter((row) => row.kind === 'registration' && row.status === 'current')
      .map((row) => ({ name: doc.title, registrationNumber: row.number, issued: (row.issueDate ?? '').slice(0, 10) })),
  )
  rows.sort(
    (a, b) =>
      (a.issued || '9999').localeCompare(b.issued || '9999') ||
      a.registrationNumber.localeCompare(b.registrationNumber, 'en', { numeric: true }),
  )
  return rows.map(({ name, registrationNumber }) => ({ name, registrationNumber }))
})

const isoDay = (value: string | null | undefined) => (value ? value.slice(0, 10) : undefined)
const asCategory = (value: unknown): LicenceCategory | undefined =>
  value && typeof value === 'object' && 'slug' in value ? (value as LicenceCategory) : undefined

/** A licencee's published authorisations as register entries. */
function entriesOf(doc: Pick<Licencee, 'title' | 'slug' | 'shortName' | 'location' | 'authorisations'>): RegisterEntry[] {
  const holder = {
    name: doc.title,
    slug: doc.slug,
    ...(doc.shortName ? { shortName: doc.shortName } : {}),
    ...(doc.location ? { location: doc.location } : {}),
  }
  return (doc.authorisations ?? []).map((row) => {
    const category = asCategory(row.category)
    const issueDate = isoDay(row.issueDate)
    const expiryDate = isoDay(row.expiryDate)
    return {
      holder,
      kind: row.kind,
      number: row.number,
      key: numberKey(row.number),
      ...(category?.slug ? { category: { title: category.title, slug: category.slug } } : {}),
      issuedBy: row.issuedBy,
      ...(issueDate ? { issueDate } : {}),
      ...(expiryDate ? { expiryDate } : {}),
      status: row.status,
    }
  })
}

/** Every published authorisation, by holder (FR-LIC-01). */
export const licenceRegister = cache(async (): Promise<RegisterEntry[]> => {
  const { docs } = await (await cms()).find({
    collection: 'licencees',
    ...PUBLIC,
    limit: LIMIT,
    depth: 1,
    select: { title: true, shortName: true, slug: true, location: true, authorisations: true },
  })
  return docs.flatMap(entriesOf).sort(byHolder)
})

export type LicenceCategoryOption = { title: string; slug: string }

/** The published licence categories, in staff's order, for the register's filter. */
export const licenceCategories = cache(async (): Promise<LicenceCategoryOption[]> => {
  const { docs } = await (await cms()).find({
    collection: 'licence-categories',
    ...PUBLIC,
    sort: ['order', 'title'],
    limit: LIMIT,
    depth: 0,
    select: { title: true, slug: true },
  })
  return docs.flatMap((doc) => (doc.slug ? [{ title: doc.title, slug: doc.slug }] : []))
})

export type LinkedDocument = { title: string; reference: string; href: string; status: string }

export type LicenceeProfile = {
  name: string
  slug: string
  shortName?: string
  logo?: { image: ImageSource; alt: string }
  location?: string
  phone?: string
  email?: string
  website?: string
  address?: string
  serviceArea?: string
  authorisations: RegisterEntry[]
  /** Orders and directives that concern it (FR-LIC-02 "related orders"). */
  orders: LinkedDocument[]
  /** Its other regulatory documents. */
  documents: LinkedDocument[]
}

const asDocument = (value: unknown): CmsDocument | undefined =>
  value && typeof value === 'object' && 'slug' in value ? (value as CmsDocument) : undefined

function linkedDocument(doc: CmsDocument): LinkedDocument | undefined {
  if (!doc.slug) return undefined
  return {
    title: doc.title,
    reference: doc.reference ?? '',
    href: documentHref({ categoryPath: categoryPathOf(doc.category), slug: doc.slug }),
    status: DOCUMENT_STATUS_LABEL[doc.documentStatus as DocumentStatus] ?? '',
  }
}

/** A published licencee's profile by its address, or undefined (FR-LIC-02). */
export const findLicencee = cache(async (slug: string): Promise<LicenceeProfile | undefined> => {
  const { docs } = await (await cms()).find({ collection: 'licencees', ...PUBLIC, where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  const doc = docs[0]
  if (!doc) return undefined
  const image = imageOf(doc.logo)
  const linked = (doc.documents ?? []).flatMap((value) => {
    const other = asDocument(value)
    return other ? [{ category: other.category, link: linkedDocument(other) }] : []
  })
  const links = (orders: boolean) =>
    linked.flatMap(({ category, link }) => (link && (category === 'orders-and-directives') === orders ? [link] : []))
  return {
    name: doc.title,
    slug: doc.slug,
    ...(doc.shortName ? { shortName: doc.shortName } : {}),
    ...(image ? { logo: { image, alt: altOf(doc.logo) } } : {}),
    ...(doc.location ? { location: doc.location } : {}),
    ...(doc.phone ? { phone: doc.phone } : {}),
    ...(doc.email ? { email: doc.email } : {}),
    ...(doc.website ? { website: doc.website } : {}),
    ...(doc.address ? { address: doc.address } : {}),
    ...(doc.serviceArea ? { serviceArea: doc.serviceArea } : {}),
    authorisations: entriesOf(doc).sort(byHolder),
    orders: links(true),
    documents: links(false),
  }
})

/** Every published licencee's profile address, for the sitemap. */
export const licenceeProfiles = cache(async (): Promise<{ path: string; updatedAt: string }[]> => {
  const { docs } = await (await cms()).find({ collection: 'licencees', ...PUBLIC, limit: LIMIT, depth: 0, select: { slug: true, updatedAt: true } })
  return docs.flatMap((doc) => (doc.slug ? [{ path: licenceeHref(doc.slug), updatedAt: doc.updatedAt }] : []))
})

export type LinkButton = { href: string; label: string }

/** A licence category with its details for the Licensing & Registration page (FR-LICP-02, D-110). */
export type LicensingCategory = {
  title: string
  slug: string
  description?: unknown
  requirements: string[]
  applicationForm?: LinkButton
  guidelines?: LinkButton
  fees?: { text?: string; link?: LinkButton }
}

type LinkGroup = { link?: string | null; label?: string | null } | null | undefined

/** A button from staff's link and words, or undefined if there is no safe link (D-096). */
function linkButton(group: LinkGroup, usual: string): LinkButton | undefined {
  const href = safeHref(group?.link)
  return href ? { href, label: group?.label?.trim() || usual } : undefined
}

function licensingCategory(doc: LicenceCategory): LicensingCategory | undefined {
  if (!doc.slug) return undefined
  const applicationForm = linkButton(doc.applicationForm, 'View Application Form')
  const guidelines = linkButton(doc.guidelines, 'View Guidelines')
  const feesText = doc.fees?.text?.trim()
  const feesLink = linkButton(doc.fees, 'View fees')
  return {
    title: doc.title,
    slug: doc.slug,
    ...(hasRichText(doc.description) ? { description: doc.description } : {}),
    requirements: (doc.requirements ?? []).map((row) => row.item.trim()).filter(Boolean),
    ...(applicationForm ? { applicationForm } : {}),
    ...(guidelines ? { guidelines } : {}),
    ...(feesText || feesLink ? { fees: { ...(feesText ? { text: feesText } : {}), ...(feesLink ? { link: feesLink } : {}) } } : {}),
  }
}

/** The published licence categories with their details, in staff's order (FR-LICP-01). */
export const licensingCategories = cache(async (): Promise<LicensingCategory[]> => {
  const { docs } = await (await cms()).find({ collection: 'licence-categories', ...PUBLIC, sort: ['order', 'title'], limit: LIMIT, depth: 0 })
  return docs.flatMap((doc) => licensingCategory(doc) ?? [])
})
