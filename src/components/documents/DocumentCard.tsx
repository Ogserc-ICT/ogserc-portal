import Link from 'next/link'

import { ConsultationBadge } from '@/components/documents/ConsultationBadge'
import { StatusBadge } from '@/components/documents/StatusBadge'
import { buttonClasses } from '@/components/ui/Button'
import { documentHref, fileSummary } from '@/lib/documents/store'
import type { RegulatoryDocument } from '@/lib/documents/types'
import { formatDate } from '@/lib/format-date'

/**
 * One document in a list (FR-DOC-03): reference, date, status, title, summary, file. Its title is
 * an h2, or an h3 under a group's heading (the Codes page); the overview names its category.
 * The design's document card (D-136): file-type chip, reference line, then View and Download.
 */
export function DocumentCard({
  doc,
  headingLevel = 2,
  categoryLabel,
}: {
  doc: RegulatoryDocument
  headingLevel?: 2 | 3
  categoryLabel?: string
}) {
  const href = documentHref(doc)
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  return (
    <article className="rounded-3xl rounded-br-md border border-edge bg-surface p-5 text-body sm:p-6">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span className="rounded-full bg-surface-raised px-3 py-0.5 text-xs font-semibold text-heading">
          {doc.file.kind}
        </span>
        <span className="font-semibold text-accent">{doc.reference}</span>
        <span aria-hidden="true" className="text-muted">
          ·
        </span>
        <time dateTime={doc.publicationDate} className="font-semibold text-accent">
          {formatDate(doc.publicationDate)}
        </time>
      </p>
      {categoryLabel || doc.consultation ? (
        <p className="mt-2 text-sm font-semibold text-muted">
          {[categoryLabel, doc.consultation ? doc.typeLabel : ''].filter(Boolean).join(' · ')}
        </p>
      ) : null}
      <Heading className="mt-3 text-lg leading-snug font-semibold text-heading">
        <Link href={href} className="underline-offset-4 hover:underline">
          {doc.title}
        </Link>
      </Heading>
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{doc.description}</p>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-[0.8125rem] text-muted">
        <span>{fileSummary(doc)}</span>
        <StatusBadge status={doc.status} />
        {doc.consultation ? <ConsultationBadge consultation={doc.consultation} /> : null}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Link href={href} className={buttonClasses('primary', 'px-5 text-[0.9375rem]')}>
          View<span className="sr-only"> {doc.reference}</span>
        </Link>
        <a
          href={doc.file.href}
          download={doc.file.downloadName}
          className={buttonClasses('outline', 'px-5 text-[0.9375rem]')}
        >
          Download<span className="sr-only"> {doc.reference}</span>
        </a>
      </div>
    </article>
  )
}
