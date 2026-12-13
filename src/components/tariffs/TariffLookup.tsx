import Link from 'next/link'

import { ScheduleFacts, TariffTable, categoryName } from '@/components/tariffs/TariffTable'
import { buttonClasses } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/form'
import { formatDate } from '@/lib/format-date'
import type { LookupQuery, LookupResult } from '@/lib/tariffs/lookup'
import type { CustomerCategory, TariffProvider } from '@/lib/tariffs/types'

/**
 * The tariff lookup (FR-TAR-02, D-107): provider, customer category and date. A plain GET form, so
 * it works without JavaScript and an answer has its own address to share.
 */
export function TariffLookup({
  path,
  providers,
  categories,
  query,
  today,
}: {
  path: string
  providers: TariffProvider[]
  categories: CustomerCategory[]
  query?: LookupQuery
  today: string
}) {
  return (
    <form method="get" action={`${path}#tariff-result`} role="search" aria-labelledby="lookup-title" className="rounded-3xl rounded-br-md border border-edge bg-surface text-body p-5 sm:p-6">
      <h2 id="lookup-title" className="text-xl font-bold text-heading">
        Find your tariff
      </h2>
      <p className="mt-1 text-sm text-muted">Choose your electricity provider and customer category to see the approved rate.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Field id="lookup-provider" label="Provider">
          {({ id }) => (
            <Select id={id} name="provider" required defaultValue={query?.provider ?? ''}>
              <option value="" disabled>
                Choose a provider
              </option>
              {providers.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.shortName ? `${p.name} (${p.shortName})` : p.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field id="lookup-category" label="Customer category">
          {({ id }) => (
            <Select id={id} name="category" required defaultValue={query?.category ?? ''}>
              <option value="" disabled>
                Choose a category
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {categoryName(c)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field id="lookup-date" label="Date">
          {({ id }) => <Input id={id} name="date" type="date" required defaultValue={query?.date ?? today} />}
        </Field>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="submit" className={buttonClasses('primary')}>
          Show tariff
        </button>
        {query ? (
          <Link href={path} className="inline-flex min-h-11 items-center px-3 font-semibold text-accent underline underline-offset-4">
            Clear
          </Link>
        ) : null}
      </div>
    </form>
  )
}

/** The answer: the rate or rates in force, or a plain statement that no published tariff covers it. */
export function LookupAnswer({
  query,
  result,
  provider,
  category,
}: {
  query: LookupQuery
  result: LookupResult
  provider: TariffProvider
  category: CustomerCategory
}) {
  const asked = `${provider.name}, ${categoryName(category)}, on ${formatDate(query.date)}`
  return (
    <section id="tariff-result" aria-labelledby="tariff-result-title" className="scroll-mt-6 rounded-lg border-2 border-accent bg-surface p-5 sm:p-6">
      <h2 id="tariff-result-title" className="text-xl font-bold text-heading">
        Your tariff
      </h2>
      <p className="mt-1 text-sm text-muted">{asked}</p>
      {result.schedule && result.rates.length > 0 ? (
        <div className="mt-4 space-y-4">
          <TariffTable rates={result.rates} label={`Tariff for ${asked}`} />
          <ScheduleFacts schedule={result.schedule} />
        </div>
      ) : (
        <p className="mt-4">
          {result.schedule
            ? 'This provider’s tariff in force on that date sets no rate for this customer category.'
            : 'No published tariff covers this provider on that date.'}
        </p>
      )}
    </section>
  )
}
