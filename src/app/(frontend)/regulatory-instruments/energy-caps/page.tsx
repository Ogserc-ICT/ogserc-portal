import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { RichText } from '@/components/content/RichText'
import { DocumentCard } from '@/components/documents/DocumentCard'
import { InstrumentNav } from '@/components/documents/InstrumentNav'
import { PageBand } from '@/components/layout/PageBand'
import { LookupAnswer, TariffLookup } from '@/components/tariffs/TariffLookup'
import { ScheduleFacts, TariffTable, categoryName, effectiveText } from '@/components/tariffs/TariffTable'
import { Container } from '@/components/ui/Container'
import { findPage } from '@/lib/cms/content'
import { findCategory } from '@/lib/documents/categories'
import { todayInLagos } from '@/lib/documents/consultation'
import { categoryPathOf, documentsInCategory } from '@/lib/documents/store'
import { hrefFor, routes } from '@/lib/navigation'
import { lookUp, parseLookup, providersOf, tariffTimeline } from '@/lib/tariffs/lookup'
import { ENERGY_CAPS_PAGE_SLUG, customerCategories, tariffSchedules } from '@/lib/tariffs/store'
import type { TariffSchedule } from '@/lib/tariffs/types'

const PATH = routes.energyCaps.path
const CATEGORY = findCategory('energy-caps')!

export const metadata: Metadata = {
  title: routes.energyCaps.label,
  description: 'Approved electricity tariffs in Ogun State: look up your tariff, current rates, tariff history and tariff documents.',
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/**
 * Regulatory Instruments > Energy Caps (SRS 6.6 FR-TAR-01, FR-TAR-02, D-107): the tariff lookup,
 * each provider's tariff in force, tariffs coming into effect, the tariff history, customer
 * categories, OGSERC's text on its methodology and review process, and the Energy Caps documents.
 * Everything comes from the CMS, published items only; each part is left out while it is empty.
 */
export default async function EnergyCapsPage({ searchParams }: Props) {
  const today = todayInLagos()
  const [schedules, categories, page, documents] = await Promise.all([
    tariffSchedules(),
    customerCategories(),
    findPage(ENERGY_CAPS_PAGE_SLUG),
    documentsInCategory(categoryPathOf(CATEGORY.value)),
  ])
  const providers = providersOf(schedules)
  const query = parseLookup(await searchParams, { providers, categories }, today)
  const { current, upcoming, history } = tariffTimeline(schedules, today)

  return (
    <>
      <PageBand
        breadcrumbs={[{ label: routes.regulatoryInstruments.label, href: hrefFor(routes.regulatoryInstruments) }, { label: CATEGORY.label }]}
        eyebrow="Regulatory instruments"
        titleId="energy-caps-title"
        title={CATEGORY.label}
      >
        <p className="mt-4 max-w-2xl text-lg text-body">{page?.summary || CATEGORY.intro}</p>
      </PageBand>

      <div className="bg-page py-8 text-body sm:py-12">
        <Container className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
          <InstrumentNav currentPath={PATH} />
          <div className="min-w-0 space-y-8">
            {schedules.length === 0 ? (
              <p className="rounded-3xl rounded-br-md border border-edge bg-surface text-body p-6">No tariffs have been published yet.</p>
            ) : (
              <>
                <TariffLookup path={PATH} providers={providers} categories={categories} query={query} today={today} />
                {query ? (
                  <LookupAnswer
                    query={query}
                    result={lookUp(schedules, query)}
                    provider={providers.find((p) => p.slug === query.provider)!}
                    category={categories.find((c) => c.id === query.category)!}
                  />
                ) : null}
                <ScheduleList id="current-tariffs" title="Current tariffs" schedules={current} empty="No tariff is in force today." />
                {upcoming.length > 0 ? <ScheduleList id="upcoming-tariffs" title="Coming into effect" schedules={upcoming} /> : null}
                {history.length > 0 ? <TariffHistory schedules={history} /> : null}
              </>
            )}
            {categories.length > 0 ? <Categories categories={categories} /> : null}
            {page ? (
              <Section id="about-tariffs" title={page.title}>
                <RichText data={page.body} className="space-y-4 rounded-3xl rounded-br-md border border-edge bg-surface text-body p-5 leading-relaxed sm:p-8" />
              </Section>
            ) : null}
            <Section id="tariff-documents" title="Energy Caps documents">
              {documents.length === 0 ? (
                <p className="rounded-3xl rounded-br-md border border-edge bg-surface text-body p-6">No documents have been published in this category yet.</p>
              ) : (
                <ul className="space-y-4">
                  {documents.map((doc) => (
                    <li key={doc.slug}>
                      <DocumentCard doc={doc} headingLevel={3} />
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>
        </Container>
      </div>
    </>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <h2 id={id} className="text-2xl font-bold text-heading">
        {title}
      </h2>
      {children}
    </section>
  )
}

/** One block per schedule: its provider as a heading, the facts, then the rates. */
function ScheduleList({ id, title, schedules, empty }: { id: string; title: string; schedules: TariffSchedule[]; empty?: string }) {
  return (
    <Section id={id} title={title}>
      {schedules.length === 0 ? (
        <p className="rounded-3xl rounded-br-md border border-edge bg-surface text-body p-6">{empty}</p>
      ) : (
        schedules.map((schedule) => (
          <article key={schedule.id} aria-labelledby={`schedule-${schedule.id}`} className="space-y-3">
            <h3 id={`schedule-${schedule.id}`} className="text-lg font-bold text-heading">
              {schedule.provider.name}
            </h3>
            <ScheduleFacts schedule={schedule} />
            <TariffTable rates={schedule.rates} label={`${schedule.provider.name}, ${effectiveText(schedule)}`} />
          </article>
        ))
      )}
    </Section>
  )
}

/** Earlier tariffs, newest first, each opened on demand (no JavaScript: details and summary). */
function TariffHistory({ schedules }: { schedules: TariffSchedule[] }) {
  return (
    <Section id="tariff-history" title="Tariff history">
      <ul className="space-y-3">
        {schedules.map((schedule) => (
          <li key={schedule.id}>
            <details className="rounded-3xl rounded-br-md border border-edge bg-surface text-body">
              <summary className="min-h-11 cursor-pointer px-5 py-3 font-semibold text-heading">
                {schedule.provider.name}: {effectiveText(schedule)}
              </summary>
              <div className="space-y-3 border-t border-edge p-5">
                <ScheduleFacts schedule={schedule} />
                <TariffTable rates={schedule.rates} label={`${schedule.provider.name}, ${effectiveText(schedule)}`} />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </Section>
  )
}

function Categories({ categories }: { categories: { id: string; name: string; code?: string; description?: string }[] }) {
  return (
    <Section id="customer-categories" title="Customer categories">
      <dl className="divide-y divide-line rounded-3xl rounded-br-md border border-edge bg-surface text-body">
        {categories.map((category) => (
          <div key={category.id} className="p-5">
            <dt className="font-semibold text-heading">{categoryName(category)}</dt>
            {category.description ? <dd className="mt-1 text-muted">{category.description}</dd> : null}
          </div>
        ))}
      </dl>
    </Section>
  )
}
