import Image from 'next/image'

import { Card } from '@/components/ui/Card'
import { formatDate } from '@/lib/format-date'
import { reportHref, reportTypeLabel } from '@/lib/reports/reports'
import type { ReportSummary } from '@/lib/reports/store'

/** A report in a list (D-117): cover if any, type and period, date, summary. The title links to its page. */
export function ReportCard({ report, headingLevel = 'h3' }: { report: ReportSummary; headingLevel?: 'h2' | 'h3' }) {
  return (
    <Card
      title={report.title}
      href={reportHref(report.slug)}
      headingLevel={headingLevel}
      media={
        report.cover ? (
          <Image
            src={report.cover.image}
            alt={report.cover.alt}
            sizes="(min-width: 64rem) 22rem, (min-width: 40rem) 45vw, 100vw"
            className="aspect-4/3 w-full object-cover"
          />
        ) : null
      }
      meta={
        <>
          <span className="font-semibold text-green-800">{reportTypeLabel(report.reportType)}</span>
          {` · ${report.period} · `}
          <time dateTime={report.publishedDate}>{formatDate(report.publishedDate)}</time>
        </>
      }
    >
      <p>{report.summary}</p>
    </Card>
  )
}
