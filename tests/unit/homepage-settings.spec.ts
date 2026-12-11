import { expect, test } from '@playwright/test'

import { daysBetween } from '../../src/lib/format-date'

// The homepage redesign's settings (D-138): the slides' highlighted endings and the registration
// deadline notice's day count (D-133).

test('a highlighted ending must be the last words of the headline, not all of it', async () => {
  const { validateHeadlineHighlight } = await import('../../src/globals/SiteSettings')
  const headline = 'Electricity for all in Ogun State'
  const check = (value: unknown) => validateHeadlineHighlight(value, { siblingData: { headline } })
  for (const ok of [undefined, null, '', 'in Ogun State', 'State', ' in Ogun State ']) expect(check(ok), String(ok)).toBe(true)
  for (const bad of ['Ogun', 'in ogun state', 'Electricity for all', headline]) expect(check(bad), bad).not.toBe(true)
})

test('days are counted between calendar dates, across months and years', () => {
  expect(daysBetween('2026-12-08', '2027-01-01')).toBe(24)
  expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1)
  expect(daysBetween('2027-01-01', '2027-01-01')).toBe(0)
  expect(daysBetween('2027-01-02', '2027-01-01')).toBe(-1)
  expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2)
})
