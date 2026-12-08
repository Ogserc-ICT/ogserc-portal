import Link from 'next/link'

import { Icon } from '@/components/ui/Icon'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { type EventSummary, eventHref, lagosDayOf, whenText } from '@/lib/events/events'
import { dateParts } from '@/lib/format-date'
import { hrefFor, routes } from '@/lib/navigation'

/** Upcoming events on the homepage (FR-WEB-02, D-115); the page leaves the section out when there are none (D-062). */
export function Events({ items }: { items: EventSummary[] }) {
  return (
    <section data-reveal aria-labelledby="events-heading">
      <SectionHeading
        id="events-heading"
        title="Events"
        action={{ label: 'View all events', href: hrefFor(routes.events) }}
      />
      <ul className="space-y-4">
        {items.map((event) => {
          // The day in Lagos, which can differ from the UTC day late in the evening.
          const { day, month } = dateParts(lagosDayOf(event.startsAt))
          return (
            <li
              key={event.id}
              className="relative flex gap-4 rounded-lg border border-line bg-white p-4 shadow-sm transition duration-200 hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5"
            >
              <div
                aria-hidden="true"
                className="flex size-16 shrink-0 flex-col items-center justify-center rounded-lg bg-green-900 text-white"
              >
                <span className="text-2xl leading-none font-bold">{day}</span>
                <span className="text-sm text-gold-400 uppercase">{month}</span>
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <h3 className="text-lg leading-snug font-semibold text-green-900">
                  <Link
                    href={eventHref(event.slug)}
                    className="underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline"
                  >
                    {event.title}
                  </Link>
                </h3>
                <p className="text-sm text-ink-muted">
                  <time dateTime={event.startsAt}>{whenText(event)}</time>
                </p>
                <p className="flex items-start gap-1.5 text-sm text-ink-muted">
                  <Icon name="mapPin" className="mt-0.5 size-4 shrink-0" />
                  {event.venue}
                </p>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
