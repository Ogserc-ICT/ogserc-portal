import { cache } from 'react'

import { cms } from '@/lib/cms/content'
import { documentFilePath } from '@/lib/media-path'
import type { Document as CmsDocument, DocumentFile as CmsFile } from '@/payload-types'

import { isOpenForComments } from './consultation'
import { documentBlocks } from './rich-text'
import type { Consultation, DocumentLink, DocumentStatus, RegulatoryDocument } from './types'

// Regulatory documents from the Documents collection (D-091, D-102), as the pages show them. Every
// query runs as a visitor (`overrideAccess: false`, no user), so only published documents come
// back, and related documents that are not published are left out (D-049). Never pass a request's
// values into a query here except a page's own address, which is only compared. React's `cache`
// shares a result within one request; nothing is kept between requests (D-051).

export const CATEGORY_BASE = '/regulatory-instruments'
const PUBLIC = { overrideAccess: false } as const
/** Enough for related documents and, in a consultation, their files. */
const DEPTH = 2
const LIMIT = 500

const isoDay = (value: string | null | undefined) => (value ?? '').slice(0, 10)
export const categoryPathOf = (category: string) => `${CATEGORY_BASE}/${category}`
const categoryOfPath = (path: string) => path.slice(CATEGORY_BASE.length + 1)

const FILE_KINDS: Record<string, string> = {
  'application/pdf': 'PDF',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel',
}

const asFile = (value: unknown): CmsFile | undefined =>
  value && typeof value === 'object' && 'filename' in value ? (value as CmsFile) : undefined
const asDocument = (value: unknown): CmsDocument | undefined =>
  value && typeof value === 'object' && 'slug' in value ? (value as CmsDocument) : undefined

/**
 * A linked document the visitor may see, or undefined. A link to a document that is not published
 * comes back from Payload as a bare id (D-049), so it is left out.
 */
function linkOf(value: unknown): DocumentLink | undefined {
  const other = asDocument(value)
  if (!other?.slug) return undefined
  return {
    title: other.title,
    reference: other.reference ?? '',
    href: documentHref({ categoryPath: categoryPathOf(other.category), slug: other.slug }),
  }
}

const idOf = (value: unknown) => (value && typeof value === 'object' && 'id' in value ? (value as { id: unknown }).id : value)

function consultationOf(doc: CmsDocument): Consultation | undefined {
  const c = doc.consultation
  if (doc.category !== 'consultation' || !c?.closingDate) return undefined
  const closingDate = isoDay(c.closingDate)
  const finalDocument = linkOf(c.finalDocument)
  return {
    closingDate,
    open: isOpenForComments(closingDate),
    ...(finalDocument ? { finalDocument } : {}),
    ...(c.hearingDate ? { hearing: { date: isoDay(c.hearingDate), place: c.hearingPlace ?? '' } } : {}),
    email: c.commentEmail ?? '',
    address: c.commentAddress ?? '',
    ...(c.subjectLine ? { subjectLine: c.subjectLine } : {}),
  }
}

/** A CMS document as the pages show it, or undefined if its file is not available. */
function toDocument(doc: CmsDocument, withRelated = true): RegulatoryDocument | undefined {
  const file = asFile(doc.file)
  const href = documentFilePath(file?.url)
  if (!file || !href) return undefined
  const consultation = consultationOf(doc)
  const related = withRelated
    ? (doc.related ?? []).flatMap((value) => {
        const other = asDocument(value)
        const mapped = other && other.id !== doc.id ? toDocument(other, false) : undefined
        return mapped ? [mapped] : []
      })
    : []
  const text = documentBlocks(doc.body)
  // Kept after the status changes back, so only a superseded document shows it.
  const supersededBy = doc.documentStatus === 'superseded' ? linkOf(doc.supersededBy) : undefined
  return {
    slug: doc.slug ?? '',
    title: doc.title,
    categoryPath: categoryPathOf(doc.category),
    typeLabel: doc.typeLabel ?? '',
    reference: doc.reference ?? '',
    publicationDate: isoDay(doc.publicationDate),
    ...(doc.effectiveDate ? { effectiveDate: isoDay(doc.effectiveDate) } : {}),
    description: doc.description,
    status: doc.documentStatus as DocumentStatus,
    ...(doc.version ? { version: doc.version } : {}),
    ...(doc.codeFamily?.trim() ? { codeFamily: doc.codeFamily.trim() } : {}),
    ...(doc.registration?.scheduleCategory
      ? { registration: { scheduleCategory: doc.registration.scheduleCategory, fee: doc.registration.fee ?? '' } }
      : {}),
    file: {
      href,
      kind: FILE_KINDS[file.mimeType ?? ''] ?? 'File',
      downloadName: file.filename ?? '',
      sizeBytes: file.filesize ?? 0,
      ...(doc.filePages ? { pages: doc.filePages } : {}),
      description: doc.fileDescription ?? '',
    },
    ...(text ? { text } : {}),
    ...(doc.enquiries?.email ? { enquiries: { email: doc.enquiries.email, note: doc.enquiries.note ?? '' } } : {}),
    ...(consultation ? { consultation } : {}),
    ...(supersededBy ? { supersededBy } : {}),
    replaces: [],
    related,
    tags: doc.tags ?? [],
  }
}

const mapAll = (docs: CmsDocument[]) => docs.flatMap((doc) => toDocument(doc) ?? [])

