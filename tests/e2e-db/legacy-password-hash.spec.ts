import { pbkdf2Sync, randomBytes } from 'node:crypto'

import { expect, test } from '@playwright/test'

import { attemptLogin, createStaff, loadAdminAccount, signIn } from './support/auth'
import { psql, skipWithoutPsql } from './support/psql'

// Payload 3.94 moved password hashing from 25,000 PBKDF2 rounds to 600,000 and rehashes an old
// password at its next sign-in, inside the sign-in transaction (D-153). Every staff account on the
// live site was created before the upgrade, so this proves an old hash still signs in, is
// replaced by a new one, and that the new one signs in too.

/** The hash Payload 3.90 stored: PBKDF2-SHA256, 25,000 rounds, 512 bytes, salt used as text. */
function legacyHash(password: string): { salt: string; hash: string } {
  const salt = randomBytes(32).toString('hex')
  return { salt, hash: pbkdf2Sync(password, salt, 25000, 512, 'sha256').toString('hex') }
}

test('an account with a pre-upgrade password hash signs in and gets the new hash', async ({ baseURL }) => {
  skipWithoutPsql()
  const admin = await signIn(baseURL!, await loadAdminAccount())
  const account = await createStaff(admin, 'legacy-hash', ['editor'])
  const { salt, hash } = legacyHash(account.password)
  const vars = { email: account.email, salt, hash }
  const readHash = () => psql(`SELECT hash FROM public.users WHERE email = :'email';`, vars).output.trim()

  expect(psql(`UPDATE public.users SET salt = :'salt', hash = :'hash' WHERE email = :'email';`, vars).status).toBe(0)
  expect(readHash()).toBe(hash)

  const first = await attemptLogin(baseURL!, account.email, account.password)
  expect(first.status, 'the old hash must still sign in').toBe(200)
  expect(first.token).toBeTruthy()
  expect(readHash(), 'the old hash is replaced at sign-in').toMatch(/^pbkdf2-sha256-v1:[0-9a-f]{64}$/)

  const second = await attemptLogin(baseURL!, account.email, account.password)
  expect(second.status, 'the new hash signs in').toBe(200)
  const wrong = await attemptLogin(baseURL!, account.email, `${account.password}x`)
  expect(wrong.status).toBe(401)
})
