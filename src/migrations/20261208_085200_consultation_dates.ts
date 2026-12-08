import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

import { withoutDocumentLocks } from './data/without-document-locks'

// Consultation CP/2026/001's closing date moved from 30 November to 7 December 2026 (owner, 2026-11-28,
// D-102), but its homepage notice and Latest updates item, put in by 20261124_103400_real_content, still
// said 30 November (owner asked to update them, 2026-12-08, D-111). Each text is changed only if it is
// still the old wording, so an edit staff made since is kept.

type Change = { collection: 'announcements' | 'news'; slug: string; field: 'title' | 'summary'; from: string; to: string }

const NOTICE_SLUG = 'ogserc-cp-2026-001-consultation'
const OLD_TITLE =
  'Consultation on the proposed Order on the Ogun State Grid and the Ogun Electricity Market: comments by 30 November 2026'
const NEW_TITLE =
  'Consultation on the proposed Order on the Ogun State Grid and the Ogun Electricity Market: comments by 7 December 2026'

const CHANGES: Change[] = [
  { collection: 'announcements', slug: NOTICE_SLUG, field: 'title', from: OLD_TITLE, to: NEW_TITLE },
  // The notice's summary was its title (20261124_103400_real_content).
  { collection: 'announcements', slug: NOTICE_SLUG, field: 'summary', from: OLD_TITLE, to: NEW_TITLE },
  {
    collection: 'news',
    slug: 'ogserc-cp-2026-001',
    field: 'summary',
    from: 'Consultation paper OGSERC/CP/2026/001 and the draft Order are open for comment until 30 November 2026. Read them and send your comments to info@ogserc.org.ng.',
    to: 'Consultation paper OGSERC/CP/2026/001 and the draft Order were open for comment until 7 December 2026. The stakeholders meeting on them is on Wednesday 16 December 2026 in Abeokuta.',
  },
]

async function swap({ payload, req }: MigrateUpArgs | MigrateDownArgs, forward: boolean): Promise<void> {
  for (const change of CHANGES) {
    const [from, to] = forward ? [change.from, change.to] : [change.to, change.from]
    const { docs } = await payload.find({
      collection: change.collection,
      where: { slug: { equals: change.slug } },
      limit: 1,
      depth: 0,
      req,
    })
    const doc = docs[0] as unknown as Record<string, unknown> | undefined
    if (!doc || doc[change.field] !== from) continue
    await payload.update({
      collection: change.collection,
      id: doc.id as number,
      data: { [change.field]: to, _status: 'published' },
      req,
    })
  }
}

// Locking off while it runs, so it also runs on a fresh database (D-106).
export const up = (args: MigrateUpArgs): Promise<void> => withoutDocumentLocks(args.payload, () => swap(args, true))
export const down = (args: MigrateDownArgs): Promise<void> => withoutDocumentLocks(args.payload, () => swap(args, false))
