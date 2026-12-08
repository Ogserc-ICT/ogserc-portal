import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { RichText } from '@/components/content/RichText'
import { PageBand } from '@/components/layout/PageBand'
import { Badge } from '@/components/ui/Badge'
import { Container } from '@/components/ui/Container'
import { Icon } from '@/components/ui/Icon'
import { Panel } from '@/components/ui/Panel'
import { downloadsOf } from '@/lib/cms/files'
import { formatDate, formatDateTime } from '@/lib/format-date'
import { hrefFor, routes } from '@/lib/navigation'
import { isTenderOpen } from '@/lib/tenders/tenders'
import { findTender } from '@/lib/tenders/store'
import type { Tender } from '@/payload-types'

type Props = { params: Promise<{ slug: string }> }

// Published tenders only (D-049); any other address is a 404.
async function load(params: Props['params']): Promise<Tender> {
  const tender = await findTender((await params).slug)
  if (!tender) notFound()
  return tender
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tender = await load(params)
  return { title: `Tender: ${tender.title}`, description: tender.summary }
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="min-w-0 text-right font-semibold break-words">{children}</dd>
    </div>
  )
}

/**
 * A tender's own page (D-113): its details; beside them whether it is open, its reference and
 * dates, the tender documents and where to send questions.
 */
export default async function TenderPage({ params }: Props) {
  const tender = await load(params)
  const open = isTenderOpen(tender.closesAt)
  const published = (tender.publishedDate ?? '').slice(0, 10)
  const documents = downloadsOf(tender.attachments)

  return (
    <>
      <PageBand
        breadcrumbs={[{ label: 'Media Center' }, { label: routes.tenders.label, href: hrefFor(routes.tenders) }, { label: tender.title }]}
        eyebrow="Tender"
        titleId="tender-title"
        title={tender.title}
        long
      >
        <p className="mt-6 inline-flex items-center gap-1.5 text-green-50">
          <Icon name="clock" className="size-4" />
          {open ? 'Closes ' : 'Closed '}
          <time dateTime={tender.closesAt} className="font-semibold">
            {formatDateTime(tender.closesAt)}
          </time>
        </p>
      </PageBand>

      <div className="bg-green-50 py-10 sm:py-14">
        <Container className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <article aria-labelledby="tender-title" className="min-w-0 rounded-lg border border-line bg-white p-5 text-lg leading-relaxed sm:p-8">
            <RichText data={tender.body} className="space-y-4" />
          </article>

          <aside aria-label="About this tender" className="min-w-0 space-y-6">
            <Panel id="tender-details" title="Tender details">
              <dl className="space-y-3 text-sm">
                <DetailRow label="Status">
                  <Badge tone={open ? 'green' : 'neutral'}>{open ? 'Open' : 'Closed'}</Badge>
                </DetailRow>
                {tender.reference ? <DetailRow label="Reference">{tender.reference}</DetailRow> : null}
                {published ? (
                  <DetailRow label="Published">
                    <time dateTime={published}>{formatDate(published)}</time>
                  </DetailRow>
                ) : null}
                <DetailRow label="Closing date">
                  <time dateTime={tender.closesAt}>{formatDateTime(tender.closesAt)}</time>
                </DetailRow>
              </dl>
            </Panel>

            {documents.length > 0 ? (
              <Panel id="tender-documents" title="Tender documents">
                <ul className="space-y-3">
                  {documents.map((file) => (
                    <li key={file.href}>
                      <a
                        href={file.href}
                        download
                        className="inline-flex min-h-11 items-start gap-2 text-sm font-semibold break-all text-green-700 underline underline-offset-4 hover:text-green-900"
                      >
                        <Icon name="download" className="mt-0.5 size-4 shrink-0" />
                        <span>
                          <span className="sr-only">Download </span>
                          {file.name} <span className="font-normal text-ink-muted">({file.summary})</span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : null}

            {tender.enquiries ? (
              <Panel id="tender-questions" title="Questions?">
                <a
                  href={`mailto:${tender.enquiries}`}
                  className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold break-all text-green-700 underline underline-offset-4"
                >
                  <Icon name="mail" className="size-4 shrink-0" />
                  {tender.enquiries}
                </a>
              </Panel>
            ) : null}
          </aside>
        </Container>
      </div>
    </>
  )
}
