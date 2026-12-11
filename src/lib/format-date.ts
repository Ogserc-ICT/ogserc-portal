// Dates are stored as ISO strings (YYYY-MM-DD) and shown in Nigerian English, e.g. "9 October 2026".
// UTC avoids the date shifting by a day depending on the server's time zone.
const longDate = new Intl.DateTimeFormat('en-NG', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const dayOfMonth = new Intl.DateTimeFormat('en-NG', { day: 'numeric', timeZone: 'UTC' })
const shortMonth = new Intl.DateTimeFormat('en-NG', { month: 'short', timeZone: 'UTC' })

export const formatDate = (iso: string): string => longDate.format(new Date(iso))

export const dateParts = (iso: string) => {
  const date = new Date(iso)
  return { day: dayOfMonth.format(date), month: shortMonth.format(date) }
}

/** Calendar days from one YYYY-MM-DD date to another: 1 from a day to the next, negative backwards. */
export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)

export const byNewestFirst = <T extends { date: string }>(items: T[]): T[] =>
  [...items].sort((a, b) => b.date.localeCompare(a.date))

// Times (tender deadlines, event starts) are stored as UTC instants and shown in Nigerian time,
// whatever the server's time zone: "15 December 2026, 12:00 pm".
const lagosDateTime = new Intl.DateTimeFormat('en-NG', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Africa/Lagos',
})

export const formatDateTime = (iso: string): string => {
  const parts = Object.fromEntries(lagosDateTime.formatToParts(new Date(iso)).map(({ type, value }) => [type, value]))
  return `${parts.day} ${parts.month} ${parts.year}, ${parts.hour}:${parts.minute} ${String(parts.dayPeriod).toLowerCase()}`
}

const lagosTime = new Intl.DateTimeFormat('en-NG', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Lagos' })

/** The time alone, in Nigerian time: "2:00 pm". */
export const formatTime = (iso: string): string => {
  const parts = Object.fromEntries(lagosTime.formatToParts(new Date(iso)).map(({ type, value }) => [type, value]))
  return `${parts.hour}:${parts.minute} ${String(parts.dayPeriod).toLowerCase()}`
}