/** Every published document, newest first. */
export const allDocuments = cache(async (): Promise<RegulatoryDocument[]> => {
  const { docs } = await (await cms()).find({ collection: 'documents', ...PUBLIC, sort: ['-publicationDate', '-createdAt'], limit: LIMIT, depth: DEPTH })
  return mapAll(docs)
})

/** The published documents of one category (its page address), newest first. */
export const documentsInCategory = cache(async (categoryPath: string): Promise<RegulatoryDocument[]> => {
  const { docs } = await (await cms()).find({
    collection: 'documents',
    ...PUBLIC,
    where: { category: { equals: categoryOfPath(categoryPath) } },
    sort: ['-publicationDate', '-createdAt'],
    limit: LIMIT,
    depth: DEPTH,
  })
  return mapAll(docs)
})

/** A published document by its category's address and its own, or undefined. */
export const findDocument = cache(async (categoryPath: string, slug: string): Promise<RegulatoryDocument | undefined> => {
  const { docs } = await (await cms()).find({
    collection: 'documents',
    ...PUBLIC,
    where: { and: [{ category: { equals: categoryOfPath(categoryPath) } }, { slug: { equals: slug } }] },
    limit: 1,
    depth: DEPTH,
  })
  const found = docs[0] ? toDocument(docs[0]) : undefined
  return found && docs[0] ? { ...found, ...(await linksTo(docs[0].id, found)) } : undefined
})

const keyOf = (doc: { categoryPath: string; slug: string }) => `${doc.categoryPath}/${doc.slug}`

/**
 * The links that other published documents make to this one, so they show on both (step 6 plan,
 * slice 4): those naming it as related join its related documents, and those naming it as their
 * replacement are the documents it replaces.
 */
async function linksTo(id: number, doc: RegulatoryDocument): Promise<Pick<RegulatoryDocument, 'related' | 'replaces'>> {
  const { docs } = await (await cms()).find({
    collection: 'documents',
    ...PUBLIC,
    where: {
      and: [{ id: { not_equals: id } }, { or: [{ related: { in: [id] } }, { supersededBy: { equals: id } }] }],
    },
    sort: ['-publicationDate', '-createdAt'],
    limit: LIMIT,
    depth: 1,
  })
  const related = [...doc.related]
  const seen = new Set(related.map(keyOf))
  const replaces: DocumentLink[] = []
  for (const other of docs) {
    const names = (other.related ?? []).some((value) => idOf(value) === id)
    const mapped = names ? toDocument(other, false) : undefined
    if (mapped && !seen.has(keyOf(mapped))) {
      seen.add(keyOf(mapped))
      related.push(mapped)
    }
    const link = other.documentStatus === 'superseded' && idOf(other.supersededBy) === id ? linkOf(other) : undefined
    if (link) replaces.push(link)
  }
  return { related, replaces }
}

/** How many published documents each category has, by its page address. */
export const categoryCounts = cache(async (): Promise<Map<string, number>> => {
  const { docs } = await (await cms()).find({ collection: 'documents', ...PUBLIC, limit: LIMIT, depth: 0, select: { category: true } })
  const counts = new Map<string, number>()
  for (const doc of docs) counts.set(categoryPathOf(doc.category), (counts.get(categoryPathOf(doc.category)) ?? 0) + 1)
  return counts
})

/**
 * Every public document in the same consultation as this one (a paper and the draft it consults
 * on: related documents that are out for consultation too), this one first. Empty when the document
 * is not out for consultation.
 */
export const consultationDocuments = (doc: RegulatoryDocument): RegulatoryDocument[] =>
  doc.consultation ? [doc, ...doc.related.filter((other) => other.consultation)] : []

export const FORMS_PATH = categoryPathOf('forms')

/**
 * A document's own page. Forms have none: each is an entry on the Forms page, at its anchor
 * (`#reg-01c`, D-063, D-103), where the selection guide and how to submit sit beside it (D-104).
 */
export const documentHref = (doc: Pick<RegulatoryDocument, 'categoryPath' | 'slug'>): string =>
  doc.categoryPath === FORMS_PATH ? `${doc.categoryPath}#${doc.slug}` : `${doc.categoryPath}/${doc.slug}`

/** Whether the document has a page of its own (for the sitemap). */
export const hasOwnPage = (doc: RegulatoryDocument): boolean => !documentHref(doc).includes('#')

/** By reference, so the registration forms run REG-01A to REG-01K. */
export const byReference = (a: RegulatoryDocument, b: RegulatoryDocument): number =>
  a.reference.localeCompare(b.reference, 'en', { numeric: true })

const sizeOf = (bytes: number) => (bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`)

/** "PDF, 2.5 MB, 20 pages", or without the pages when they are not given. */
export const fileSummary = (doc: RegulatoryDocument): string =>
  [doc.file.kind, sizeOf(doc.file.sizeBytes), ...(doc.file.pages ? [`${doc.file.pages} pages`] : [])].join(', ')

/**
 * A download link's accessible name, unique on a page and starting with its visible text:
 * "Download REG-01C (Generation of 10 MW or more), Word, 406 KB" for a form (D-067),
 * "Download OGSERC/ORD/2026/001, PDF, 2.5 MB, 20 pages" for other documents.
 */
export const downloadLabel = (doc: RegulatoryDocument): string =>
  doc.categoryPath === FORMS_PATH
    ? `Download ${doc.reference} (${doc.title}), ${fileSummary(doc)}`
    : `Download ${doc.reference}, ${fileSummary(doc)}`
