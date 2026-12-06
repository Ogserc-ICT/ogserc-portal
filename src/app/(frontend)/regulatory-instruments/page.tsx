import type { Metadata } from 'next'
import Link from 'next/link'

import { DocumentCard } from '@/components/documents/DocumentCard'
import { InstrumentNav } from '@/components/documents/InstrumentNav'
import { PageBand } from '@/components/layout/PageBand'
import { buttonClasses } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Field, Select } from '@/components/ui/form'
import { DOCUMENT_CATEGORIES, PUBLIC_STATUSES } from '@/lib/documents/categories'
import { type DocumentFilters, applyFilters, isFiltered, parseFilters, yearsOf } from '@/lib/documents/filters'
import { allDocuments } from '@/lib/documents/store'
import type { RegulatoryDocument } from '@/lib/documents/types'
import { routes } from '@/lib/navigation'

const PATH = routes.regulatoryInstruments.path
const LABELS = new Map<string, string>(DOCUMENT_CATEGORIES.map(({ value, label }) => [`${PATH}/${value}`, label]))

export const metadata: Metadata = {
  title: routes.regulatoryInstruments.label,
  description:
    'Every regulatory instrument published by the Ogun State Electricity Regulatory Commission, with filters by category, year and status.',
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/**
 * Regulatory Instruments overview (FR-DOC-04, D-104): every published document, filtered by
 * category, year and status and sorted by date. The filters are a plain GET form, so they work
 * without JavaScript and a filtered list has its own address.
 */
export default async function RegulatoryInstrumentsPage({ searchParams }: Props) {
  const filters = parseFilters(await searchParams)
  const documents = await allDocuments()
  const results = applyFilters([...documents], filters)
  const count = `${results.length} ${results.length === 1 ? 'document' : 'documents'}`

  return (
    <>
      <PageBand
        breadcrumbs={[{ label: routes.regulatoryInstruments.label }]}
        eyebrow="Regulatory instruments"
        titleId="overview-title"
        title={routes.regulatoryInstruments.label}
      >
        <p className="mt-4 max-w-2xl text-lg text-green-50">
          Regulations, orders, codes, guidelines, standards, forms and other instruments published by
          the Commission. Superseded and revoked documents stay here, labelled as such.
        </p>
      </PageBand>

      <div className="bg-green-50 py-10 sm:py-14">
        <Container className="grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <InstrumentNav currentPath={PATH} />
          <div className="min-w-0 space-y-6">
            <FilterForm filters={filters} years={yearsOf(documents)} />
            <section aria-labelledby="results-title">
              <h2 id="results-title" className="text-xl font-bold text-green-900">
                {isFiltered(filters) ? `${count} match your filters` : `All documents: ${count}`}
              </h2>
              {results.length > 0 ? (
                <ResultList documents={results} />
              ) : (
                <p className="mt-4 rounded-lg border border-line bg-white p-6">
                  {documents.length === 0
                    ? 'No documents have been published yet.'
                    : 'No documents match these filters. Try another year or status, or clear the filters.'}
                </p>
              )}
            </section>
          </div>
        </Container>
      </div>
    </>
  )
}

function ResultList({ documents }: { documents: RegulatoryDocument[] }) {
  return (
    <ul className="mt-4 space-y-4">
      {documents.map((doc) => (
        <li key={doc.categoryPath + doc.slug}>
          <DocumentCard doc={doc} headingLevel={3} categoryLabel={LABELS.get(doc.categoryPath)} />
        </li>
      ))}
    </ul>
  )
}

/** One choice list. An empty value means "any". */
function FilterSelect({
  id,
  label,
  value,
  options,
  anyLabel,
}: {
  id: string
  label: string
  value?: string
  options: readonly { value: string; label: string }[]
  anyLabel?: string
}) {
  return (
    <Field id={`filter-${id}`} label={label}>
      {({ id: controlId }) => (
        <Select id={controlId} name={id} defaultValue={value ?? ''}>
          {anyLabel ? <option value="">{anyLabel}</option> : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      )}
    </Field>
  )
}

function FilterForm({ filters, years: known }: { filters: DocumentFilters; years: string[] }) {
  // A year from a shared address that no document has still shows as chosen.
  const years = filters.year && !known.includes(filters.year) ? [filters.year, ...known] : known
  return (
    <form
      method="get"
      action={PATH}
      role="search"
      aria-labelledby="filter-title"
      className="rounded-lg border border-line bg-white p-5 sm:p-6"
    >
      <h2 id="filter-title" className="text-lg font-bold text-green-900">
        Filter documents
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <FilterSelect id="category" label="Category" value={filters.category} options={DOCUMENT_CATEGORIES} anyLabel="All categories" />
        <FilterSelect
          id="year"
          label="Year"
          value={filters.year}
          options={years.map((year) => ({ value: year, label: year }))}
          anyLabel="All years"
        />
        <FilterSelect id="status" label="Status" value={filters.status} options={PUBLIC_STATUSES} anyLabel="All statuses" />
        <FilterSelect
          id="sort"
          label="Sort by date"
          value={filters.sort}
          options={[
            { value: 'newest', label: 'Newest first' },
            { value: 'oldest', label: 'Oldest first' },
          ]}
        />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="submit" className={buttonClasses('primary')}>
          Apply filters
        </button>
        {isFiltered(filters) || filters.sort === 'oldest' ? (
          <Link href={PATH} className="inline-flex min-h-11 items-center px-3 font-semibold text-green-700 underline underline-offset-4">
            Clear filters
          </Link>
        ) : null}
      </div>
    </form>
  )
}
