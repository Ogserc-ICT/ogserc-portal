import Link from 'next/link'

import { ConsultationBadge } from '@/components/documents/ConsultationBadge'
import { StatusBadge } from '@/components/documents/StatusBadge'
import { Badge } from '@/components/ui/Badge'
import { buttonClasses } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { documentHref, fileSummary } from '@/lib/documents/store'
import type { RegulatoryDocument } from '@/lib/documents/types'
import { formatDate } from '@/lib/format-date'

/**
 * One document in a list (FR-DOC-03, D-140): the design's document row. A mint icon tile, the
 * category (on the overview) and type as chips, the date, the title, then reference, file and
 * status. On phones a gold download button sits beside the title; from 640px the summary shows and
 * View and Download become pill buttons. The title is an h2, or an h3 under a group's heading.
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
  const tags = [...new Set([categoryLabel, doc.typeLabel].filter(Boolean))] as string[]
  const download = { href: doc.file.href, download: doc.file.downloadName }
  const name = doc.reference || doc.title
  return (
    <article className="rounded-3xl rounded-br-md border border-edge bg-surface p-4 text-body transition-colors duration-220 ease-out hover:bg-surface-raised sm:p-6">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-2xl rounded-br-sm bg-mint-400 text-green-900"
        >
          <Icon name="document" className="size-6" />
        </span>
        <p className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 pt-2.5 text-xs">
          {tags.map((tag) => (
            <Badge key={tag}>{tag}</Badge>
          ))}
          <time dateTime={doc.publicationDate} className="font-semibold text-muted">
            {formatDate(doc.publicationDate)}
          </time>
        </p>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <Heading className="text-[0.9375rem] leading-snug font-bold text-heading sm:text-lg">
            <Link href={href} className="underline-offset-4 hover:underline">
              {doc.title}
            </Link>
          </Heading>
          <p className="mt-2 hidden text-[0.9375rem] leading-relaxed text-muted sm:block">
            {doc.description}
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-muted sm:text-[0.8125rem]">
            {doc.reference ? (
              <>
                <span>{doc.reference}</span>
                <span aria-hidden="true">·</span>
              </>
            ) : null}
            <span>{fileSummary(doc)}</span>
            <StatusBadge status={doc.status} />
            {doc.consultation ? <ConsultationBadge consultation={doc.consultation} /> : null}
          </p>
        </div>
        <a
          {...download}
          className="flex h-11 w-12 shrink-0 items-center justify-center rounded-2xl rounded-br-sm border border-gold-500 bg-gold-400 text-green-900 hover:bg-gold-500 sm:hidden"
        >
          <Icon name="download" className="size-6" />
          <span className="sr-only">Download {name}</span>
        </a>
      </div>

      <div className="mt-4 hidden flex-wrap items-center gap-3 sm:flex">
        <Link href={href} className={buttonClasses('primary', 'px-5 text-[0.9375rem]')}>
          View<span className="sr-only"> {name}</span>
        </Link>
        <a {...download} className={buttonClasses('outline', 'px-5 text-[0.9375rem]')}>
          <Icon name="download" className="size-4" />
          Download<span className="sr-only"> {name}</span>
        </a>
      </div>
    </article>
  )
}
