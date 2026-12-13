import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { PageBand } from '@/components/layout/PageBand'
import { SectionBody } from '@/components/layout/SectionBody'
import { ResourcesNav } from '@/components/layout/SectionNavs'
import { PhotoGallery } from '@/components/news/PhotoGallery'
import { ReportDownload } from '@/components/reports/ReportDownload'
import { Panel } from '@/components/ui/Panel'
import { formatDate } from '@/lib/format-date'
import { hrefFor, routes } from '@/lib/navigation'
import { reportTypeLabel } from '@/lib/reports/reports'
import { type ReportPage, findReport } from '@/lib/reports/store'
import { socialMetadata } from '@/lib/social'

type Props = { params: Promise<{ slug: string }> }

// Published reports only (D-049); any other address is a 404.
async function load(params: Props['params']): Promise<ReportPage> {
  const report = await findReport((await params).slug)
  if (!report) notFound()
  return report
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const report = await load(params)
  return {
    title: report.title,
    description: report.summary,
    ...socialMetadata({ title: report.title, description: report.summary, preview: report.cover }),
  }
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 text-right font-semibold break-words">{children}</dd>
    </div>
  )
}

/**
 * A report's own page (FR-REP-02, FR-REP-03, D-117): its summary, cover and infographics, and
 * beside them its type, period, date and the file to download.
 */
export default async function ReportView({ params }: Props) {
  const report = await load(params)
  const type = reportTypeLabel(report.reportType)

  return (
    <>
      <PageBand
        breadcrumbs={[{ label: 'Resources' }, { label: routes.reportsAndPublications.label, href: hrefFor(routes.reportsAndPublications) }, { label: report.title }]}
        eyebrow={type}
        titleId="report-title"
        title={report.title}
        long
      >
        <p className="mt-4 max-w-3xl text-lg text-body">{report.summary}</p>
      </PageBand>

      <SectionBody nav={<ResourcesNav currentPath={routes.reportsAndPublications.path} />}>
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="min-w-0 space-y-8">
            {report.cover ? (
              <Image
                src={report.cover.image}
                alt={report.cover.alt}
                sizes="(min-width: 64rem) 40rem, 100vw"
                className="w-full max-w-xl rounded-3xl rounded-br-md border border-edge bg-surface"
              />
            ) : null}
            {report.download ? (
              <div className="rounded-3xl rounded-br-md border border-edge bg-surface p-5 sm:p-6">
                <p className="text-lg">The full report is a download.</p>
                <div className="mt-4">
                  <ReportDownload file={report.download} />
                </div>
                <p className="mt-3 text-sm break-all text-muted">{report.download.name}</p>
              </div>
            ) : null}
            {report.images.length > 0 ? (
              <section aria-labelledby="infographics-heading">
                <h2 id="infographics-heading" className="text-2xl font-bold text-heading">
                  Infographics
                </h2>
                <div className="mt-4">
                  <PhotoGallery photos={report.images} title={report.title} />
                </div>
              </section>
            ) : null}
          </div>

          <aside aria-label="About this report" className="min-w-0">
            <Panel id="report-details" title="Report details">
              <dl className="space-y-3 text-sm">
                <DetailRow label="Type">{type}</DetailRow>
                <DetailRow label="Period">{report.period}</DetailRow>
                <DetailRow label="Published">
                  <time dateTime={report.publishedDate}>{formatDate(report.publishedDate)}</time>
                </DetailRow>
              </dl>
            </Panel>
          </aside>
        </div>
      </SectionBody>
    </>
  )
}
