import type { Metadata } from 'next'
import Link from 'next/link'

import { PageBand } from '@/components/layout/PageBand'
import { AuthorisationFacts } from '@/components/licences/LicenceParts'
import { buttonClasses } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Field, Input } from '@/components/ui/form'
import { todayInLagos } from '@/lib/documents/consultation'
import { formatDate } from '@/lib/format-date'
import { kindLabel, statusLabel } from '@/lib/licences/kinds'
import { MAX_QUERY, type Verification, licenceeHref, parseVerifyNumber, verify } from '@/lib/licences/register'
import { licenceRegister } from '@/lib/licences/store'
import { hrefFor, routes } from '@/lib/navigation'

const PATH = routes.licenceVerification.path

export const metadata: Metadata = {
  title: routes.licenceVerification.label,
  description: 'Check whether an electricity licence, permit or registration number in Ogun State is valid, and who holds it.',
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/**
 * Licence verification (FR-LIC-03, D-109): a number is compared, without spaces or letter case,
 * with the published register that the page has read; what is typed never reaches a query. Valid
 * means status current and not past its expiry date (Lagos date). The answer says only what the
 * record says, and the date it was checked on.
 */
export default async function VerifyPage({ searchParams }: Props) {
  const today = todayInLagos()
  const number = parseVerifyNumber(await searchParams)
  const result = number ? verify(await licenceRegister(), number, today) : undefined

  return (
    <>
      <PageBand
        breadcrumbs={[{ label: routes.licences.label, href: hrefFor(routes.licences) }, { label: routes.licenceVerification.label }]}
        eyebrow="Licensing"
        titleId="verify-title"
        title={routes.licenceVerification.label}
      >
        <p className="mt-4 max-w-2xl text-lg text-body">
          Check a licence, permit or registration number against OGSERC’s published register.
        </p>
      </PageBand>

      <div className="bg-page py-8 text-body sm:py-12">
        <Container>
          <div className="max-w-3xl space-y-6">
          <form method="get" action={`${PATH}#verify-result`} role="search" aria-labelledby="verify-form-title" className="rounded-3xl rounded-br-md border border-edge bg-surface p-5 sm:p-6">
            <h2 id="verify-form-title" className="text-xl font-bold text-heading">
              Enter the number
            </h2>
            <div className="mt-4">
              <Field id="verify-number" label="Licence, permit or registration number" hint="As printed on the certificate, for example OGSERC/REG/2026/F-DIS/0001. Spaces and capital letters do not matter.">
                {({ id, describedBy }) => (
                  <Input id={id} name="number" type="text" required maxLength={MAX_QUERY} autoComplete="off" spellCheck={false} aria-describedby={describedBy} defaultValue={number ?? ''} />
                )}
              </Field>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button type="submit" className={buttonClasses('primary')}>
                Verify
              </button>
              {number ? (
                <Link href={PATH} className="inline-flex min-h-11 items-center px-3 font-semibold text-accent underline underline-offset-4">
                  Clear
                </Link>
              ) : null}
            </div>
          </form>

          {result ? <Answer result={result} today={today} /> : null}

          <p>
            <Link href={hrefFor(routes.licences)} className="font-semibold text-accent underline underline-offset-4 hover:text-heading">
              Browse the full licence register
            </Link>
          </p>
          </div>
        </Container>
      </div>
    </>
  )
}

function Answer({ result, today }: { result: Verification; today: string }) {
  const checked = `Checked against OGSERC’s published register on ${formatDate(today)}.`
  if (!result.found) {
    return (
      <section id="verify-result" aria-labelledby="verify-result-title" className="scroll-mt-6 rounded-3xl rounded-br-md border-2 border-error bg-surface p-5 sm:p-6">
        <h2 id="verify-result-title" className="text-xl font-bold text-error">
          No match found
        </h2>
        <p className="mt-2">
          No published licence, permit or registration has the number <strong className="break-all">{result.number}</strong>.
          Check the number and try again. If it is right, the holder may not be authorised: please{' '}
          <Link href={hrefFor(routes.contact)} className="font-semibold text-accent underline underline-offset-4">
            contact OGSERC
          </Link>
          .
        </p>
        <p className="mt-3 text-sm text-muted">{checked}</p>
      </section>
    )
  }

  const { entry, standing } = result
  const valid = standing === 'current'
  const kind = kindLabel(entry.kind).toLowerCase()
  return (
    <section
      id="verify-result"
      aria-labelledby="verify-result-title"
      className={`scroll-mt-6 rounded-3xl rounded-br-md border-2 bg-surface p-5 sm:p-6 ${valid ? 'border-accent' : 'border-error'}`}
    >
      <h2 id="verify-result-title" className={`text-xl font-bold ${valid ? 'text-heading' : 'text-error'}`}>
        {valid ? 'Valid' : `Not valid: ${statusLabel(standing).toLowerCase()}`}
      </h2>
      <p className="mt-2">
        {valid ? `This ${kind} is current. It is held by ` : `This ${kind} is ${statusLabel(standing).toLowerCase()}. It was issued to `}
        <Link href={licenceeHref(entry.holder.slug)} className="font-semibold text-accent underline underline-offset-4 hover:text-heading">
          {entry.holder.name}
        </Link>
        .
      </p>
      {standing === 'expired' && entry.status === 'current' && entry.expiryDate ? (
        <p className="mt-2">{`Its expiry date, ${formatDate(entry.expiryDate)}, has passed.`}</p>
      ) : null}
      <div className="mt-4">
        <AuthorisationFacts entry={entry} today={today} />
      </div>
      <p className="mt-4 text-sm text-muted">{checked}</p>
    </section>
  )
}
