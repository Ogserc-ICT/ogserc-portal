import { expect, test } from '@playwright/test'

import { type EventSummary, groupEvents, hasEnded, whenText } from '../../src/lib/events/events'

// Events are upcoming until they end; times and days are Lagos time (D-115).

const event = (id: string, startsAt: string, endsAt?: string): EventSummary => ({
  id,
  slug: id,
  title: `[Test] ${id}`,
  startsAt,
  ...(endsAt ? { endsAt } : {}),
  venue: '[Test] venue',
  summary: '[Test] summary',
})

const NOW = new Date('2026-12-16T15:00:00.000Z') // 4:00 pm in Lagos

test('with an end time, an event is past from that moment', () => {
  expect(hasEnded(event('a', '2026-12-16T09:00:00.000Z', '2026-12-16T15:00:01.000Z'), NOW)).toBe(false)
  expect(hasEnded(event('a', '2026-12-16T09:00:00.000Z', '2026-12-16T15:00:00.000Z'), NOW)).toBe(true)
})

test('without an end time, an event stays upcoming for the rest of its day in Lagos', () => {
  expect(hasEnded(event('a', '2026-12-16T09:00:00.000Z'), NOW)).toBe(false)
  expect(hasEnded(event('a', '2026-12-16T09:00:00.000Z'), new Date('2026-12-16T22:59:00.000Z'))).toBe(false)
  // Midnight in Lagos is 23:00 UTC.
  expect(hasEnded(event('a', '2026-12-16T09:00:00.000Z'), new Date('2026-12-16T23:00:00.000Z'))).toBe(true)
})

test('upcoming events soonest first; past ones most recent first', () => {
  const { upcoming, past } = groupEvents(
    [
      event('past-long-ago', '2026-10-01T09:00:00.000Z'),
      event('upcoming-later', '2027-02-01T09:00:00.000Z'),
      event('past-recently', '2026-12-10T09:00:00.000Z'),
      event('upcoming-soon', '2026-12-20T09:00:00.000Z'),
    ],
    NOW,
  )
  expect(upcoming.map((item) => item.id)).toEqual(['upcoming-soon', 'upcoming-later'])
  expect(past.map((item) => item.id)).toEqual(['past-recently', 'past-long-ago'])
})

test('when an event runs, in Lagos time', () => {
  expect(whenText(event('a', '2026-12-16T09:00:00.000Z'))).toBe('16 December 2026, 10:00 am')
  expect(whenText(event('a', '2026-12-16T09:00:00.000Z', '2026-12-16T13:00:00.000Z'))).toBe('16 December 2026, 10:00 am to 2:00 pm')
  expect(whenText(event('a', '2026-12-16T09:00:00.000Z', '2026-12-17T13:00:00.000Z'))).toBe(
    '16 December 2026, 10:00 am to 17 December 2026, 2:00 pm',
  )
})
