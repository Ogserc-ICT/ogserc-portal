import type { Metadata } from 'next'
import Link from 'next/link'

import { PageBand } from '@/components/layout/PageBand'
import { RegisterResults } from '@/components/licences/LicenceParts'
import { buttonClasses } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Field, Input, Select } from '@/components/ui/form'
import { todayInLagos } from '@/lib/documents/consultation'
import { AUTHORISATION_KINDS, AUTHORISATION_STATUSES } from '@/lib/licences/kinds'
import { MAX_QUERY, type RegisterFilters, filterRegister, isFiltered, parseRegisterFilters } from '@/lib/licences/register'
import { type LicenceCategoryOption, licenceCategories, licenceRegister } from '@/lib/licences/store'
import { routes } from '@/lib/navigation'

const PATH = routes.licences.path

export const metadata: Metadata = {
  title: routes.licences.label,
  description:
    'The register of electricity licences, permits and registrations issued or recognised by the Ogun State Electricity Regulatory Commission, with licence verification.',
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/**
 * The licencee register (FR-LIC-01, D-109): every published licence, permit and registration, with
 * search by name or number and filters for type, category and status. A plain GET form, so it works
 * without JavaScript and a search has its own address.
 */
export default async function LicencesPage({ searchParams }: Props) {
  const today = todayInLagos()
  const [entries, categories] = await Promise.all([licenceRegister(), licenceCategories()])
  const filters = parseRegisterFilters(await searchParams, categories.map(({ slug }) => slug))
  const results = filterRegister(entries, filters, today)
  const count = `${results.length} ${results.length === 1 ? 'entry' : 'entries'}`

  return (
    <>
      <PageBand breadcrumbs={[{ label: routes.licences.label }]} eyebrow="Licensing" titleId="licences-title" title="Licence Register">
        <p className="mt-4 max-w-2xl text-lg text-body">
          Licences, permits and registrations for electricity activities in Ogun State, issued by OGSERC or by NERC before the
          transfer of regulation to the State.
        </p>
      </PageBand>

      <div className="bg-page py-8 text-body sm:py-12">
        <Container className="space-y-6">
          <VerifyPrompt />
          {entries.length === 0 ? (
            <p className="rounded-3xl rounded-br-md border border-edge bg-surface p-6">No licences, permits or registrations have been published yet.</p>
          ) : (
            <>
              <FilterForm filters={filters} categories={categories} />
              <section aria-labelledby="results-title" className="space-y-4">
                <h2 id="results-title" className="text-xl font-bold text-heading">
                  {isFiltered(filters) ? `${count} ${results.length === 1 ? 'matches' : 'match'} your search` : `All entries: ${count}`}
                </h2>
                {results.length > 0 ? (
                  <RegisterResults entries={results} today={today} />
                ) : (
                  <p className="rounded-3xl rounded-br-md border border-edge bg-surface p-6">
                    No entries match. Check the spelling, try part of the name or number, or clear the search.
                  </p>
                )}
              </section>
            </>
          )}
        </Container>
      </div>
    </>
  )
}

function VerifyPrompt() {
  return (
    <div className="flex flex-col gap-4 rounded-3xl rounded-br-md border-2 border-accent bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-heading">Checking a licence number?</h2>
        <p className="mt-1 text-muted">Enter the number to see whether it is valid today, and who holds it.</p>
      </div>
      <Link href={routes.licenceVerification.path} className={buttonClasses('primary')}>
        {routes.licenceVerification.label}
      </Link>
    </div>
  )
}

function FilterSelect({ id, label, value, options, anyLabel }: { id: string; label: string; value?: string; options: readonly { value: string; label: string }[]; anyLabel: string }) {
  return (
    <Field id={`filter-${id}`} label={label}>
      {({ id: controlId }) => (
        <Select id={controlId} name={id} defaultValue={value ?? ''}>
          <option value="">{anyLabel}</option>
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

function FilterForm({ filters, categories }: { filters: RegisterFilters; categories: LicenceCategoryOption[] }) {
  return (
    <form method="get" action={PATH} role="search" aria-labelledby="filter-title" className="rounded-3xl rounded-br-md border border-edge bg-surface p-5 sm:p-6">
      <h2 id="filter-title" className="text-lg font-bold text-heading">
        Search the register
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Field id="filter-q" label="Name or number">
          {({ id }) => <Input id={id} name="q" type="search" maxLength={MAX_QUERY} defaultValue={filters.q ?? ''} />}
        </Field>
        <FilterSelect id="kind" label="Type" value={filters.kind} options={AUTHORISATION_KINDS} anyLabel="All types" />
        {categories.length > 0 ? (
          <FilterSelect
            id="category"
            label="Category"
            value={filters.category}
            options={categories.map(({ slug, title }) => ({ value: slug, label: title }))}
            anyLabel="All categories"
          />
        ) : null}
        <FilterSelect id="status" label="Status" value={filters.status} options={AUTHORISATION_STATUSES} anyLabel="All statuses" />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="submit" className={buttonClasses('primary')}>
          Search
        </button>
        {isFiltered(filters) ? (
          <Link href={PATH} className="inline-flex min-h-11 items-center px-3 font-semibold text-accent underline underline-offset-4">
            Clear search
          </Link>
        ) : null}
      </div>
    </form>
  )
}
