import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, Payload, PayloadRequest } from 'payload'

import { SEARCHABLE_COLLECTIONS, type SearchEntry, type SearchableCollection, searchKey, toSearchEntry } from './entries'

// Keeps the search index (D-120) in step with what visitors can see. After any save, the item is read
// back as stored: a draft saved over a published item leaves the published row untouched, because
// drafts are kept as versions and the stored item stays the published one; an unpublished or
// draft-only item has no row. Deleting an item removes its row.

const INDEX = 'search-index' as const
type Id = number | string

/** The stored (published or not) state of one item, inside the request's transaction. */
async function storedItem(payload: Payload, collection: SearchableCollection, id: Id, req?: PayloadRequest) {
  const doc = await payload.findByID({ collection, id, depth: 0, draft: false, overrideAccess: true, disableErrors: true, ...(req ? { req } : {}) })
  return doc as (Record<string, unknown> & { id: Id; _status?: string | null }) | null
}

const sameEntry = (row: Record<string, unknown>, entry: SearchEntry) =>
  (['kind', 'title', 'summary', 'date', 'path', 'body'] as const).every((field) => (row[field] ?? null) === (entry[field] || null))

/** Writes, updates or removes one key's row so it matches `entry` (null: no row). */
async function putRow(payload: Payload, key: string, entry: SearchEntry | null, req?: PayloadRequest) {
  const scope = { overrideAccess: true, depth: 0, ...(req ? { req } : {}) } as const
  const { docs } = await payload.find({ collection: INDEX, where: { key: { equals: key } }, limit: 1, pagination: false, ...scope })
  const row = docs[0] as unknown as (Record<string, unknown> & { id: Id }) | undefined
  if (!entry) {
    if (row) await payload.delete({ collection: INDEX, id: row.id, ...scope })
    return
  }
  const data = { ...entry, summary: entry.summary || null, body: entry.body || null }
  if (!row) await payload.create({ collection: INDEX, data, ...scope })
  else if (!sameEntry(row, entry)) await payload.update({ collection: INDEX, id: row.id, data, ...scope })
}

const entryFor = (collection: SearchableCollection, doc: Awaited<ReturnType<typeof storedItem>>): SearchEntry | null =>
  doc && doc._status === 'published' ? toSearchEntry(collection, doc) : null

/** Brings one item's row up to date with its stored state. */
export async function syncItem(payload: Payload, collection: SearchableCollection, id: Id, req?: PayloadRequest) {
  await putRow(payload, searchKey(collection, id), entryFor(collection, await storedItem(payload, collection, id, req)), req)
}

/** The hooks a searchable collection adds. */
export function searchIndexHooks(collection: SearchableCollection): { afterChange: CollectionAfterChangeHook; afterDelete: CollectionAfterDeleteHook } {
  return {
    afterChange: async ({ doc, req }) => {
      await syncItem(req.payload, collection, doc.id as Id, req)
      return doc
    },
    afterDelete: async ({ id, req }) => {
      await putRow(req.payload, searchKey(collection, id), null, req)
    },
  }
}

/**
 * Makes the whole index match the published content: adds and updates every published item's row,
 * and removes rows whose item is gone or no longer published. Run by the rebuild task (after the
 * migration that creates the index, and whenever an administrator queues it).
 */
export async function rebuildSearchIndex(payload: Payload, req?: PayloadRequest): Promise<{ indexed: number; removed: number }> {
  const scope = { overrideAccess: true, depth: 0, ...(req ? { req } : {}) } as const
  const wanted = new Map<string, SearchEntry>()
  for (const collection of SEARCHABLE_COLLECTIONS) {
    const { docs } = await payload.find({ collection, where: { _status: { equals: 'published' } }, pagination: false, draft: false, ...scope })
    for (const doc of docs) {
      const entry = toSearchEntry(collection, doc as unknown as Record<string, unknown> & { id: Id })
      if (entry) wanted.set(entry.key, entry)
    }
  }
  for (const [key, entry] of wanted) await putRow(payload, key, entry, req)
  const { docs: rows } = await payload.find({ collection: INDEX, pagination: false, select: { key: true }, ...scope })
  let removed = 0
  for (const row of rows as { id: Id; key: string }[]) {
    if (!wanted.has(row.key)) {
      await payload.delete({ collection: INDEX, id: row.id, ...scope })
      removed++
    }
  }
  return { indexed: wanted.size, removed }
}
