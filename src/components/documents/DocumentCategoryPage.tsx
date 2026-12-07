import Link from 'next/link'

import { DocumentCard } from '@/components/documents/DocumentCard'
import { InstrumentNav } from '@/components/documents/InstrumentNav'
import { PageBand } from '@/components/layout/PageBand'
import { Container } from '@/components/ui/Container'
import { Icon } from '@/components/ui/Icon'
import type { DocumentCategory } from '@/lib/documents/categories'
import { groupByCodeFamily } from '@/lib/documents/filters'
import { categoryPathOf, documentsInCategory } from '@/lib/documents/store'
import type { RegulatoryDocument } from '@/lib/documents/types'
import { hrefFor, routes } from '@/lib/navigation'

/**
 * Any Regulatory Instruments category (FR-DOC-03, D-060, D-104): its documents as cards, newest
 * first. The Codes page groups them by code (FR-CODE-01); Consultation says how to comment
 * (FR-DRAFT-02). A category with no documents yet says so (step 6 plan, owner 2026-11-28).
 */
export async function DocumentCategoryPage({ category }: { category: DocumentCategory }) {
  const path = categoryPathOf(category.value)
  const documents = await documentsInCategory(path)
  const count = `${documents.length} ${documents.length === 1 ? 'document' : 'documents'}`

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
        <p className="mt-4 max-w-2xl text-lg text-green-50">{category.intro}</p>
        <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-white px-4 py-1.5 text-sm font-semibold">
          <Icon name="document" className="size-4" />
          {count}
        </p>
      </PageBand>

      <div className="bg-green-50 py-10 sm:py-14">
        <Container className="grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <InstrumentNav currentPath={path} />
          <div className="min-w-0 space-y-6">
            {category.value === 'consultation' ? <HowToComment /> : null}
            {category.value === 'licences' ? <RegisterLinks /> : null}
            {documents.length === 0 ? (
              <p className="rounded-lg border border-line bg-white p-6">
                No documents have been published in this category yet.
              </p>
            ) : category.value === 'codes' ? (
              <CodeGroups documents={documents} />
            ) : (
              <section aria-label="Documents">
                <CardList documents={documents} />
              </section>
            )}
          </div>
        </Container>
      </div>
    </>
  )
}

function CardList({ documents, headingLevel = 2 }: { documents: RegulatoryDocument[]; headingLevel?: 2 | 3 }) {
  return (
    <ul className="space-y-4">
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
    <section key={family} aria-labelledby={`code-family-${index}`} className="space-y-4">
      <h2 id={`code-family-${index}`} className="text-2xl font-bold text-green-900">
        {family}
      </h2>
      <CardList documents={docs} headingLevel={3} />
    </section>
  ))
}

function HowToComment() {
  return (
    <p className="rounded-lg border border-line bg-white p-5 text-sm sm:p-6">
      Each document&rsquo;s page gives the closing date for comments and where to send them. Comments
      are made in writing, by email or by hand; they cannot yet be submitted on this website.
    </p>
  )
}

/** The Licences documents page points to the register and verification (D-109). */
function RegisterLinks() {
  const link = 'font-semibold text-green-700 underline underline-offset-4 hover:text-green-900'
  return (
    <p className="rounded-lg border border-line bg-white p-5 sm:p-6">
      Looking for a licensed company or checking a number? See the{' '}
      <Link href={hrefFor(routes.licences)} className={link}>
        licence register
      </Link>{' '}
      or{' '}
      <Link href={hrefFor(routes.licenceVerification)} className={link}>
        verify a licence
      </Link>
      .
    </p>
  )
}
