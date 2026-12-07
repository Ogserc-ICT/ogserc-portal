import { expect, test } from '@playwright/test'

import { formatKwh, formatNaira, lookUp, parseLookup, providersOf, scheduleOn, tariffTimeline } from '../../src/lib/tariffs/lookup'
import type { TariffSchedule } from '../../src/lib/tariffs/types'

// Which tariff applies on a day, and the lookup's choices (FR-TAR-02, D-107). Made-up figures.

const residential = { id: '1', name: 'Residential', code: 'R1' }
const commercial = { id: '2', name: 'Commercial' }
const alpha = { slug: 'alpha', name: 'Alpha Power' }
const beta = { slug: 'beta', name: 'Beta Electric' }

const schedule = (id: string, provider: typeof alpha, from: string, to?: string, charge = 11.11): TariffSchedule => ({
  id,
  title: id,
  provider,
  basis: 'transitional',
  effectiveFrom: from,
  ...(to ? { effectiveTo: to } : {}),
  rates: [
    { category: residential, band: 'Band A', energyCharge: charge },
    { category: residential, band: 'Band B', energyCharge: charge * 2 },
  ],
})

const schedules = [
  schedule('alpha-old', alpha, '2026-01-01'),
  schedule('alpha-now', alpha, '2026-07-01', undefined, 22.22),
  schedule('alpha-next', alpha, '2027-01-01', undefined, 33.33),
  schedule('beta-ended', beta, '2026-01-01', '2026-06-30'),
]

test('the schedule in force on a day is the latest one that covers it', () => {
  expect(scheduleOn(schedules, 'alpha', '2026-06-30')?.id).toBe('alpha-old')
  expect(scheduleOn(schedules, 'alpha', '2026-07-01')?.id).toBe('alpha-now')
  expect(scheduleOn(schedules, 'alpha', '2027-01-01')?.id).toBe('alpha-next')
  expect(scheduleOn(schedules, 'alpha', '2025-12-31')).toBeUndefined()
  // An end date is the last day it applies.
  expect(scheduleOn(schedules, 'beta', '2026-06-30')?.id).toBe('beta-ended')
  expect(scheduleOn(schedules, 'beta', '2026-07-01')).toBeUndefined()
})

test('the page lists tariffs in force, coming into effect and earlier ones', () => {
  const { current, upcoming, history } = tariffTimeline(schedules, '2026-12-07')
  expect(current.map((s) => s.id)).toEqual(['alpha-now'])
  expect(upcoming.map((s) => s.id)).toEqual(['alpha-next'])
  expect(history.map((s) => s.id)).toEqual(['alpha-old', 'beta-ended'])
  expect(providersOf(schedules).map((p) => p.slug)).toEqual(['alpha', 'beta'])
})

test('the lookup takes only a known provider, a known category and a real day', () => {
  const known = { providers: [alpha, beta], categories: [residential, commercial] }
  const today = '2026-12-07'
  expect(parseLookup({}, known, today)).toBeUndefined()
  expect(parseLookup({ provider: 'alpha' }, known, today)).toBeUndefined()
  expect(parseLookup({ provider: 'alpha', category: '1', date: '2026-02-01' }, known, today)).toEqual({ provider: 'alpha', category: '1', date: '2026-02-01' })
  // An unknown provider or category is no lookup at all; a bad date falls back to today.
  expect(parseLookup({ provider: 'gamma', category: '1' }, known, today)).toBeUndefined()
  expect(parseLookup({ provider: 'alpha', category: "1' OR 1=1" }, known, today)).toBeUndefined()
  expect(parseLookup({ provider: ['alpha', 'beta'], category: '1' }, known, today)).toBeUndefined()
  for (const date of ['2026-02-30', '2026-13-01', '01/02/2026', 'today', '']) {
    expect(parseLookup({ provider: 'alpha', category: '1', date }, known, today)?.date, date).toBe(today)
  }
})

test('the answer gives the rates for the category on that day, one per band', () => {
  const now = lookUp(schedules, { provider: 'alpha', category: '1', date: '2026-12-07' })
  expect(now.schedule?.id).toBe('alpha-now')
  expect(now.rates.map((r) => [r.band, r.energyCharge])).toEqual([
    ['Band A', 22.22],
    ['Band B', 44.44],
  ])
  expect(lookUp(schedules, { provider: 'alpha', category: '2', date: '2026-12-07' })).toMatchObject({ rates: [] })
  expect(lookUp(schedules, { provider: 'beta', category: '1', date: '2026-12-07' })).toEqual({ schedule: undefined, rates: [] })
})

test('money keeps the approved decimals; energy caps are whole kWh', () => {
  expect(formatNaira(62.33)).toBe('₦62.33')
  expect(formatNaira(209.5)).toBe('₦209.50')
  expect(formatNaira(1234.5678)).toBe('₦1,234.5678')
  expect(formatNaira(0)).toBe('₦0.00')
  expect(formatKwh(1250)).toBe('1,250 kWh')
})
