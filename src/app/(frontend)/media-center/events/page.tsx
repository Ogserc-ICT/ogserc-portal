import type { Metadata } from 'next'
import Link from 'next/link'

import { PageBand } from '@/components/layout/PageBand'
import { SectionBody } from '@/components/layout/SectionBody'
import { MediaCenterNav } from '@/components/layout/SectionNavs'
import { Icon } from '@/components/ui/Icon'
import { type EventSummary, eventHref, groupEvents, lagosDayOf, whenText } from '@/lib/events/events'
import { listEvents } from '@/lib/events/store'
import { dateParts } from '@/lib/format-date'
import { routes } from '@/lib/navigation'

export const metadata: Metadata = {
  title: routes.events.label,
  description: 'Events of the Ogun State Electricity Regulatory Commission (OGSERC): stakeholder meetings, hearings, workshops and more.',
}

/** Media Center > Events (FR-NEWS-02, D-115): upcoming events, soonest first, then past ones. */
export default async function EventsPage() {
  const { upcoming, past } = groupEvents(await listEvents())
  return (
    <>
      <PageBand breadcrumbs={[{ label: 'Media Center' }, { label: routes.events.label }]} eyebrow="Media Center" titleId="page-title" title={routes.events.label}>
        <p className="mt-4 max-w-2xl text-lg text-body">OGSERC’s meetings, hearings and other events, with where and when they take place.</p>
      </PageBand>

      <SectionBody nav={<MediaCenterNav currentPath={routes.events.path} />}>
        <div className="space-y-12">
          <section aria-labelledby="upcoming-events">
            <h2 id="upcoming-events" className="text-2xl font-bold text-heading">
              Upcoming events
            </h2>
            {upcoming.length > 0 ? (
              <EventList items={upcoming} />
            ) : (
              <p className="mt-4 rounded-3xl rounded-br-md border border-edge bg-surface p-5">There are no upcoming events at the moment.</p>
            )}
          </section>
          {past.length > 0 ? (
            <section aria-labelledby="past-events">
              <h2 id="past-events" className="text-2xl font-bold text-heading">
                Past events
              </h2>
              <EventList items={past} />
            </section>
          ) : null}
        </div>
      </SectionBody>
    </>
  )
}

function EventList({ items }: { items: EventSummary[] }) {
  return (
    <ul data-reveal-children className="mt-4 grid gap-4 md:grid-cols-2">
      {items.map((event) => {
        const { day, month } = dateParts(lagosDayOf(event.startsAt))
        return (
          <li key={event.id} className="relative flex gap-4 rounded-3xl rounded-br-md border border-edge bg-surface p-4 shadow-sm transition duration-220 ease-out hover:shadow-lg motion-safe:hover:-translate-y-1.5 sm:p-5">
            <div aria-hidden="true" className="flex size-16 shrink-0 flex-col items-center justify-center rounded-2xl rounded-br-sm bg-table-head text-white">
              <span className="text-2xl leading-none font-bold">{day}</span>
              <span className="text-sm text-gold-400 uppercase">{month}</span>
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <h3 className="text-lg leading-snug font-semibold text-heading">
                <Link href={eventHref(event.slug)} className="underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline">
                  {event.title}
                </Link>
              </h3>
              <p className="text-sm text-muted">
                <time dateTime={event.startsAt}>{whenText(event)}</time>
              </p>
              <p className="flex items-start gap-1.5 text-sm text-muted">
                <Icon name="mapPin" className="mt-0.5 size-4 shrink-0" />
                {event.venue}
              </p>
              <p className="mt-1 text-muted">{event.summary}</p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
