import { Card } from '@/components/ui/Card'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { formatDateTime } from '@/lib/format-date'
import { hrefFor, routes } from '@/lib/navigation'
import { type TenderSummary, tenderHref } from '@/lib/tenders/tenders'

/** Open tenders on the homepage (FR-WEB-02, D-113); the page leaves the section out when there are none (D-062). */
export function Tenders({ items }: { items: TenderSummary[] }) {
  return (
    <section data-reveal aria-labelledby="tenders-heading">
      <SectionHeading
        id="tenders-heading"
        title="Tenders"
        action={{ label: 'View all tenders', href: hrefFor(routes.tenders) }}
      />
      <ul className="space-y-4">
        {items.map((tender) => (
          <li key={tender.id}>
            <Card title={tender.title} href={tenderHref(tender.slug)} meta={tender.reference}>
              <p>
                Closing date:{' '}
                <time dateTime={tender.closesAt} className="font-semibold text-ink">
                  {formatDateTime(tender.closesAt)}
                </time>
              </p>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}
