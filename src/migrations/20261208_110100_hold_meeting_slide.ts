import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

import { withoutDocumentLocks } from './data/without-document-locks'

// Holds the stakeholders meeting slide on the homepage until the meeting (owner, 2026-12-08, D-112):
// "Show only the first slide" is ticked, but only if the first slide is the meeting's. After 16
// December staff untick it in Site Settings > Homepage slides and delete the meeting slide; the
// other slides were never removed, so the slideshow comes back as it was.

const NOTICE_PATH = '/media-center/notices/stakeholders-meeting-16-december-2026'

async function apply({ payload, req }: MigrateUpArgs): Promise<void> {
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0, req })
  if (settings.heroSlides?.[0]?.actionLink !== NOTICE_PATH || settings.heroFirstSlideOnly) return
  await payload.updateGlobal({ slug: 'site-settings', req, data: { heroFirstSlideOnly: true } })
}

async function revert({ payload, req }: MigrateDownArgs): Promise<void> {
  await payload.updateGlobal({ slug: 'site-settings', req, data: { heroFirstSlideOnly: false } })
}

// Locking off while it runs, so it also runs on a fresh database (D-106).
export const up = (args: MigrateUpArgs): Promise<void> => withoutDocumentLocks(args.payload, () => apply(args))
export const down = (args: MigrateDownArgs): Promise<void> => withoutDocumentLocks(args.payload, () => revert(args))
