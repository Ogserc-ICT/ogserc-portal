import Link from 'next/link'
import type { ReactNode } from 'react'

import { Badge, type BadgeTone } from '@/components/ui/Badge'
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

const linkClass = 'font-semibold text-green-700 underline underline-offset-4 hover:text-green-900'

/**
 * The register (FR-LIC-01): licencee, type, location, number and status. A table from medium
 * screens up; on phones each entry is a card, so nothing scrolls sideways. Only one of the two is
 * displayed, so assistive technology meets it once.
 */
export function RegisterResults({ entries, today }: { entries: RegisterEntry[]; today: string }) {
  return (
    <>
      <table className="hidden w-full rounded-lg border border-line bg-white text-left md:table">
        <caption className="sr-only">Licences, permits and registrations</caption>
        <thead>
          <tr className="border-b-2 border-green-700">
            {['Licencee', 'Type', 'Location', 'Number', 'Status'].map((heading) => (
              <th key={heading} scope="col" className="px-4 py-3 font-semibold">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.key} className="border-b border-line align-top last:border-b-0">
              <th scope="row" className="px-4 py-3 font-semibold">
                <Link href={licenceeHref(entry.holder.slug)} className={linkClass}>
                  {entry.holder.name}
                </Link>
              </th>
              <td className="px-4 py-3">{typeText(entry)}</td>
              <td className="px-4 py-3">{entry.holder.location ?? ''}</td>
              <td className="px-4 py-3 break-all lg:break-normal">{entry.number}</td>
              <td className="px-4 py-3">
                <StandingBadge standing={standingOf(entry, today)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="space-y-4 md:hidden">
        {entries.map((entry) => (
          <li key={entry.key} className="rounded-lg border border-line bg-white p-5">
            <h3 className="text-lg font-bold">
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
      <dt className="font-semibold text-ink-muted">{term}</dt>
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
