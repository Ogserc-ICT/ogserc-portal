import { expect, test } from '@playwright/test'

import { applyReportFilters, parseReportFilters, reportTypeLabel, reportYears } from '../../src/lib/reports/reports'

// The Reports & Publications list's filters (D-117): only known types and four-digit years count.

const report = (title: string, reportType: string, publishedDate: string) => ({ title, reportType, publishedDate })
const REPORTS = [
  report('[Test] B annual', 'annual', '2025-03-01'),
  report('[Test] statistics', 'statistics', '2026-07-01'),
  report('[Test] A annual', 'annual', '2025-03-01'),
  report('[Test] quarterly', 'quarterly', '2026-01-15'),
]

test('known types and four-digit years are kept; anything else is ignored', () => {
  expect(parseReportFilters({ type: 'statistics', year: '2026' })).toEqual({ type: 'statistics', year: '2026' })
  expect(parseReportFilters({ type: ['annual', 'market'], year: ['2025'] })).toEqual({ type: 'annual', year: '2025' })
  expect(parseReportFilters({ type: 'secret', year: '26' })).toEqual({})
  expect(parseReportFilters({ type: "annual' OR 1=1", year: '2026; DROP' })).toEqual({})
  expect(parseReportFilters({})).toEqual({})
})

test('newest first, then by title; filters by type and year', () => {
  expect(applyReportFilters([...REPORTS], {}).map((r) => r.title)).toEqual([
    '[Test] statistics',
    '[Test] quarterly',
    '[Test] A annual',
    '[Test] B annual',
  ])
  expect(applyReportFilters([...REPORTS], { type: 'annual' }).map((r) => r.title)).toEqual(['[Test] A annual', '[Test] B annual'])
  expect(applyReportFilters([...REPORTS], { year: '2026' }).map((r) => r.title)).toEqual(['[Test] statistics', '[Test] quarterly'])
  expect(applyReportFilters([...REPORTS], { type: 'statistics', year: '2025' })).toEqual([])
})

test('years newest first, once each; labels for each type', () => {
  expect(reportYears(REPORTS)).toEqual(['2026', '2025'])
  expect(reportTypeLabel('regulatory-performance')).toBe('Regulatory performance report')
  expect(reportTypeLabel('unknown')).toBe('Report')
})
