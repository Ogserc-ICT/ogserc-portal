import { expect, test } from '@playwright/test'

import { isOpenForComments, todayInLagos } from '../../src/lib/documents/consultation'

// A consultation is open until the end of its closing date, Lagos time (FR-DRAFT-01, D-105).

test('todayInLagos is the date in Lagos, not on the server', () => {
  // 23:30 UTC on 6 December is 00:30 on 7 December in Lagos (UTC+1).
  expect(todayInLagos(new Date('2026-12-06T23:30:00Z'))).toBe('2026-12-07')
  expect(todayInLagos(new Date('2026-12-06T22:59:00Z'))).toBe('2026-12-06')
})

test('comments are open on and before the closing date and closed after it', () => {
  expect(isOpenForComments('2026-12-07', '2026-12-06')).toBe(true)
  expect(isOpenForComments('2026-12-07', '2026-12-07')).toBe(true)
  expect(isOpenForComments('2026-12-07', '2026-12-08')).toBe(false)
  expect(isOpenForComments('2026-12-07', '2027-01-01')).toBe(false)
})
