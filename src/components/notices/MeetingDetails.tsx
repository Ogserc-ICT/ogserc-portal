import { formatDate } from '@/lib/format-date'

type Meeting = {
  date: string
  time?: string | null
  venue?: string | null
  address?: string | null
}

const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' })

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="p-4 sm:p-5">
      <dt className="text-xs font-bold tracking-widest text-ink-muted uppercase">{label}</dt>
      <dd className="mt-2 font-bold text-green-900">{children}</dd>
    </div>
  )
}

/**
 * When and where a meeting or hearing takes place, in a box above the notice's text, as on OGSERC's
 * printed invitations: date, time and venue side by side on wide screens, one under another on phones.
 */
export function MeetingDetails({ meeting }: { meeting: Meeting }) {
  const day = meeting.date.slice(0, 10)
  return (
    <div role="group" aria-label="Date, time and venue">
      <dl className="grid divide-y divide-line rounded-lg border-2 border-green-800 text-base sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <Detail label="Date">
          <span className="block">{weekday.format(new Date(`${day}T00:00:00Z`))}</span>
          <time dateTime={day}>{formatDate(day)}</time>
        </Detail>
        {meeting.time ? <Detail label="Time">{meeting.time}</Detail> : null}
        {meeting.venue || meeting.address ? (
          <Detail label="Venue">
            {meeting.venue ? <span className="block">{meeting.venue}</span> : null}
            {meeting.address ? (
              <span className="mt-1 block text-sm font-normal text-ink">{meeting.address}</span>
            ) : null}
          </Detail>
        ) : null}
      </dl>
    </div>
  )
}
