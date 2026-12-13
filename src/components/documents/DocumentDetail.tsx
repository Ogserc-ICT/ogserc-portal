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
import { Badge } from '@/components/ui/Badge'
import { buttonClasses } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Icon } from '@/components/ui/Icon'
import { consultationDocuments, documentHref, fileSummary } from '@/lib/documents/store'
import type { DocumentLink, RegulatoryDocument } from '@/lib/documents/types'
import { formatDate } from '@/lib/format-date'
import { hrefFor, routes } from '@/lib/navigation'
import { regulatoryDocument } from '@/lib/structured-data'

type Category = { label: string; path: string }

const card = 'rounded-3xl rounded-br-md border border-edge bg-surface text-body'
const link = 'font-semibold text-accent underline underline-offset-4 hover:text-heading'
const sectionTitle = 'text-2xl font-extrabold tracking-tight text-heading'

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="text-[0.8125rem] font-medium text-muted">{label}</dt>
      <dd className="text-right text-sm font-bold text-heading">{children}</dd>
    </div>
  )
}

/** The design's details card: one row a fact, divided by thin rules (D-140). */
function Details({ doc }: { doc: RegulatoryDocument }) {
  return (
    <section aria-labelledby="document-details" className={`${card} px-4 py-1 sm:px-6`}>
      <h2 id="document-details" className="sr-only">
        Document details
      </h2>
      <dl className="divide-y divide-divider">
        {doc.reference ? <DetailRow label="Reference">{doc.reference}</DetailRow> : null}
        {/* An Order is "made"; a consultation document is published for comment. */}
        <DetailRow label={doc.consultation ? 'Published' : 'Made'}>
          <time dateTime={doc.publicationDate}>{formatDate(doc.publicationDate)}</time>
        </DetailRow>
        {doc.effectiveDate ? (
          <DetailRow label="Effective">
            <time dateTime={doc.effectiveDate}>{formatDate(doc.effectiveDate)}</time>
          </DetailRow>
        ) : null}
        {doc.typeLabel ? <DetailRow label="Type">{doc.typeLabel}</DetailRow> : null}
        <DetailRow label="Status">
          <span className="inline-flex flex-wrap justify-end gap-2">
            <StatusBadge status={doc.status} />
            {doc.consultation ? <ConsultationBadge consultation={doc.consultation} /> : null}
          </span>
        </DetailRow>
        {doc.supersededBy ? (
          <DetailRow label="Replaced by">
            <DocLink link={doc.supersededBy} />
          </DetailRow>
        ) : null}
        {doc.replaces.map((other) => (
          <DetailRow key={other.href} label="Replaces">
            <DocLink link={other} />
          </DetailRow>
        ))}
        <DetailRow label="Format">{fileSummary(doc)}</DetailRow>
      </dl>
    </section>
  )
}

/** A short link to another document: its reference, or its title when it has none. */
function DocLink({ link: other }: { link: DocumentLink }) {
  return (
    <Link href={other.href} className={link}>
      {other.reference || other.title}
    </Link>
  )
}

/** The design's large gold download button, full width on phones. */
function DownloadButton({ doc }: { doc: RegulatoryDocument }) {
  return (
    <a
      href={doc.file.href}
      download={doc.file.downloadName}
      className={buttonClasses(
        'primary',
        'min-h-14 w-full text-[0.9375rem] font-extrabold sm:w-auto sm:px-8',
      )}
    >
      Download {doc.file.kind}
      <span className="sr-only"> of {doc.reference || doc.title}</span>
      <Icon name="download" className="size-5" />
    </a>
  )
}

