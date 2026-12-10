import { DOCUMENT_STATUS_LABEL, type RegulatoryDocument } from '@/lib/documents/types'
import { absoluteUrl } from '@/lib/site-url'

// Structured data (schema.org JSON-LD) for search engines (SRS NFR SEO, D-125). Built only from
// values the pages already show, which come from the CMS; never invented. Pure, so it can be unit
// tested; the JsonLd component serialises it safely.

export type JsonLdObject = { [key: string]: JsonLdValue }
type JsonLdValue = string | number | JsonLdObject | JsonLdValue[] | undefined

const CONTEXT = 'https://schema.org'
const ORGANISATION_NAME = 'Ogun State Electricity Regulatory Commission'
const LOGO_PATH = '/brand/ogserc-logo.png'

/** Drops empty values so the output names only what the CMS actually holds. */
export function compact<T extends JsonLdObject>(value: T): T {
  const entries = Object.entries(value).filter(
    ([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0),
  )
  return Object.fromEntries(entries) as T
}

const organisationId = () => `${absoluteUrl('/')}#organization`

/** A short reference to the Commission, for publisher, author and organizer. */
export const organisationRef = (): JsonLdObject => ({
  '@type': 'GovernmentOrganization',
  '@id': organisationId(),
  name: ORGANISATION_NAME,
  url: absoluteUrl('/'),
})

export type OrganisationInput = {
  addressLines: string[]
  phone: string
  email: string
  socialLinks: { href: string }[]
}

/** The Commission itself, on the homepage, with contact details from the site settings. */
export function organisation(input: OrganisationInput): JsonLdObject {
  const street = input.addressLines.join(', ')
  return compact({
    '@context': CONTEXT,
    ...organisationRef(),
    alternateName: 'OGSERC',
    logo: absoluteUrl(LOGO_PATH),
    email: input.email,
    telephone: input.phone,
    address: street
      ? { '@type': 'PostalAddress', streetAddress: street, addressCountry: 'NG' }
      : undefined,
    sameAs: input.socialLinks.map((link) => link.href),
  })
}

export type Crumb = { label: string; href?: string }

/**
 * The breadcrumb trail as a BreadcrumbList. Crumbs without an address (section headings such as
 * "Media Center") are left out; the current page, last, is named without an address.
 */
export function breadcrumbList(trail: Crumb[]): JsonLdObject | undefined {
  const current = trail.at(-1)
  if (!current) return undefined
  const items = [...trail.slice(0, -1).filter((crumb) => crumb.href), { label: current.label }]
  if (items.length < 2) return undefined
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: items.map((crumb, i) =>
      compact({
        '@type': 'ListItem',
        position: i + 1,
        name: crumb.label,
        item: 'href' in crumb && crumb.href ? absoluteUrl(crumb.href) : undefined,
      }),
    ),
  }
}

export type ArticleInput = {
  title: string
  summary: string
  path: string
  publishedDate: string
  updatedAt?: string
  imagePaths: string[]
}

export function newsArticle(input: ArticleInput): JsonLdObject {
  return compact({
    '@context': CONTEXT,
    '@type': 'NewsArticle',
    headline: input.title,
    description: input.summary,
    url: absoluteUrl(input.path),
    mainEntityOfPage: absoluteUrl(input.path),
    datePublished: input.publishedDate,
    dateModified: input.updatedAt,
    image: input.imagePaths.map((path) => absoluteUrl(path)),
    author: organisationRef(),
    publisher: { ...organisationRef(), logo: absoluteUrl(LOGO_PATH) },
  })
}

export type EventInput = {
  title: string
  summary: string
  path: string
  startsAt: string
  endsAt?: string | null
  venue: string
}

/** An event held in person at its venue, as the CMS records it. */
export function event(input: EventInput): JsonLdObject {
  return compact({
    '@context': CONTEXT,
    '@type': 'Event',
    name: input.title,
    description: input.summary,
    url: absoluteUrl(input.path),
    startDate: input.startsAt,
    endDate: input.endsAt ?? undefined,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: input.venue, address: input.venue },
    organizer: organisationRef(),
  })
}

const MIME_TYPES: Record<string, string> = {
  PDF: 'application/pdf',
  Word: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  Excel: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}

/** A regulatory document with its status (draft, published, superseded, revoked) and its file. */
export function regulatoryDocument(doc: RegulatoryDocument, path: string): JsonLdObject {
  return compact({
    '@context': CONTEXT,
    '@type': 'DigitalDocument',
    name: doc.title,
    identifier: doc.reference,
    description: doc.description,
    url: absoluteUrl(path),
    datePublished: doc.publicationDate,
    version: doc.version,
    creativeWorkStatus: DOCUMENT_STATUS_LABEL[doc.status],
    inLanguage: 'en',
    publisher: organisationRef(),
    encoding: compact({
      '@type': 'MediaObject',
      contentUrl: absoluteUrl(doc.file.href),
      encodingFormat: MIME_TYPES[doc.file.kind],
    }),
  })
}

/**
 * JSON for a `<script type="application/ld+json">` element. Escaping `<` stops a CMS value such
 * as "</script>" from ending the element early (the method in Next.js's JSON-LD guide).
 */
export const serialiseJsonLd = (data: JsonLdObject): string =>
  JSON.stringify(data).replace(/</g, '\\u003c')
