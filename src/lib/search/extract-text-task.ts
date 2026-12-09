import type { TaskConfig } from 'payload'

import { FILE_TEXT_FROM_JOB, fileText } from './pdf-text'
import { readStoredFile } from './stored-file'

/** The job that reads the text of document files uploaded before text extraction existed (D-122). */
export const EXTRACT_FILE_TEXT_TASK = 'extractFileText'

// Queued by the migration that adds text extraction, and run by deploy/run-jobs.sh (every 5 minutes)
// like the search index's rebuild (D-120). New uploads are read when they arrive; this job only takes
// files with no text status yet, so running it again is harmless. Saving a file's text re-indexes the
// published items that use it (the collection's afterChange hook).
export const extractFileTextTask: TaskConfig<{ input: Record<string, never>; output: { read: number; failed: number } }> = {
  slug: EXTRACT_FILE_TEXT_TASK,
  label: 'Read the text of uploaded PDFs',
  retries: 2,
  outputSchema: [
    { name: 'read', type: 'number', required: true },
    { name: 'failed', type: 'number', required: true },
  ],
  handler: async ({ req }) => {
    const { payload } = req
    const { docs } = await payload.find({
      collection: 'document-files',
      where: { textStatus: { exists: false } },
      pagination: false,
      depth: 0,
      overrideAccess: true,
      select: { filename: true, prefix: true },
      req,
    })
    let read = 0
    let failed = 0
    for (const doc of docs) {
      const bytes = await readStoredFile(payload, req, doc)
      const result = bytes ? await fileText(bytes) : { status: 'unreadable' as const, text: null }
      if (!bytes) failed++
      await payload.update({ collection: 'document-files', id: doc.id, data: { textStatus: result.status, searchText: result.text }, depth: 0, overrideAccess: true, context: { [FILE_TEXT_FROM_JOB]: true }, req })
      read++
    }
    return { output: { read, failed } }
  },
}
