import Link from 'next/link'
import type { ReactNode } from 'react'

import { Badge, type BadgeTone } from '@/components/ui/Badge'
import { tableClasses as tc } from '@/components/ui/table'
import { formatDate } from '@/lib/format-date'
import { type AuthorisationStatus, issuerLabel, kindLabel, statusLabel } from '@/lib/licences/kinds'
import { type RegisterEntry, licenceeHref, standingOf } from '@/lib/licences/register'

// The pieces the register, the profiles and verification share (FR-LIC-01 to FR-LIC-03, D-109).

const STANDING_TONE: Record<AuthorisationStatus, BadgeTone> = {
  current: 'green',
  suspended: 'gold',
  expired: 'neutral',
  revoked: 'danger',
}

/** Every authorisation shows its standing: its status, or Expired once its expiry date has passed. */
export function StandingBadge({ standing }: { standing: AuthorisationStatus }) {
  return <Badge tone={STANDING_TONE[standing]}>{statusLabel(standing)}</Badge>
}

/** "Licence", or "Licence: Distribution" when it has a category that says more than the kind. */
export function typeText(entry: RegisterEntry): string {
  const kind = kindLabel(entry.kind)
  const category = entry.category?.title
  return category && category.toLowerCase() !== kind.toLowerCase() ? `${kind}: ${category}` : kind
}

const linkClass = 'font-semibold text-accent underline underline-offset-4 hover:text-heading'

/**
 * The register (FR-LIC-01): licencee, type, location, number and status. A table from medium
 * screens up; on phones each entry is a card, so nothing scrolls sideways. Only one of the two is
 * displayed, so assistive technology meets it once.
 */
export function RegisterResults({ entries, today }: { entries: RegisterEntry[]; today: string }) {
  return (
    <>
      <table className={`hidden md:table ${tc.frame} ${tc.table}`}>
        <caption className="sr-only">Licences, permits and registrations</caption>
        <thead className={tc.head}>
          <tr>
            {['Licencee', 'Type', 'Location', 'Number', 'Status'].map((heading) => (
              <th key={heading} scope="col" className={tc.headCell}>
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.key} className={tc.row}>
              <th scope="row" className={`${tc.cell} font-semibold`}>
                <Link href={licenceeHref(entry.holder.slug)} className={linkClass}>
                  {entry.holder.name}
                </Link>
              </th>
              <td className={tc.cell}>{typeText(entry)}</td>
              <td className={tc.cell}>{entry.holder.location ?? ''}</td>
              <td className={`${tc.cell} break-all lg:break-normal`}>{entry.number}</td>
              <td className={tc.cell}>
                <StandingBadge standing={standingOf(entry, today)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="space-y-4 md:hidden">
        {entries.map((entry) => (
          <li key={entry.key} className="rounded-3xl rounded-br-md border border-edge bg-surface p-5 text-body">
            <h3 className="text-lg font-bold text-heading">
              <Link href={licenceeHref(entry.holder.slug)} className={linkClass}>
                {entry.holder.name}
              </Link>
            </h3>
            <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
              <Fact term="Type">{typeText(entry)}</Fact>
              {entry.holder.location ? <Fact term="Location">{entry.holder.location}</Fact> : null}
              <Fact term="Number">
                <span className="break-all">{entry.number}</span>
              </Fact>
              <Fact term="Status">
                <StandingBadge standing={standingOf(entry, today)} />
              </Fact>
            </dl>
          </li>
        ))}
      </ul>
    </>
  )
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <>
      <dt className="font-semibold text-muted">{term}</dt>
      <dd>{children}</dd>
    </>
  )
}

/** One authorisation's details, each shown only when the record has it (FR-LIC-02). */
export function AuthorisationFacts({ entry, today }: { entry: RegisterEntry; today: string }) {
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
      <Fact term="Number">
        <span className="break-all">{entry.number}</span>
      </Fact>
      <Fact term="Type">{typeText(entry)}</Fact>
      <Fact term="Issued by">{issuerLabel(entry.issuedBy)}</Fact>
      {entry.issueDate ? <Fact term="Issue date">{formatDate(entry.issueDate)}</Fact> : null}
      {entry.expiryDate ? <Fact term="Expiry date">{formatDate(entry.expiryDate)}</Fact> : null}
      <Fact term="Status">
        <StandingBadge standing={standingOf(entry, today)} />
      </Fact>
    </dl>
  )
}
