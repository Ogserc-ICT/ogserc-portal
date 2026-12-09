import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, Payload, PayloadRequest } from 'payload'

import { FILE_FIELDS, SEARCHABLE_COLLECTIONS, type SearchEntry, type SearchableCollection, fileIdsOf, searchKey, toSearchEntry } from './entries'

// Keeps the search index (D-120) in step with what visitors can see. After any save, the item is read
// back as stored: a draft saved over a published item leaves the published row untouched, because
// drafts are kept as versions and the stored item stays the published one; an unpublished or
// draft-only item has no row. Deleting an item removes its row. The text of the PDFs an item uses is
// searched with it (D-122), so a file whose text changes brings the items that use it up to date.

const INDEX = 'search-index' as const
type Id = number | string
type Item = Record<string, unknown> & { id: Id; _status?: string | null }

const scopeOf = (req?: PayloadRequest) => ({ overrideAccess: true, depth: 0, ...(req ? { req } : {}) }) as const

/** The stored (published or not) state of one item, inside the request's transaction. */
async function storedItem(payload: Payload, collection: SearchableCollection, id: Id, req?: PayloadRequest) {
  const doc = await payload.findByID({ collection, id, draft: false, disableErrors: true, ...scopeOf(req) })
  return doc as Item | null
}

/** The searchable text of these document files, by id. */
async function fileTexts(payload: Payload, ids: Id[] | 'all', req?: PayloadRequest): Promise<Map<string, string>> {
  if (ids !== 'all' && ids.length === 0) return new Map()
  const { docs } = await payload.find({
    collection: 'document-files',
    where: ids === 'all' ? { searchText: { exists: true } } : { id: { in: ids } },
    pagination: false,
    select: { searchText: true },
    ...scopeOf(req),
  })
  return new Map(docs.map((doc) => [String(doc.id), doc.searchText ?? '']))
}

const textOfFiles = (collection: SearchableCollection, doc: Item, texts: Map<string, string>) =>
  fileIdsOf(collection, doc)
    .map((id) => texts.get(String(id)) ?? '')
    .filter(Boolean)
    .join('\n')

const sameEntry = (row: Record<string, unknown>, entry: SearchEntry) =>
  (['kind', 'title', 'summary', 'date', 'path', 'body'] as const).every((field) => (row[field] ?? null) === (entry[field] || null))

/** Writes, updates or removes one key's row so it matches `entry` (null: no row). */
async function putRow(payload: Payload, key: string, entry: SearchEntry | null, req?: PayloadRequest) {
  const scope = scopeOf(req)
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

/** Brings one item's row up to date with its stored state. */
export async function syncItem(payload: Payload, collection: SearchableCollection, id: Id, req?: PayloadRequest) {
  const doc = await storedItem(payload, collection, id, req)
  let entry: SearchEntry | null = null
  if (doc && doc._status === 'published') {
    const texts = await fileTexts(payload, fileIdsOf(collection, doc), req)
    entry = toSearchEntry(collection, doc, textOfFiles(collection, doc, texts))
  }
  await putRow(payload, searchKey(collection, id), entry, req)
}

/** Re-indexes every published item that uses this document file (after its text changed). */
export async function syncItemsUsingFile(payload: Payload, fileId: Id, req?: PayloadRequest) {
  for (const [collection, fields] of Object.entries(FILE_FIELDS) as [SearchableCollection, string[]][]) {
    const { docs } = await payload.find({
      collection,
      where: { or: fields.map((field) => ({ [field]: { equals: fileId } })) },
      draft: false,
      pagination: false,
      select: {},
      ...scopeOf(req),
    })
    for (const doc of docs) await syncItem(payload, collection, doc.id, req)
  }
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
  const scope = scopeOf(req)
  const texts = await fileTexts(payload, 'all', req)
  const wanted = new Map<string, SearchEntry>()
  for (const collection of SEARCHABLE_COLLECTIONS) {
    const { docs } = await payload.find({ collection, where: { _status: { equals: 'published' } }, pagination: false, draft: false, ...scope })
    for (const doc of docs as unknown as Item[]) {
      const entry = toSearchEntry(collection, doc, textOfFiles(collection, doc, texts))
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
