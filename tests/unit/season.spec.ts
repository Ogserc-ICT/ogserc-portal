import { expect, test } from '@playwright/test'

import { isChristmasSeason } from '../../src/lib/season'

// The Christmas hat shows from 1 December to 6 January, Lagos date, and goes away by itself (D-114).

test('the season runs from 1 December to 6 January inclusive', () => {
  for (const day of ['2026-12-01', '2026-12-25', '2026-12-31', '2027-01-01', '2027-01-06']) expect(isChristmasSeason(day), day).toBe(true)
  for (const day of ['2026-11-30', '2027-01-07', '2027-06-15']) expect(isChristmasSeason(day), day).toBe(false)
})
