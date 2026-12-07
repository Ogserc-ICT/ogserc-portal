import type { Payload } from 'payload'

/**
 * Runs a data migration with Payload's document locking turned off, then turns it back on (D-106).
 *
 * Every Payload update or delete first clears the document's edit locks, and on Postgres that query
 * names a column for every collection in today's config. A data migration written before a later
 * collection existed then fails on a fresh database: it runs before the migration that adds that
 * collection's column. Nobody can be editing while migrations run, so there is nothing to lock or
 * clear. With locking off for a collection or global, Payload skips the check (its documented
 * `lockDocuments: false`).
 */
export async function withoutDocumentLocks<T>(payload: Payload, run: () => Promise<T>): Promise<T> {
  const configs: { lockDocuments?: unknown }[] = [
    ...Object.values(payload.collections).map((collection) => collection.config),
    ...(payload.config.globals ?? []),
  ]
  const saved = configs.map((config) => [config, config.lockDocuments] as const)
  for (const config of configs) config.lockDocuments = false
  try {
    return await run()
  } finally {
    for (const [config, value] of saved) config.lockDocuments = value
  }
}
