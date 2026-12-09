import type { TaskConfig } from 'payload'

import { rebuildSearchIndex } from './sync'

/** The job that makes the whole search index match the published content (D-120). */
export const REBUILD_SEARCH_INDEX_TASK = 'rebuildSearchIndex'

// Queued by the migration that creates the index, and run by deploy/run-jobs.sh (every 5 minutes) like
// scheduled publishing. It reads content with the code and schema of the running site, which is why
// the migration only queues it: a migration that read the collections itself would break on a fresh
// database once later migrations change those tables.
export const rebuildSearchIndexTask: TaskConfig<{ input: Record<string, never>; output: { indexed: number; removed: number } }> = {
  slug: REBUILD_SEARCH_INDEX_TASK,
  label: 'Rebuild the search index',
  retries: 2,
  outputSchema: [
    { name: 'indexed', type: 'number', required: true },
    { name: 'removed', type: 'number', required: true },
  ],
  handler: async ({ req }) => ({ output: await rebuildSearchIndex(req.payload, req) }),
}
