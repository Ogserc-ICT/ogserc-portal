import Link from 'next/link'

import { DocumentCard } from '@/components/documents/DocumentCard'
import { DocumentSearch, FindHelp, ListSummary } from '@/components/documents/DocumentListParts'
import { InstrumentNav } from '@/components/documents/InstrumentNav'
import { PageBand } from '@/components/layout/PageBand'
import { Callout } from '@/components/ui/Callout'
import { Container } from '@/components/ui/Container'
import type { DocumentCategory } from '@/lib/documents/categories'
import { groupByCodeFamily, matchesQuery } from '@/lib/documents/filters'
import { categoryPathOf, documentsInCategory } from '@/lib/documents/store'
import type { RegulatoryDocument } from '@/lib/documents/types'
import { hrefFor, routes } from '@/lib/navigation'

/**
 * Any Regulatory Instruments category (FR-DOC-03, D-060, D-104), in the design's list template
 * (D-140): a search field, the count, its documents newest first and a help card. The Codes page
 * groups them by code (FR-CODE-01); Consultation says how to comment (FR-DRAFT-02). A category with
 * no documents yet says so (step 6 plan, owner 2026-11-28).
 */
export async function DocumentCategoryPage({
  category,
  query,
}: {
  category: DocumentCategory
  query?: string
}) {
  const path = categoryPathOf(category.value)
  const all = await documentsInCategory(path)
  const documents = all.filter((doc) => matchesQuery(doc, query))

  return (
    <>
      <PageBand
        breadcrumbs={[
          {
            label: routes.regulatoryInstruments.label,
            href: hrefFor(routes.regulatoryInstruments),
          },
          { label: category.label },
        ]}
        eyebrow="Regulatory instruments"
        titleId="category-title"
        title={category.label}
      >
        <p className="mt-3 max-w-2xl text-[0.9375rem] text-body sm:text-lg">{category.intro}</p>
      </PageBand>

      <div className="bg-page text-body">
        <Container className="grid gap-8 py-8 sm:py-12 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
          <InstrumentNav currentPath={path} />
          <div className="min-w-0 max-w-3xl space-y-5">
            {all.length > 0 ? <DocumentSearch action={path} value={query} /> : null}
            {category.value === 'consultation' ? <HowToComment /> : null}
            {category.value === 'licences' ? <RegisterLinks /> : null}
            {all.length === 0 ? (
              <Callout>No documents have been published in this category yet.</Callout>
            ) : (
              <section aria-label="Documents" className="space-y-4">
                <ListSummary count={documents.length} query={query} clearHref={path} />
                {documents.length === 0 ? (
                  <Callout>
                    No documents match your search. Try other words, or clear the search.
                  </Callout>
                ) : category.value === 'codes' ? (
                  <CodeGroups documents={documents} />
                ) : (
                  <CardList documents={documents} />
                )}
              </section>
            )}
            <FindHelp />
          </div>
        </Container>
      </div>
    </>
  )
}

function CardList({
  documents,
  headingLevel = 2,
}: {
  documents: RegulatoryDocument[]
  headingLevel?: 2 | 3
}) {
  return (
    <ul data-reveal-children className="space-y-3">
      {documents.map((doc) => (
        <li key={doc.slug}>
          <DocumentCard doc={doc} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  )
}

/** The Codes page: one section per code family, as staff name them on each document. */
function CodeGroups({ documents }: { documents: RegulatoryDocument[] }) {
  return groupByCodeFamily(documents).map(({ family, docs }, index) => (
    <section key={family} aria-labelledby={`code-family-${index}`} className="space-y-3 pt-2">
      <h2 id={`code-family-${index}`} className="text-xl font-extrabold text-heading sm:text-2xl">
        {family}
      </h2>
      <CardList documents={docs} headingLevel={3} />
    </section>
  ))
}

function HowToComment() {
  return (
    <Callout className="text-sm">
      Each document&rsquo;s page gives the closing date for comments and where to send them.
      Comments are made in writing, by email or by hand; they cannot yet be submitted on this
      website.
    </Callout>
  )
}

/** The Licences documents page points to the register and verification (D-109). */
function RegisterLinks() {
  const link = 'font-semibold text-accent underline underline-offset-4 hover:text-heading'
  return (
    <Callout>
      Looking for a licensed company or checking a number? See the{' '}
      <Link href={hrefFor(routes.licences)} className={link}>
        licence register
      </Link>{' '}
      or{' '}
      <Link href={hrefFor(routes.licenceVerification)} className={link}>
        verify a licence
      </Link>
      .
    </Callout>
  )
}
