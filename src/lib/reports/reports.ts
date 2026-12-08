// Reports and publications (FR-REP-01 to FR-REP-03, D-117): addresses, type labels and the list's
// filters. Pure, so it can be unit tested. The filters arrive in the page address, like the
// Regulatory Instruments overview's (D-104): each value is checked against a fixed list (the
// year: four digits) and anything else is ignored; nothing from the address reaches a query.

/** The kinds of report FR-REP-01 names; the Reports collection's choices and the type filter read it. */
export const REPORT_TYPES = [
  { value: 'annual', label: 'Annual report' },
  { value: 'quarterly', label: 'Quarterly report' },
  { value: 'regulatory-performance', label: 'Regulatory performance report' },
  { value: 'market', label: 'Market report' },
  { value: 'consumer', label: 'Consumer report' },
  { value: 'research', label: 'Research' },
  { value: 'statistics', label: 'Statistics' },
] as const

export const REPORTS_PATH = '/resources/reports-and-publications'
export const STATISTICS_PATH = '/resources/statistics'
export const reportHref = (slug: string) => `${REPORTS_PATH}/${slug}`

export type ReportType = (typeof REPORT_TYPES)[number]['value']

const LABELS = new Map<string, string>(REPORT_TYPES.map(({ value, label }) => [value, label]))
export const reportTypeLabel = (type: string): string => LABELS.get(type) ?? 'Report'

/** What the list needs of a report. */
export type ReportListing = { title: string; reportType: string; publishedDate: string }

export type ReportFilters = { type?: ReportType; year?: string }

type SearchParams = Record<string, string | string[] | undefined>
const first = (value: string | string[] | undefined): string => (Array.isArray(value) ? value[0] : value) ?? ''

/** The filters from a page address; unknown or malformed values are dropped. */
export function parseReportFilters(params: SearchParams): ReportFilters {
  const type = first(params.type)
  const year = first(params.year)
  return {
    ...(LABELS.has(type) ? { type: type as ReportType } : {}),
    ...(/^\d{4}$/.test(year) ? { year } : {}),
  }
}

const yearOf = (report: ReportListing) => report.publishedDate.slice(0, 4)

/** The reports that match, newest first (by date, then title). */
export function applyReportFilters<T extends ReportListing>(reports: T[], filters: ReportFilters): T[] {
  return reports
    .filter((report) => (!filters.type || report.reportType === filters.type) && (!filters.year || yearOf(report) === filters.year))
    .sort((a, b) => b.publishedDate.localeCompare(a.publishedDate) || a.title.localeCompare(b.title))
}

/** The years that have reports, newest first, for the year filter. */
export const reportYears = (reports: ReportListing[]): string[] => [...new Set(reports.map(yearOf))].sort((a, b) => b.localeCompare(a))

export const isReportFiltered = (filters: ReportFilters): boolean => Boolean(filters.type || filters.year)
