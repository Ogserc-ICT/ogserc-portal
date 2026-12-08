import { cache } from 'react'

import { cms } from '@/lib/cms/content'
import type { Event } from '@/payload-types'

import type { EventSummary } from './events'

// Events from the CMS (D-115), read as a visitor (`overrideAccess: false`, no user), so only
// published ones come back (D-049). An event's address is only compared, never trusted.

const PUBLIC = { overrideAccess: false } as const

const toSummary = (doc: Pick<Event, 'id' | 'slug' | 'title' | 'startsAt' | 'endsAt' | 'venue' | 'summary'>): EventSummary => ({
  id: String(doc.id),
  slug: doc.slug ?? '',
  title: doc.title,
  startsAt: doc.startsAt,
  ...(doc.endsAt ? { endsAt: doc.endsAt } : {}),
  venue: doc.venue,
  summary: doc.summary,
})

/** Every published event. */
export const listEvents = cache(async (): Promise<EventSummary[]> => {
  const { docs } = await (await cms()).find({
    collection: 'events',
    ...PUBLIC,
    sort: '-startsAt',
    limit: 500,
    depth: 0,
    select: { slug: true, title: true, startsAt: true, endsAt: true, venue: true, summary: true },
  })
  return docs.filter((doc) => doc.slug).map(toSummary)
})

/** Published events' page addresses and when they changed, for the sitemap. */
export const eventPages = cache(async (): Promise<{ slug: string; updatedAt: string }[]> => {
  const { docs } = await (await cms()).find({ collection: 'events', ...PUBLIC, limit: 500, depth: 0, select: { slug: true, updatedAt: true } })
  return docs.flatMap((doc) => (doc.slug ? [{ slug: doc.slug, updatedAt: doc.updatedAt }] : []))
})

/** A published event by its address, with its files and related documents, or null. */
export const findEvent = cache(async (slug: string): Promise<Event | null> => {
  const { docs } = await (await cms()).find({ collection: 'events', ...PUBLIC, where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  return docs[0] ?? null
})
