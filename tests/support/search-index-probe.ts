// Test-only: looks at the search index (D-120), which nobody can read through Payload. Run by
// tests/e2e-db/search-index.spec.ts through db-script.ts:
//   pnpm payload run tests/support/search-index-probe.ts read <words> <key>...
//     the rows for these keys, and which of them a full-text search for <words> finds (the same
//     generated column and GIN index the search page uses);
//   pnpm payload run tests/support/search-index-probe.ts rebuild <key>...
//     removes these keys' rows, adds a row for an item that does not exist, queues the rebuild task
//     and runs it, then reports the rows and whether the made-up row is gone;
//   pnpm payload run tests/support/search-index-probe.ts extract <fileId> <key>...
//     clears that document file's text, as if uploaded before D-122, queues the text job and runs
//     it, then reports the file's text status and the rows.
//
// Same safeguards as read-lock.ts: the guard, DATABASE_URL must be the test database, and the live
// connection must report it. It changes only search index rows, the text of the file it is given and the job it queues. The result is
// written to E2E_SCRIPT_CONFIRM_FILE, because `payload run` can exit with code 0 without running (D-047).

import { writeFile } from 'node:fs/promises'

import { databaseIdentity, describeDatabase, sameDatabase } from '../../src/lib/db/identity'
import { assertWipeableTestDatabase } from './test-db'

export type IndexRow = { kind: string; title: string; summary: string | null; date: string | null; path: string; body: string | null }

export type ProbeResult = {
  rows: Record<string, IndexRow | null>
  /** Keys a full-text search for the words found ("read" only). */
  matches: string[]
  /** Whether the made-up row was removed and the job finished ("rebuild" only). */
  staleRemoved?: boolean
  jobSucceeded?: boolean
  /** The file's text status after the job ("extract" only). */
  textStatus?: string | null
}

const STALE_KEY = 'news:999999999'

function fail(message: string): never {
  console.error(`[search-index-probe] ${message}`)
  process.exit(1)
}

async function main(): Promise<void> {
  const [mode, ...rest] = process.argv.slice(2)
  if (mode !== 'read' && mode !== 'rebuild' && mode !== 'extract') fail('Pass "read <words> <key>...", "rebuild <key>..." or "extract <fileId> <key>...".')
  const words = mode === 'read' ? (rest.shift() ?? '') : ''
  const fileId = mode === 'extract' ? Number(rest.shift()) : 0
  if (mode === 'extract' && !Number.isInteger(fileId)) fail('Pass the id of a document file.')
  const keys = rest
  if (keys.length === 0 || keys.some((key) => !/^[a-z-]+:\d+$/.test(key))) fail('Pass one or more keys such as news:12.')
  if (!process.env.PROTECTED_DATABASE_URL) fail('PROTECTED_DATABASE_URL is not set.')
  if (!process.env.E2E_SCRIPT_CONFIRM_FILE) fail('E2E_SCRIPT_CONFIRM_FILE is not set.')
  const target = assertWipeableTestDatabase({ ...process.env, DATABASE_URL: process.env.PROTECTED_DATABASE_URL })
  const connectingTo = databaseIdentity(process.env.DATABASE_URL)
  if (!connectingTo || !sameDatabase(connectingTo, target)) {
    fail(`DATABASE_URL (${describeDatabase(connectingTo)}) is not the test database (${describeDatabase(target)}).`)
  }

  const [{ createLocalReq, getPayload }, { default: config }, { connectedDatabase }, { sql }] = await Promise.all([
    import('payload'),
    import('../../src/payload.config'),
    import('../../src/lib/startup'),
    import('@payloadcms/db-postgres'),
  ])
  const payload = await getPayload({ config })
  const live = await connectedDatabase(payload)
  if (!sameDatabase(live, target)) fail(`The live connection is ${describeDatabase(live)}. Nothing was read.`)
  const scope = { overrideAccess: true, depth: 0 } as const
  // Jobs run as on the live server, where deploy/run-jobs.sh starts them through the REST endpoint:
  // the job's request says REST, which once capped its queries at 10 rows (D-123).
  const jobReq = await createLocalReq({}, payload)
  jobReq.payloadAPI = 'REST'
  const result: ProbeResult = { rows: {}, matches: [] }

  if (mode === 'rebuild') {
    await payload.delete({ collection: 'search-index', where: { key: { in: [...keys, STALE_KEY] } }, ...scope })
    await payload.create({ collection: 'search-index', data: { key: STALE_KEY, kind: 'news', title: '[Test] gone', path: '/media-center/news/gone' }, ...scope })
    const job = await payload.jobs.queue({ task: 'rebuildSearchIndex', input: {} })
    const run = await payload.jobs.runByID({ id: job.id, req: jobReq })
    result.jobSucceeded = (run.jobStatus as Record<string, { status?: string }> | undefined)?.[String(job.id)]?.status === 'success'
    const { totalDocs } = await payload.find({ collection: 'search-index', where: { key: { equals: STALE_KEY } }, limit: 1, ...scope })
    result.staleRemoved = totalDocs === 0
  }

  if (mode === 'extract') {
    // Parameterised. Straight to the table: through Payload, the upload hook keeps the stored text.
    await payload.db.drizzle.execute(sql`update document_files set text_status = null, search_text = null where id = ${fileId}`)
    const job = await payload.jobs.queue({ task: 'extractFileText', input: {} })
    const run = await payload.jobs.runByID({ id: job.id, req: jobReq })
    result.jobSucceeded = (run.jobStatus as Record<string, { status?: string }> | undefined)?.[String(job.id)]?.status === 'success'
    const file = await payload.findByID({ collection: 'document-files', id: fileId, ...scope })
    result.textStatus = file.textStatus ?? null
  }

  const { docs } = await payload.find({ collection: 'search-index', where: { key: { in: keys } }, pagination: false, ...scope })
  for (const key of keys) {
    const row = docs.find((doc) => doc.key === key)
    result.rows[key] = row ? { kind: row.kind, title: row.title, summary: row.summary ?? null, date: row.date ?? null, path: row.path, body: row.body ?? null } : null
  }

  if (mode === 'read') {
    // Parameterised: the words and keys are values, never part of the SQL text.
    const found = await payload.db.drizzle.execute(
      sql`select key from search_index where search_vector @@ websearch_to_tsquery('english', ${words}) and key in ${keys}`,
    )
    result.matches = (found.rows as { key: string }[]).map((row) => row.key)
  }

  await writeFile(process.env.E2E_SCRIPT_CONFIRM_FILE, JSON.stringify(result))
  console.log(`[search-index-probe] ${mode} done in ${describeDatabase(live)}.`)
  process.exit(0)
}

// Awaited at the top level, so `payload run` does not exit before main() finishes.
await main().catch((error: unknown) => fail(error instanceof Error ? error.message : 'Failed.'))
