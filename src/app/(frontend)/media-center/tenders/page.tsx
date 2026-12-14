import type { Metadata } from 'next'

import { PageBand } from '@/components/layout/PageBand'
import { SectionBody } from '@/components/layout/SectionBody'
import { MediaCenterNav } from '@/components/layout/SectionNavs'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { formatDateTime } from '@/lib/format-date'
import { routes } from '@/lib/navigation'
import { type TenderSummary, groupTenders, tenderHref } from '@/lib/tenders/tenders'
import { listTenders } from '@/lib/tenders/store'

export const metadata: Metadata = {
  title: routes.tenders.label,
  description: 'Invitations to tender from the Ogun State Electricity Regulatory Commission (OGSERC): open tenders and past ones.',
}

/**
 * Media Center > Tenders (D-113): open tenders, closing soonest first, then closed ones as a public
 * record. Whether a tender is open is worked out when the page is shown.
 */
export default async function TendersPage() {
  const { open, closed } = groupTenders(await listTenders())
  return (
    <>
      <PageBand breadcrumbs={[{ label: 'Media Center' }, { label: routes.tenders.label }]} eyebrow="Media Center" titleId="page-title" title={routes.tenders.label}>
        <p className="mt-4 max-w-2xl text-lg text-body">Invitations to tender from OGSERC, with their documents and closing dates.</p>
      </PageBand>

      <SectionBody nav={<MediaCenterNav currentPath={routes.tenders.path} />}>
        <div className="space-y-12">
          <section aria-labelledby="open-tenders">
            <h2 id="open-tenders" className="text-2xl font-bold text-heading">
              Open tenders
            </h2>
            {open.length > 0 ? (
              <TenderList items={open} open />
            ) : (
              <p className="mt-4 rounded-3xl rounded-br-md border border-edge bg-surface p-5">There are no open tenders at the moment.</p>
            )}
          </section>
          {closed.length > 0 ? (
            <section aria-labelledby="closed-tenders">
              <h2 id="closed-tenders" className="text-2xl font-bold text-heading">
                Closed tenders
              </h2>
              <TenderList items={closed} open={false} />
            </section>
          ) : null}
        </div>
      </SectionBody>
    </>
  )
}

function TenderList({ items, open }: { items: TenderSummary[]; open: boolean }) {
  return (
    <ul data-reveal-children className="mt-4 grid gap-4 md:grid-cols-2">
      {items.map((tender) => (
        <li key={tender.id}>
          <Card
            title={tender.title}
            href={tenderHref(tender.slug)}
            meta={
              <span className="flex flex-wrap items-center gap-2">
                <Badge tone={open ? 'green' : 'neutral'}>{open ? 'Open' : 'Closed'}</Badge>
                {tender.reference ? <span className="break-all">{tender.reference}</span> : null}
              </span>
            }
          >
            <p>
              {open ? 'Closes ' : 'Closed '}
              <time dateTime={tender.closesAt} className="font-semibold text-heading">
                {formatDateTime(tender.closesAt)}
              </time>
            </p>
            <p className="mt-2">{tender.summary}</p>
          </Card>
        </li>
      ))}
    </ul>
  )
}
