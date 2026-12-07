import { expect, test } from '@playwright/test'

import { numberKey } from '../../src/lib/licences/numbers'
import {
  type RegisterEntry,
  filterRegister,
  parseRegisterFilters,
  parseVerifyNumber,
  standingOf,
  verify,
} from '../../src/lib/licences/register'

// The licence register's search, filters and verification (FR-LIC-01, FR-LIC-03, D-109). Made-up
// companies and numbers.

const TODAY = '2026-12-07'

const entry = (name: string, number: string, extra: Partial<RegisterEntry> = {}): RegisterEntry => ({
  holder: { name, slug: name.toLowerCase().replace(/\s+/g, '-') },
  kind: 'licence',
  number,
  key: numberKey(number),
  issuedBy: 'ogserc',
  status: 'current',
  ...extra,
})

const alpha = entry('Alpha Power', 'TEST/LIC/0001', { holder: { name: 'Alpha Power', slug: 'alpha', shortName: 'APL' }, category: { title: 'Distribution', slug: 'distribution' } })
const beta = entry('Beta Energy', 'TEST/REG/0002', { kind: 'registration', expiryDate: '2026-12-06' })
const gamma = entry('Gamma Grid', 'TEST/PER/0003', { kind: 'permit', status: 'suspended', expiryDate: '2026-12-07' })
const all = [gamma, beta, alpha]

test('a current authorisation counts as expired only after its expiry date (Lagos date)', () => {
  expect(standingOf({ status: 'current' }, TODAY)).toBe('current')
  expect(standingOf({ status: 'current', expiryDate: TODAY }, TODAY)).toBe('current')
  expect(standingOf({ status: 'current', expiryDate: '2026-12-06' }, TODAY)).toBe('expired')
  expect(standingOf({ status: 'revoked', expiryDate: '2030-01-01' }, TODAY)).toBe('revoked')
})

test('filters from the address are kept only when they are known values', () => {
  expect(parseRegisterFilters({}, ['distribution'])).toEqual({})
  expect(parseRegisterFilters({ q: '  alpha  ', kind: 'permit', category: 'distribution', status: 'expired' }, ['distribution'])).toEqual({
    q: 'alpha',
    kind: 'permit',
    category: 'distribution',
    status: 'expired',
  })
  expect(parseRegisterFilters({ q: '   ', kind: 'drop table', category: 'unknown', status: 'draft' }, ['distribution'])).toEqual({})
  expect(parseRegisterFilters({ kind: ['registration', 'licence'] }, [])).toEqual({ kind: 'registration' })
  expect(parseRegisterFilters({ q: 'x'.repeat(500) }, []).q).toHaveLength(200)
})

test('the register lists by holder, and search matches a name, short name or number', () => {
  expect(filterRegister(all, {}, TODAY).map((e) => e.holder.name)).toEqual(['Alpha Power', 'Beta Energy', 'Gamma Grid'])
  expect(filterRegister(all, { q: 'beta' }, TODAY)).toEqual([beta])
  expect(filterRegister(all, { q: 'apl' }, TODAY)).toEqual([alpha])
  expect(filterRegister(all, { q: 'test / per' }, TODAY)).toEqual([gamma])
  expect(filterRegister(all, { q: '0002' }, TODAY)).toEqual([beta])
  expect(filterRegister(all, { q: 'nobody' }, TODAY)).toEqual([])
})

test('the register filters by type, category and status as shown', () => {
  expect(filterRegister(all, { kind: 'registration' }, TODAY)).toEqual([beta])
  expect(filterRegister(all, { category: 'distribution' }, TODAY)).toEqual([alpha])
  // Beta is current in the CMS, but past its expiry date.
  expect(filterRegister(all, { status: 'expired' }, TODAY)).toEqual([beta])
  expect(filterRegister(all, { status: 'current' }, TODAY)).toEqual([alpha])
  expect(filterRegister(all, { status: 'suspended', kind: 'permit' }, TODAY)).toEqual([gamma])
})

test('verification ignores spaces and letter case, and gives the standing today', () => {
  expect(verify(all, ' test/lic/ 0001 ', TODAY)).toMatchObject({ found: true, entry: alpha, standing: 'current' })
  expect(verify(all, 'TEST/REG/0002', TODAY)).toMatchObject({ found: true, entry: beta, standing: 'expired' })
  expect(verify(all, 'TEST/PER/0003', TODAY)).toMatchObject({ found: true, standing: 'suspended' })
  expect(verify(all, 'TEST/LIC/000', TODAY)).toEqual({ found: false, number: 'TEST/LIC/000' })
})

test('only a number with something in it is verified', () => {
  expect(parseVerifyNumber({})).toBeUndefined()
  expect(parseVerifyNumber({ number: '   ' })).toBeUndefined()
  expect(parseVerifyNumber({ number: ' TEST/LIC/0001 ' })).toBe('TEST/LIC/0001')
  expect(parseVerifyNumber({ number: ['A/1', 'B/2'] })).toBe('A/1')
})
