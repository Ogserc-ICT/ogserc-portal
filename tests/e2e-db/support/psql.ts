import { spawnSync } from 'node:child_process'

import { test } from '@playwright/test'

/** psql against the test database, with the connection in PG* variables, never on a command line. */
export function psql(input: string, variables: Record<string, string>): { status: number | null; output: string } {
  const url = new URL(process.env.TEST_DATABASE_URL ?? '')
  const env = {
    ...process.env,
    PGHOST: url.hostname,
    PGPORT: url.port || '5432',
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: url.pathname.slice(1),
    ...(url.searchParams.get('sslmode') ? { PGSSLMODE: url.searchParams.get('sslmode')! } : {}),
  }
  const args = ['-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...Object.entries(variables).flatMap(([k, v]) => ['-v', `${k}=${v}`])]
  const result = spawnSync('psql', args, { input, env, encoding: 'utf8' })
  return { status: result.error ? null : result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

/** Skips the test where psql is missing. CI always has psql; a developer machine may not. */
export function skipWithoutPsql(): void {
  const available = spawnSync('psql', ['--version']).status === 0
  test.skip(!available && !process.env.CI, 'psql is not installed')
}
