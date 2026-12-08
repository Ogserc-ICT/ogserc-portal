import { todayInLagos } from '@/lib/documents/consultation'
import { formatDateTime, formatTime } from '@/lib/format-date'

// Events (FR-NEWS-02, D-115). Pure, so it can be unit tested. An event is upcoming until it has
// ended: after its end time, or, with no end time, once its start day (Lagos date) is over.

export const EVENTS_PATH = '/media-center/events'
export const eventHref = (slug: string) => `${EVENTS_PATH}/${slug}`

/** An event as lists show it. */
export type EventSummary = {
  id: string
  slug: string
  title: string
  /** ISO instants (UTC). */
  startsAt: string
  endsAt?: string
  venue: string
  summary: string
}

/** When an event runs; the CMS gives a missing end as null. */
type Times = { startsAt: string; endsAt?: string | null }

/** The Lagos date (YYYY-MM-DD) of an instant. */
export const lagosDayOf = (iso: string): string => todayInLagos(new Date(iso))

export function hasEnded(event: Times, now: Date = new Date()): boolean {
  if (event.endsAt) return now.getTime() >= Date.parse(event.endsAt)
  return todayInLagos(now) > lagosDayOf(event.startsAt)
}

/** Upcoming events, soonest first; then past ones, most recent first. */
export function groupEvents(items: readonly EventSummary[], now: Date = new Date()) {
  const byStart = (a: EventSummary, b: EventSummary) => Date.parse(a.startsAt) - Date.parse(b.startsAt)
  const upcoming = items.filter((item) => !hasEnded(item, now)).sort(byStart)
  const past = items.filter((item) => hasEnded(item, now)).sort((a, b) => byStart(b, a))
  return { upcoming, past }
}

/** "15 January 2027, 10:00 am to 2:00 pm", or both dates in full when it runs over several days. */
export function whenText(event: Times): string {
  const start = formatDateTime(event.startsAt)
  if (!event.endsAt) return start
  const sameDay = lagosDayOf(event.startsAt) === lagosDayOf(event.endsAt)
  return `${start} to ${sameDay ? formatTime(event.endsAt) : formatDateTime(event.endsAt)}`
}
