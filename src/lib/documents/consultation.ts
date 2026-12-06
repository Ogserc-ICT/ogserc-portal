// Whether a consultation is still taking comments (FR-DRAFT-01). The closing date is the last day
// for comments, in Nigeria: comments are open until the end of that day, Lagos time, whatever the
// server's own time zone.

const lagosDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Lagos',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Today's date in Lagos, as YYYY-MM-DD. */
export const todayInLagos = (now: Date = new Date()): string => lagosDay.format(now)

/** Open on and before the closing date (both YYYY-MM-DD), closed after it. */
export const isOpenForComments = (closingDate: string, today: string = todayInLagos()): boolean =>
  today <= closingDate
