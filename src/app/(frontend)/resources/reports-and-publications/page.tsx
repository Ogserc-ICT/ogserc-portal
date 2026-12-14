import type { Metadata } from 'next'
import Link from 'next/link'

import { PageBand } from '@/components/layout/PageBand'
import { SectionBody } from '@/components/layout/SectionBody'
import { ResourcesNav } from '@/components/layout/SectionNavs'
import { ReportCard } from '@/components/reports/ReportCard'
import { buttonClasses } from '@/components/ui/Button'
import { FilterSelect } from '@/components/ui/FilterSelect'
import { routes } from '@/lib/navigation'
import {
  REPORTS_PATH,
  REPORT_TYPES,
  type ReportFilters,
  applyReportFilters,
  isReportFiltered,
  parseReportFilters,
  reportYears,
} from '@/lib/reports/reports'
import { listReports } from '@/lib/reports/store'

export const metadata: Metadata = {
  title: routes.reportsAndPublications.label,
  description:
    'Annual, quarterly, regulatory performance, market and consumer reports, research and statistics published by the Ogun State Electricity Regulatory Commission.',
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/**
 * Resources > Reports & Publications (FR-REP-01, FR-REP-02, D-117): every published report, newest
 * first, filtered by type and year. The filters are a plain GET form, as on the Regulatory
 * Instruments overview (D-104), so they work without JavaScript and a filtered list has its own address.
 */
export default async function ReportsPage({ searchParams }: Props) {
  const filters = parseReportFilters(await searchParams)
  const reports = await listReports()
  const results = applyReportFilters([...reports], filters)
  const count = `${results.length} ${results.length === 1 ? 'report' : 'reports'}`

  return (
    <>
      <PageBand breadcrumbs={[{ label: 'Resources' }, { label: routes.reportsAndPublications.label }]} eyebrow="Resources" titleId="page-title" title={routes.reportsAndPublications.label}>
        <p className="mt-4 max-w-2xl text-lg text-body">
          Reports, research and statistics published by the Commission, newest first.
        </p>
      </PageBand>

      <SectionBody nav={<ResourcesNav currentPath={routes.reportsAndPublications.path} />}>
        <div className="space-y-6">
          {reports.length > 0 ? <FilterForm filters={filters} years={reportYears(reports)} /> : null}
          <section aria-labelledby="results-title">
            <h2 id="results-title" className="text-xl font-bold text-heading">
              {isReportFiltered(filters) ? `${count} ${results.length === 1 ? 'matches' : 'match'} your filters` : `All reports: ${count}`}
            </h2>
            {results.length > 0 ? (
              <ul data-reveal-children className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((report) => (
                  <li key={report.id}>
                    <ReportCard report={report} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 rounded-3xl rounded-br-md border border-edge bg-surface p-5">
                {reports.length === 0
                  ? 'No reports or publications have been published yet.'
                  : 'No reports match these filters. Try another type or year, or clear the filters.'}
              </p>
            )}
          </section>
        </div>
      </SectionBody>
    </>
  )
}

function FilterForm({ filters, years: known }: { filters: ReportFilters; years: string[] }) {
  // A year from a shared address that no report has still shows as chosen.
  const years = filters.year && !known.includes(filters.year) ? [filters.year, ...known] : known
  return (
    <form method="get" action={REPORTS_PATH} role="search" aria-labelledby="filter-title" className="rounded-3xl rounded-br-md border border-edge bg-surface p-5 sm:p-6">
      <h2 id="filter-title" className="text-lg font-bold text-heading">
        Filter reports
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <FilterSelect id="type" label="Type" value={filters.type} options={REPORT_TYPES} anyLabel="All types" />
        <FilterSelect id="year" label="Year" value={filters.year} options={years.map((year) => ({ value: year, label: year }))} anyLabel="All years" />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="submit" className={buttonClasses('primary')}>
          Apply filters
        </button>
        {isReportFiltered(filters) ? (
          <Link href={REPORTS_PATH} className="inline-flex min-h-11 items-center px-3 font-semibold text-accent underline underline-offset-4">
            Clear filters
          </Link>
        ) : null}
      </div>
    </form>
  )
}
