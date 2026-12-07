import { expect, test } from '@playwright/test'

import { numberKey, numberKeys, repeatedNumber, validateExpiry } from '../../src/lib/licences/numbers'

// Licence, permit and registration numbers (FR-LIC-03, D-108). Made-up numbers.

test('numbers are compared without spaces or letter case', () => {
  expect(numberKey(' ogserc/reg/2026/x-y/0001 ')).toBe('OGSERC/REG/2026/X-Y/0001')
  expect(numberKey('OGSERC / REG / 2026')).toBe('OGSERC/REG/2026')
  expect(numberKey(undefined)).toBe('')
  expect(numberKeys([{ number: 'a/1' }, { number: 'A/1 ' }, { number: '' }, {}])).toEqual(['A/1'])
})

test('a licencee cannot give the same number twice', () => {
  expect(repeatedNumber([{ number: 'A/1' }, { number: 'A/2' }])).toBe(true)
  expect(repeatedNumber([{ number: 'A/1' }, { number: 'a/1' }])).toContain('Authorisation 2')
  expect(repeatedNumber(undefined)).toBe(true)
})

test('the expiry date is optional and never before the issue date', () => {
  expect(validateExpiry(null, '2026-01-01T00:00:00.000Z')).toBe(true)
  expect(validateExpiry('2027-01-01T00:00:00.000Z', null)).toBe(true)
  expect(validateExpiry('2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')).toBe(true)
  expect(validateExpiry('2025-12-31T00:00:00.000Z', '2026-01-01T00:00:00.000Z')).toContain('on or after')
})
