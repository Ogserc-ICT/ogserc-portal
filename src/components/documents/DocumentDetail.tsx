import Link from 'next/link'
import type { ReactNode } from 'react'

import { ConsultationBadge } from '@/components/documents/ConsultationBadge'
import { ConsultationPanel } from '@/components/documents/ConsultationPanel'
import { DocumentText } from '@/components/documents/DocumentText'
import { InstrumentNav } from '@/components/documents/InstrumentNav'
import { PdfPreview } from '@/components/documents/PdfPreview'
import { StatusBadge } from '@/components/documents/StatusBadge'
import { StatusNotice } from '@/components/documents/StatusNotice'
import { PageBand } from '@/components/layout/PageBand'
import { JsonLd } from '@/components/seo/JsonLd'
import { buttonClasses } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Icon } from '@/components/ui/Icon'
import { Panel } from '@/components/ui/Panel'
import { consultationDocuments, documentHref, fileSummary } from '@/lib/documents/store'
import type { DocumentLink, RegulatoryDocument } from '@/lib/documents/types'
import { formatDate } from '@/lib/format-date'
import { hrefFor, routes } from '@/lib/navigation'
import { regulatoryDocument } from '@/lib/structured-data'

type Category = { label: string; path: string }

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  )
}

function Details({ doc }: { doc: RegulatoryDocument }) {
  return (
    <dl className="space-y-3 text-sm">
      {doc.reference ? <DetailRow label="Reference">{doc.reference}</DetailRow> : null}
      {doc.typeLabel ? <DetailRow label="Type">{doc.typeLabel}</DetailRow> : null}
      {/* An Order is "made"; a consultation document is published for comment. */}
      <DetailRow label={doc.consultation ? 'Published' : 'Made'}>
        <time dateTime={doc.publicationDate}>{formatDate(doc.publicationDate)}</time>
      </DetailRow>
      {doc.effectiveDate ? (
        <DetailRow label="Effective">
          <time dateTime={doc.effectiveDate}>{formatDate(doc.effectiveDate)}</time>
        </DetailRow>
      ) : null}
      <DetailRow label="Status">
        <StatusBadge status={doc.status} />
      </DetailRow>
      {doc.supersededBy ? (
        <DetailRow label="Replaced by">
          <DocLink link={doc.supersededBy} />
        </DetailRow>
      ) : null}
      {doc.replaces.map((link) => (
        <DetailRow key={link.href} label="Replaces">
          <DocLink link={link} />
        </DetailRow>
      ))}
      <DetailRow label="File">{fileSummary(doc)}</DetailRow>
    </dl>
  )
}

/** A short link to another document: its reference, or its title when it has none. */
function DocLink({ link }: { link: DocumentLink }) {
  return (
    <Link href={link.href} className="text-green-700 underline underline-offset-4">
      {link.reference || link.title}
    </Link>
  )
}

