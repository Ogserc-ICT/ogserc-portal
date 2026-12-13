import type { Metadata } from 'next'
import Link from 'next/link'

import { PageBand } from '@/components/layout/PageBand'
import { SectionBody } from '@/components/layout/SectionBody'
import { ResourcesNav } from '@/components/layout/SectionNavs'
import { PhotoGallery } from '@/components/news/PhotoGallery'
import { ReportDownload } from '@/components/reports/ReportDownload'
import { formatDate } from '@/lib/format-date'
import { routes } from '@/lib/navigation'
import { reportHref } from '@/lib/reports/reports'
import { listReports } from '@/lib/reports/store'

export const metadata: Metadata = {
  title: routes.statistics.label,
  description: 'Statistics, infographics and data published by the Ogun State Electricity Regulatory Commission.',
}

/**
 * Resources > Statistics (FR-REP-03, D-117): the published reports of type "Statistics", newest
 * first, each with its infographics and its data file to download. Each also has its own page
 * under Reports & Publications.
 */
export default async function StatisticsPage() {
  const statistics = (await listReports()).filter((report) => report.reportType === 'statistics')
  return (
    <>
      <PageBand breadcrumbs={[{ label: 'Resources' }, { label: routes.statistics.label }]} eyebrow="Resources" titleId="page-title" title={routes.statistics.label}>
        <p className="mt-4 max-w-2xl text-lg text-body">Infographics and data on electricity in Ogun State, published by the Commission.</p>
      </PageBand>

      <SectionBody nav={<ResourcesNav currentPath={routes.statistics.path} />}>
        <div>
          {statistics.length > 0 ? (
            <ul className="space-y-8">
              {statistics.map((report) => (
                <li key={report.id}>
                  <article aria-labelledby={`stat-${report.id}`} className="rounded-3xl rounded-br-md border border-edge bg-surface p-5 sm:p-8">
                    <p className="text-sm text-muted">
                      {report.period} · <time dateTime={report.publishedDate}>{formatDate(report.publishedDate)}</time>
                    </p>
                    <h2 id={`stat-${report.id}`} className="mt-1 text-2xl font-bold text-heading">
                      <Link href={reportHref(report.slug)} className="underline-offset-4 hover:underline">
                        {report.title}
                      </Link>
                    </h2>
                    <p className="mt-3 max-w-3xl text-lg">{report.summary}</p>
                    {report.images.length > 0 ? (
                      <div className="mt-6">
                        <PhotoGallery photos={report.images} title={report.title} />
                      </div>
                    ) : null}
                    {report.download ? (
                      <div className="mt-6">
                        <ReportDownload file={report.download} label="Download the data" />
                      </div>
                    ) : null}
                  </article>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-3xl rounded-br-md border border-edge bg-surface p-5">No statistics have been published yet.</p>
          )}
        </div>
      </SectionBody>
    </>
  )
}
