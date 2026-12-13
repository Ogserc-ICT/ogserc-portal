import Link from 'next/link'

import { Icon } from '@/components/ui/Icon'
import type { RegulatoryDocument } from '@/lib/documents/types'

/**
 * The notice at the top of a superseded or revoked document's page (FR-DOC-05, D-105). The
 * document stays public for reference; a superseded one links the document that replaces it when
 * that is on the site. Nothing for a document in force.
 */
export function StatusNotice({ doc }: { doc: RegulatoryDocument }) {
  if (doc.status !== 'superseded' && doc.status !== 'revoked') return null
  const revoked = doc.status === 'revoked'
  return (
    <section
      aria-labelledby="status-notice"
      className={`rounded-3xl rounded-br-md border border-edge border-l-4 bg-surface p-5 text-body sm:p-6 ${revoked ? 'border-l-error' : 'border-l-gold-400'}`}
    >
      <h2 id="status-notice" className="flex items-center gap-2 text-lg font-bold text-heading">
        <Icon name="document" className="size-5 shrink-0" />
        {revoked ? 'This document has been revoked' : 'This document has been superseded'}
      </h2>
      {doc.supersededBy ? (
        <p className="mt-2">
          It has been replaced by{' '}
          <Link href={doc.supersededBy.href} className="font-semibold text-accent underline underline-offset-4">
            {doc.supersededBy.reference ? `${doc.supersededBy.reference}: ` : ''}
            {doc.supersededBy.title}
          </Link>
          .
        </p>
      ) : null}
      <p className="mt-2 text-muted">It is kept on this site for reference.</p>
    </section>
  )
}