function Related({ doc }: { doc: RegulatoryDocument }) {
  const related = doc.related
  if (related.length === 0) return null
  return (
    <Panel id="related-documents" title="Related documents">
      <ul className="space-y-4 text-sm">
        {related.map((other) => (
          <li key={other.slug}>
            <p className="flex flex-wrap items-center gap-2 text-ink-muted">
              {[other.typeLabel, other.reference].filter(Boolean).join(' · ')}
              {other.status === 'published' ? null : <StatusBadge status={other.status} />}
            </p>
            <Link
              href={documentHref(other)}
              className="font-semibold text-green-700 underline underline-offset-4"
            >
              {other.title}
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function FileHeader({ doc, heading }: { doc: RegulatoryDocument; heading: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 shrink-0 rounded bg-danger px-2 py-1 text-xs font-bold text-white">
          {doc.file.kind}
        </span>
        <div className="min-w-0">{heading}</div>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={doc.file.href} className={buttonClasses('outline')}>
          <Icon name="external" className="size-4" />
          Open<span className="sr-only"> {doc.file.description}</span>
        </a>
        <a
          href={doc.file.href}
          download={doc.file.downloadName}
          className={buttonClasses('secondary')}
        >
          <Icon name="download" className="size-4" />
          Download<span className="sr-only"> {doc.file.description}</span>
        </a>
      </div>
    </div>
  )
}

/** The document's PDF, with its preview open (D-060). */
function SingleFile({ doc }: { doc: RegulatoryDocument }) {
  return (
    <section
      aria-labelledby="document-file"
      className="overflow-hidden rounded-lg border border-line bg-white"
    >
      <FileHeader
        doc={doc}
        heading={
          <>
            <h2 id="document-file" className="font-semibold text-green-900">
              {doc.file.description}
            </h2>
            <p className="text-sm text-ink-muted">{fileSummary(doc)}</p>
          </>
        }
      />
      {/* Browsers can only show PDFs; Word and Excel files are downloaded. */}
      {doc.file.kind === 'PDF' ? <PdfPreview href={doc.file.href} title={doc.title} /> : null}
    </section>
  )
}

/**
 * A consultation's documents work together, so each one's page offers all of them (D-073). Two
 * previews would load two large PDFs, so they start closed.
 */
function ConsultationFiles({
  docs,
  current,
}: {
  docs: RegulatoryDocument[]
  current: RegulatoryDocument
}) {
  return (
    <section
      aria-labelledby="consultation-documents"
      className="rounded-lg border border-line bg-white p-4 sm:p-5"
    >
      <h2 id="consultation-documents" className="text-xl font-bold text-green-900">
        Documents in this consultation
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        This consultation has {docs.length} documents.
        {current.consultation?.open ? ' Read them together before you comment.' : ''}
      </p>
      <ul className="mt-4 space-y-4">
        {docs.map((doc) => (
          <li key={doc.slug} className="overflow-hidden rounded-lg border border-line">
            <FileHeader
              doc={doc}
              heading={
                <>
                  <h3 className="font-semibold text-green-900">
                    {doc.typeLabel}
                    {doc === current ? (
                      <span className="ml-2 text-sm font-normal text-ink-muted">(this page)</span>
                    ) : null}
                  </h3>
                  {doc === current ? null : (
                    <Link
                      href={documentHref(doc)}
                      className="mt-1 block text-sm font-semibold text-green-700 underline underline-offset-4"
                    >
                      {doc.title}
                    </Link>
                  )}
                  <p className="mt-1 text-sm text-ink-muted">
                    {doc.reference} · {doc.file.description} · {fileSummary(doc)}
                  </p>
                </>
              }
            />
            <PdfPreview
              href={doc.file.href}
              title={doc.title}
              id={`pdf-preview-${doc.slug}`}
              label={doc.file.description}
              initiallyShown={false}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** A document's own page (FR-DOC-03): status, details, the file, its full text and related documents. */
export function DocumentDetail({ doc, category }: { doc: RegulatoryDocument; category: Category }) {
  return (
    <>
      <JsonLd data={regulatoryDocument(doc, documentHref(doc))} />
      <PageBand
        breadcrumbs={[
          {
            label: routes.regulatoryInstruments.label,
            href: hrefFor(routes.regulatoryInstruments),
          },
          { label: category.label, href: category.path },
          { label: doc.reference || doc.title },
        ]}
        eyebrow={doc.consultation ? `${category.label} · ${doc.typeLabel}` : category.label}
        titleId="document-title"
        title={doc.title}
        long
      >
        <p className="mt-4 max-w-3xl text-green-50">{doc.description}</p>
        <p className="mt-6 flex flex-wrap items-center gap-3 text-sm">
          {doc.reference ? (
            <span className="rounded-full border border-white px-3 py-1 font-semibold">
              {doc.reference}
            </span>
          ) : null}
          {doc.effectiveDate ? (
            <span className="inline-flex items-center gap-1.5 text-green-50">
              <Icon name="calendar" className="size-4" />
              Effective {formatDate(doc.effectiveDate)}
            </span>
          ) : null}
          <StatusBadge status={doc.status} />
          {doc.consultation ? <ConsultationBadge consultation={doc.consultation} /> : null}
        </p>
      </PageBand>

      <div className="bg-green-50 py-10 sm:py-14">
        <Container className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-8">
            <StatusNotice doc={doc} />
            {doc.consultation ? (
              <ConsultationFiles docs={consultationDocuments(doc)} current={doc} />
            ) : (
              <SingleFile doc={doc} />
            )}

            {doc.text ? (
              <section
                aria-labelledby="full-text"
                className="rounded-lg border border-line bg-white p-5 sm:p-8"
              >
                <h2 id="full-text" className="text-2xl font-bold text-green-900">
                  Full text
                </h2>
                <p className="mt-2 mb-6 text-sm text-ink-muted">
                  The text of the {doc.typeLabel ? doc.typeLabel.toLowerCase() : 'document'}, for
                  reading and searching. The file above is the official copy.
                </p>
                <DocumentText blocks={doc.text} />
              </section>
            ) : null}
          </div>

          <aside aria-label="About this document" className="min-w-0 space-y-6">
            {doc.consultation ? <ConsultationPanel consultation={doc.consultation} /> : null}
            <Panel id="document-details" title="Document details">
              <Details doc={doc} />
              <a
                href={doc.file.href}
                download={doc.file.downloadName}
                className={buttonClasses('secondary', 'mt-6 w-full')}
              >
                <Icon name="download" className="size-4" />
                Download document
              </a>
            </Panel>
            <Related doc={doc} />
            {doc.enquiries ? (
              <Panel id="document-questions" title="Questions?">
                <p className="text-sm text-ink-muted">{doc.enquiries.note}</p>
                <a
                  href={`mailto:${doc.enquiries.email}`}
                  className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-green-700 underline underline-offset-4"
                >
                  <Icon name="mail" className="size-4" />
                  {doc.enquiries.email}
                </a>
              </Panel>
            ) : null}
            <div className="rounded-lg border border-line bg-white p-6">
              <InstrumentNav currentPath={category.path} />
            </div>
          </aside>
        </Container>
      </div>
    </>
  )
}
