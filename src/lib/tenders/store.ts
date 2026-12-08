import { cache } from 'react'

import { cms } from '@/lib/cms/content'
import type { Tender } from '@/payload-types'

import type { TenderSummary } from './tenders'

// Tenders from the CMS (D-113), read as a visitor (`overrideAccess: false`, no user), so only
// published ones come back (D-049). A tender's address is only compared, never trusted.

const PUBLIC = { overrideAccess: false } as const

const toSummary = (doc: Pick<Tender, 'id' | 'slug' | 'title' | 'reference' | 'publishedDate' | 'closesAt' | 'summary'>): TenderSummary => ({
  id: String(doc.id),
  slug: doc.slug ?? '',
  title: doc.title,
  ...(doc.reference?.trim() ? { reference: doc.reference.trim() } : {}),
  publishedDate: (doc.publishedDate ?? '').slice(0, 10),
  closesAt: doc.closesAt,
  summary: doc.summary,
})

/** Every published tender. */
export const listTenders = cache(async (): Promise<TenderSummary[]> => {
  const { docs } = await (await cms()).find({
    collection: 'tenders',
    ...PUBLIC,
    sort: '-closesAt',
    limit: 500,
    depth: 0,
    select: { slug: true, title: true, reference: true, publishedDate: true, closesAt: true, summary: true, updatedAt: true },
  })
  return docs.filter((doc) => doc.slug).map(toSummary)
})

/** Published tenders' page addresses and when they changed, for the sitemap. */
export const tenderPages = cache(async (): Promise<{ slug: string; updatedAt: string }[]> => {
  const { docs } = await (await cms()).find({ collection: 'tenders', ...PUBLIC, limit: 500, depth: 0, select: { slug: true, updatedAt: true } })
  return docs.flatMap((doc) => (doc.slug ? [{ slug: doc.slug, updatedAt: doc.updatedAt }] : []))
})

/** A published tender by its address, with its documents, or null. */
export const findTender = cache(async (slug: string): Promise<Tender | null> => {
  const { docs } = await (await cms()).find({ collection: 'tenders', ...PUBLIC, where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  return docs[0] ?? null
})
