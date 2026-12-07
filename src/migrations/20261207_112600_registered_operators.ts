import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

import { withoutDocumentLocks } from './data/without-document-locks'

// Registered Operators move into the CMS (D-088, D-108): the licence category "Registration" (owner,
// 2026-12-07) and VERGE POWER LIMITED's registration, exactly as OGSERC supplied it on 2026-11-23.
// No issue date was supplied, so none is set. Runs once per database: it skips what is already there.

const CATEGORY = { title: 'Registration', slug: 'registration', order: 10 }
const OPERATORS = [{ title: 'VERGE POWER LIMITED', slug: 'verge-power-limited', number: 'OGSERC/REG/2026/F-DIS/0001' }]

async function apply({ payload, req }: MigrateUpArgs): Promise<void> {
  const existing = await payload.find({ collection: 'licence-categories', where: { slug: { equals: CATEGORY.slug } }, limit: 1, depth: 0, req })
  const category =
    existing.docs[0]?.id ??
    (await payload.create({ collection: 'licence-categories', req, data: { ...CATEGORY, _status: 'published' } })).id

  for (const operator of OPERATORS) {
    const { totalDocs } = await payload.count({ collection: 'licencees', where: { slug: { equals: operator.slug } }, req })
    if (totalDocs > 0) continue
    await payload.create({
      collection: 'licencees',
      req,
      data: {
        title: operator.title,
        slug: operator.slug,
        authorisations: [{ kind: 'registration', number: operator.number, category, issuedBy: 'ogserc', status: 'current' }],
        _status: 'published',
      },
    })
  }
}

async function revert({ payload, req }: MigrateDownArgs): Promise<void> {
  await payload.delete({ collection: 'licencees', where: { slug: { in: OPERATORS.map((operator) => operator.slug) } }, req })
  await payload.delete({ collection: 'licence-categories', where: { slug: { equals: CATEGORY.slug } }, req })
}

// Locking off while it runs, so it also runs on a fresh database (D-106).
export const up = (args: MigrateUpArgs): Promise<void> => withoutDocumentLocks(args.payload, () => apply(args))
export const down = (args: MigrateDownArgs): Promise<void> => withoutDocumentLocks(args.payload, () => revert(args))
