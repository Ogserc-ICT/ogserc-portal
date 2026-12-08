import { expect, test } from '@playwright/test'

import { formatDateTime } from '../../src/lib/format-date'
import { type TenderSummary, groupTenders, isTenderOpen } from '../../src/lib/tenders/tenders'

// Tenders close by themselves at their closing time, and times show in Lagos time (D-113).

const tender = (id: string, closesAt: string): TenderSummary => ({
  id,
  slug: id,
  title: `[Test] ${id}`,
  publishedDate: '2026-12-01',
  closesAt,
  summary: '[Test] summary',
})

const NOW = new Date('2026-12-15T11:00:00.000Z') // 12:00 pm in Lagos

test('a tender is open until its closing instant, and closed from it', () => {
  expect(isTenderOpen('2026-12-15T11:00:01.000Z', NOW)).toBe(true)
  expect(isTenderOpen('2026-12-15T11:00:00.000Z', NOW)).toBe(false)
  expect(isTenderOpen('2026-12-14T23:00:00.000Z', NOW)).toBe(false)
})

test('open tenders close soonest first; closed ones most recently closed first', () => {
  const { open, closed } = groupTenders(
    [
      tender('closed-long-ago', '2026-11-01T11:00:00.000Z'),
      tender('open-later', '2027-01-20T11:00:00.000Z'),
      tender('closed-recently', '2026-12-10T11:00:00.000Z'),
      tender('open-soon', '2026-12-16T11:00:00.000Z'),
    ],
    NOW,
  )
  expect(open.map((item) => item.id)).toEqual(['open-soon', 'open-later'])
  expect(closed.map((item) => item.id)).toEqual(['closed-recently', 'closed-long-ago'])
})

test('closing times show in Lagos time, whatever the server’s time zone', () => {
  expect(formatDateTime('2026-12-15T11:00:00.000Z')).toBe('15 December 2026, 12:00 pm')
  // 23:30 UTC is already the next day in Lagos.
  expect(formatDateTime('2026-12-15T23:30:00.000Z')).toBe('16 December 2026, 12:30 am')
})
