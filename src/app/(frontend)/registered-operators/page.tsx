import type { Metadata } from 'next'
import Link from 'next/link'

import { PageBand } from '@/components/layout/PageBand'
import { Container } from '@/components/ui/Container'
import { tableClasses as tc } from '@/components/ui/table'
import { hrefFor, routes } from '@/lib/navigation'
import { registeredOperators } from '@/lib/licences/store'

const page = routes.registeredOperators

export const metadata: Metadata = {
  title: page.label,
  description:
    'Electricity operators registered with the Ogun State Electricity Regulatory Commission.',
}

/** Registered operators, numbered in registration order (D-088), from the CMS (D-108). */
export default async function RegisteredOperatorsPage() {
  const operators = await registeredOperators()
  return (
    <>
      <PageBand
        breadcrumbs={[{ label: page.label }]}
        eyebrow="Registration"
        titleId="page-title"
        title={page.label}
      >
        <p className="mt-4 max-w-2xl text-lg text-body">
          Operators registered with OGSERC to carry out electricity activities in Ogun State.
        </p>
      </PageBand>

      <div className="bg-page py-8 text-body sm:py-12">
        <Container>
          <p id="operators-count" className="mb-4 text-muted">
                {operators.length === 1
                  ? '1 registered operator'
                  : `${operators.length} registered operators`}
          </p>
          <div className="overflow-hidden rounded-2xl rounded-br-sm">
            <table aria-describedby="operators-count" className={`${tc.frame} ${tc.table} text-base`}>
              <caption className="sr-only">Registered operators</caption>
              <thead className={tc.head}>
                <tr>
                  <th scope="col" className={`w-12 ${tc.headCell}`}>
                    No.
                  </th>
                  <th scope="col" className={tc.headCell}>
                    Operator
                  </th>
                  <th scope="col" className={tc.headCell}>
                    Registration number
                  </th>
                </tr>
              </thead>
              <tbody>
                {operators.map((operator, index) => (
                  <tr key={operator.registrationNumber} className={tc.row}>
                    <td className={`${tc.cell} font-semibold text-heading`}>{index + 1}</td>
                    <th scope="row" className={`${tc.cell} font-semibold text-heading`}>
                      {operator.name}
                    </th>
                    <td className={`${tc.cell} break-all sm:break-normal`}>
                      {operator.registrationNumber}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-6">
            {/* Registrations are part of the licence register (D-109). */}
            <Link href={hrefFor(routes.licenceVerification)} className="font-semibold text-accent underline underline-offset-4 hover:text-heading">
              Verify a registration number
            </Link>
            {' or '}
            <Link href={hrefFor(routes.licences)} className="font-semibold text-accent underline underline-offset-4 hover:text-heading">
              see the full licence register
            </Link>
            .
          </p>
        </Container>
      </div>
    </>
  )
}
