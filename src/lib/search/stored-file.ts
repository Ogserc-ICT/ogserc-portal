import { readFile } from 'node:fs/promises'
import path from 'node:path'

import type { Payload, PayloadRequest } from 'payload'

// Reads an uploaded document file's bytes wherever it is stored (D-122): through the collection's
// upload handlers, which the storage plugin adds for the S3 bucket in production (D-086), or from the
// local folder in development and tests. Used by the job that extracts text from files uploaded
// before text extraction existed.

type StoredFile = { id: number | string; filename?: string | null; prefix?: string | null }

export async function readStoredFile(payload: Payload, req: PayloadRequest, doc: StoredFile): Promise<Uint8Array | null> {
  const filename = doc.filename ? path.basename(doc.filename) : ''
  if (!filename) return null
  const upload = payload.collections['document-files'].config.upload
  // The S3 handler reads request headers (range, ETag); a job's request may have none.
  const fileReq = (req.headers ? req : { ...req, headers: new Headers() }) as PayloadRequest
  for (const handler of upload.handlers ?? []) {
    const response = await handler(fileReq, { doc: doc as never, params: { collection: 'document-files', filename, ...(doc.prefix ? { prefix: doc.prefix } : {}) } })
    if (response instanceof Response) return response.ok ? new Uint8Array(await response.arrayBuffer()) : null
  }
  if (!upload.staticDir) return null
  try {
    return new Uint8Array(await readFile(path.join(path.resolve(upload.staticDir), filename)))
  } catch {
    return null
  }
}
