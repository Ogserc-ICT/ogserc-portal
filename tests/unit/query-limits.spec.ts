import { expect, test } from '@playwright/test'

import { MAX_PAGE_SIZE, capExternalQueries } from '../../src/lib/query-limits'

// The page-size cap on REST and GraphQL (D-123): outside requests cannot ask for every row, but the
// site's trusted server code can, even inside an HTTP request (a job started by deploy/run-jobs.sh).

type HookArgs = Parameters<typeof capExternalQueries>[0]

const run = (args: Record<string, unknown>, payloadAPI: string, operation = 'read') =>
  capExternalQueries({ args, operation, req: { payloadAPI }, context: {}, collection: {} } as unknown as HookArgs) as Record<string, unknown>

test('REST and GraphQL lists are capped at the maximum page size', () => {
  for (const api of ['REST', 'GraphQL']) {
    expect(run({ limit: 0, pagination: false }, api)).toMatchObject({ limit: MAX_PAGE_SIZE, pagination: true })
    expect(run({ limit: 5000 }, api)).toMatchObject({ limit: MAX_PAGE_SIZE, pagination: true })
    expect(run({ limit: 'all' }, api)).toMatchObject({ limit: MAX_PAGE_SIZE, pagination: true })
    expect(run({ limit: 20 }, api)).toMatchObject({ limit: 20, pagination: true })
    expect(run({ pagination: false }, api)).toMatchObject({ limit: undefined, pagination: true })
  }
})

test('trusted code with overrideAccess is not capped, even inside an HTTP request', () => {
  const args = { pagination: false, overrideAccess: true }
  expect(run(args, 'REST')).toBe(args)
  // Only `true` counts: a request cannot pass anything that turns the cap off.
  expect(run({ pagination: false, overrideAccess: 'true' }, 'REST')).toMatchObject({ pagination: true })
  expect(run({ pagination: false, overrideAccess: false }, 'REST')).toMatchObject({ pagination: true })
})

test('Local API calls, single reads and writes are left alone', () => {
  const list = { pagination: false }
  expect(run(list, 'local')).toBe(list)
  const single = { id: 3 }
  expect(run(single, 'REST')).toBe(single)
  const write = { data: {} }
  expect(run(write, 'REST', 'update')).toBe(write)
})
