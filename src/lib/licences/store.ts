import { cache } from 'react'

import { cms } from '@/lib/cms/content'

// Licencees from the CMS (D-108), read as a visitor (`overrideAccess: false`, no user), so only
// published records come back (D-049). Nothing from the request reaches a query here.

const PUBLIC = { overrideAccess: false } as const
const LIMIT = 1000

export type RegisteredOperator = { name: string; registrationNumber: string }

/**
 * Operators holding a current registration (D-088, D-108), in the order OGSERC registered them: by
 * issue date where given, then by number (numbers run in order of registration).
 */
export const registeredOperators = cache(async (): Promise<RegisteredOperator[]> => {
  const { docs } = await (await cms()).find({ collection: 'licencees', ...PUBLIC, limit: LIMIT, depth: 0, select: { title: true, authorisations: true } })
  const rows = docs.flatMap((doc) =>
    (doc.authorisations ?? [])
      .filter((row) => row.kind === 'registration' && row.status === 'current')
      .map((row) => ({ name: doc.title, registrationNumber: row.number, issued: (row.issueDate ?? '').slice(0, 10) })),
  )
  rows.sort(
    (a, b) =>
      (a.issued || '9999').localeCompare(b.issued || '9999') ||
      a.registrationNumber.localeCompare(b.registrationNumber, 'en', { numeric: true }),
  )
  return rows.map(({ name, registrationNumber }) => ({ name, registrationNumber }))
})
