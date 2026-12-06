import Link from 'next/link'
import type { ReactNode } from 'react'

import { Icon } from '@/components/ui/Icon'
import { Panel } from '@/components/ui/Panel'
import type { Consultation } from '@/lib/documents/types'
import { formatDate } from '@/lib/format-date'

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-ink-muted">{label}</dt>
      {children}
    </div>
  )
}

/**
 * A document published for consultation (FR-DRAFT-01, FR-DRAFT-02, D-105). While it is open: how
 * to comment, by email or by hand (online submission is a later phase). Once closed: when it closed
 * and, after adoption, the final document.
 */
export function ConsultationPanel({ consultation }: { consultation: Consultation }) {
  const { closingDate, open, hearing, email, address, subjectLine, finalDocument } = consultation
  return (
    <Panel id="have-your-say" title={open ? 'Have your say' : 'Consultation closed'}>
      <dl className="space-y-4 text-sm">
        <Row label={open ? 'Comments due by' : 'Comments closed on'}>
          <dd className="font-semibold">
            <time dateTime={closingDate}>{formatDate(closingDate)}</time>
          </dd>
        </Row>
        {hearing ? (
          <Row label="Stakeholder hearing">
            <dd className="font-semibold">
              <time dateTime={hearing.date}>{formatDate(hearing.date)}</time>, {hearing.place}
            </dd>
          </Row>
        ) : null}
        {finalDocument ? (
          <Row label="Final document">
            <dd>
              <Link href={finalDocument.href} className="font-semibold text-green-700 underline underline-offset-4">
                {finalDocument.reference ? `${finalDocument.reference}: ` : ''}
                {finalDocument.title}
              </Link>
            </dd>
          </Row>
        ) : null}
        {open && email ? (
          <Row label="Send written comments to">
            <dd>
              <a
                href={`mailto:${email}${subjectLine ? `?subject=${encodeURIComponent(subjectLine)}` : ''}`}
                className="inline-flex min-h-11 items-center gap-2 font-semibold text-green-700 underline underline-offset-4"
              >
                <Icon name="mail" className="size-4" />
                {email}
              </a>
              {address ? <p className="text-ink-muted">or by hand to {address}.</p> : null}
            </dd>
          </Row>
        ) : null}
        {open && subjectLine ? (
          <Row label="Subject line">
            <dd className="font-semibold break-words">{subjectLine}</dd>
          </Row>
        ) : null}
      </dl>
    </Panel>
  )
}