function Related({ doc }: { doc: RegulatoryDocument }) {
  if (doc.related.length === 0) return null
  return (
    <section aria-labelledby="related-documents">
      <h2 id="related-documents" className={sectionTitle}>
        Related documents
      </h2>
      <ul className="mt-4 space-y-3">
        {doc.related.map((other) => (
          <li key={other.slug} className={`${card} rounded-br-sm p-4 sm:p-5`}>
            <p className="flex flex-wrap items-center gap-2 text-xs">
              {other.typeLabel ? <Badge>{other.typeLabel}</Badge> : null}
              {other.status === 'published' ? null : <StatusBadge status={other.status} />}
              {other.reference ? (
                <span className="font-semibold text-muted">{other.reference}</span>
              ) : null}
            </p>
            <Link
              href={documentHref(other)}
              className="mt-2 block text-sm leading-snug font-bold text-heading underline-offset-4 hover:underline"
            >
              {other.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function FileHeader({ doc, heading }: { doc: RegulatoryDocument; heading: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
      <div className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-2xl rounded-br-sm bg-mint-400 text-xs font-extrabold text-green-900"
        >
          {doc.file.kind}
        </span>
        <div className="min-w-0">{heading}</div>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={doc.file.href} className={buttonClasses('outline', 'px-4 text-sm')}>
          <Icon name="external" className="size-4" />
          Open<span className="sr-only"> {doc.file.description}</span>
        </a>
        <a
          href={doc.file.href}
          download={doc.file.downloadName}
          className={buttonClasses('secondary', 'px-4 text-sm')}
        >
          <Icon name="download" className="size-4" />
          Download<span className="sr-only"> {doc.file.description}</span>
        </a>
      </div>
    </div>
  )
}

/** The document's file, with its preview open (D-060). */
function SingleFile({ doc }: { doc: RegulatoryDocument }) {
  return (
    <section aria-labelledby="document-file" className={`${card} overflow-hidden`}>
      <FileHeader
        doc={doc}
        heading={
          <>
            <h2 id="document-file" className="font-bold text-heading">
              {doc.file.description}
            </h2>
            <p className="text-sm text-muted">{fileSummary(doc)}</p>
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
    <section aria-labelledby="consultation-documents">
      <h2 id="consultation-documents" className={sectionTitle}>
        Documents in this consultation
      </h2>
      <p className="mt-1 text-sm text-muted">
        This consultation has {docs.length} documents.
        {current.consultation?.open ? ' Read them together before you comment.' : ''}
      </p>
      <ul className="mt-4 space-y-3">
        {docs.map((doc) => (
          <li key={doc.slug} className={`${card} overflow-hidden`}>
            <FileHeader
              doc={doc}
              heading={
                <>
                  <h3 className="font-bold text-heading">
                    {doc.typeLabel}
                    {doc === current ? (
                      <span className="ml-2 text-sm font-normal text-muted">(this page)</span>
                    ) : null}
                  </h3>
                  {doc === current ? null : (
                    <Link href={documentHref(doc)} className={`mt-1 block text-sm ${link}`}>
                      {doc.title}
                    </Link>
                  )}
                  <p className="mt-1 text-sm text-muted">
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

function Questions({ enquiries }: { enquiries: NonNullable<RegulatoryDocument['enquiries']> }) {
  return (
    <section
      aria-labelledby="document-questions"
      className="rounded-3xl rounded-br-md bg-surface-raised p-5 text-body sm:p-6"
    >
      <h2 id="document-questions" className="text-[1.0625rem] font-extrabold text-heading">
        Questions?
      </h2>
      <p className="mt-2 text-sm">{enquiries.note}</p>
      <a
        href={`mailto:${enquiries.email}`}
        className={`mt-2 inline-flex min-h-11 items-center gap-2 text-sm ${link}`}
      >
        <Icon name="mail" className="size-4" />
        {enquiries.email}
      </a>
    </section>
  )
}

/**
 * A document's own page (FR-DOC-03) in the design's document template (D-140): the details card
 * and a large download button first, then any status or consultation notice, the summary, the file,
 * its full text and related documents. The category list follows on phones and sits on the left
 * from 1024px.
 */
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
        eyebrow={[doc.typeLabel || category.label, doc.reference].filter(Boolean).join(' · ')}
        titleId="document-title"
        title={doc.title}
        long
      />

      <div className="bg-page text-body">
        <Container className="grid gap-10 py-8 sm:py-12 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <div className="min-w-0 max-w-3xl space-y-10 lg:col-start-2">
            <div className="space-y-5">
              <Details doc={doc} />
              <DownloadButton doc={doc} />
            </div>
            <StatusNotice doc={doc} />
            {doc.consultation ? <ConsultationPanel consultation={doc.consultation} /> : null}
            {doc.description ? (
              <section aria-labelledby="document-summary">
                <h2 id="document-summary" className={sectionTitle}>
                  Summary
                </h2>
                <p className="mt-3 text-[0.9375rem] leading-relaxed sm:text-base">
                  {doc.description}
                </p>
              </section>
            ) : null}
            {doc.consultation ? (
              <ConsultationFiles docs={consultationDocuments(doc)} current={doc} />
            ) : (
              <SingleFile doc={doc} />
            )}

            {doc.text ? (
              <section aria-labelledby="full-text" className={`${card} p-5 sm:p-8`}>
                <h2 id="full-text" className={sectionTitle}>
                  Full text
                </h2>
                <p className="mt-2 mb-6 text-sm text-muted">
                  The text of the {doc.typeLabel ? doc.typeLabel.toLowerCase() : 'document'}, for
                  reading and searching. The file above is the official copy.
                </p>
                <DocumentText blocks={doc.text} />
              </section>
            ) : null}

            <Related doc={doc} />
            {doc.enquiries ? <Questions enquiries={doc.enquiries} /> : null}
          </div>

          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <InstrumentNav currentPath={category.path} />
          </div>
        </Container>
      </div>
    </>
  )
}
