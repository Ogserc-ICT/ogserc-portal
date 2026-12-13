import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { RichText } from '@/components/content/RichText'
import { PageBand } from '@/components/layout/PageBand'
import { SectionBody } from '@/components/layout/SectionBody'
import { MediaCenterNav } from '@/components/layout/SectionNavs'
import { JsonLd } from '@/components/seo/JsonLd'
import { Badge } from '@/components/ui/Badge'
import { buttonClasses } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Panel } from '@/components/ui/Panel'
import { hasRichText } from '@/fields/common'
import { downloadsOf } from '@/lib/cms/files'
import { linkOf } from '@/lib/documents/store'
import { eventHref, hasEnded, whenText } from '@/lib/events/events'
import { findEvent } from '@/lib/events/store'
import { hrefFor, routes } from '@/lib/navigation'
import { safeHref } from '@/lib/safe-href'
import { event as eventData } from '@/lib/structured-data'
import type { Event } from '@/payload-types'

type Props = { params: Promise<{ slug: string }> }

// Published events only (D-049); any other address is a 404.
async function load(params: Props['params']): Promise<Event> {
  const event = await findEvent((await params).slug)
  if (!event) notFound()
  return event
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await load(params)
  return { title: `Event: ${event.title}`, description: event.summary }
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold break-words">{children}</dd>
    </div>
  )
}

const linkClasses = 'font-semibold text-accent underline underline-offset-4 hover:text-heading'

/**
 * An event's own page (FR-NEWS-02, D-115): its description; beside it when and where, whether it
 * is upcoming or past, the registration link while it is upcoming, its files and related documents.
 */
export default async function EventPage({ params }: Props) {
  const event = await load(params)
  const ended = hasEnded(event)
  const when = whenText(event)
  const registration = ended ? null : safeHref(event.registrationLink)
  const files = downloadsOf(event.attachments)
  const related = (event.relatedDocuments ?? []).flatMap((value) => linkOf(value) ?? [])

  return (
    <>
      <JsonLd data={eventData({ ...event, path: eventHref(event.slug ?? '') })} />
      <PageBand
        breadcrumbs={[{ label: 'Media Center' }, { label: routes.events.label, href: hrefFor(routes.events) }, { label: event.title }]}
        eyebrow="Event"
        titleId="event-title"
        title={event.title}
        long
      >
        <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-body">
          <span className="inline-flex items-center gap-1.5">
            <Icon name="calendar" className="size-4 shrink-0" />
            <time dateTime={event.startsAt}>{when}</time>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Icon name="mapPin" className="size-4 shrink-0" />
            {event.venue}
          </span>
        </p>
      </PageBand>

      <SectionBody nav={<MediaCenterNav currentPath={routes.events.path} />}>
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_18rem]">
          <article aria-labelledby="event-title" className="min-w-0 rounded-3xl rounded-br-md border border-edge bg-surface p-5 text-lg leading-relaxed sm:p-8">
            {hasRichText(event.body) ? <RichText data={event.body} className="space-y-4" /> : <p>{event.summary}</p>}
          </article>

          <aside aria-label="About this event" className="min-w-0 space-y-6">
            <Panel id="event-details" title="Event details">
              <dl className="space-y-3 text-sm">
                <DetailRow label="Status">
                  <Badge tone={ended ? 'neutral' : 'green'}>{ended ? 'Past event' : 'Upcoming'}</Badge>
                </DetailRow>
                <DetailRow label="When">
                  <time dateTime={event.startsAt}>{when}</time>
                </DetailRow>
                <DetailRow label="Venue">{event.venue}</DetailRow>
              </dl>
              {registration ? (
                <a href={registration} className={buttonClasses('primary', 'mt-6 w-full')}>
                  Register for this event
                  <Icon name="external" className="size-4" />
                </a>
              ) : null}
            </Panel>

            {files.length > 0 ? (
              <Panel id="event-files" title="Event documents">
                <ul className="space-y-3">
                  {files.map((file) => (
                    <li key={file.href}>
                      <a href={file.href} download className={`inline-flex min-h-11 items-start gap-2 text-sm break-all ${linkClasses}`}>
                        <Icon name="download" className="mt-0.5 size-4 shrink-0" />
                        <span>
                          <span className="sr-only">Download </span>
                          {file.name} <span className="font-normal text-muted">({file.summary})</span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : null}

            {related.length > 0 ? (
              <Panel id="event-related" title="Related documents">
                <ul className="space-y-3 text-sm">
                  {related.map((doc) => (
                    <li key={doc.href}>
                      <Link href={doc.href} className={linkClasses}>
                        {doc.title}
                      </Link>
                      {doc.reference ? <span className="block text-muted">{doc.reference}</span> : null}
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : null}
          </aside>
        </div>
      </SectionBody>
    </>
  )
}
