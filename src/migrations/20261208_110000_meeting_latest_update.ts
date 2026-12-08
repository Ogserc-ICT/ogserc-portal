import path from 'node:path'

import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import type { PayloadRequest } from 'payload'

import { withoutDocumentLocks } from './data/without-document-locks'

// The stakeholders meeting of 16 December 2026 in Latest updates too (owner, 2026-12-08, D-111): an
// item that links to its notice (20261208_085100_stakeholder_meeting), with a 16:9 card graphic. Runs
// once per database: it skips the item if its web address is taken and reuses its own image. Reads
// only this file and src/assets/.

const ASSETS = path.resolve(process.cwd(), 'src/assets')
const SLUG = 'stakeholders-meeting-16-december-2026'
const CARD = {
  file: 'notices/stakeholder-meeting-card.jpg',
  alt: 'Graphic: a calendar card for Wednesday 16 December 2026, 10:00 am to 3:00 pm, on OGSERC green and gold',
}

/** See 20261124_103400_real_content: the S3 plugin otherwise reuses the request's first file (D-097). */
function forgetPreviousUpload(req: PayloadRequest) {
  if (req.context) delete (req.context as Record<string, unknown>)._payloadCloudStorage
  req.file = undefined
  req.payloadUploadSizes = undefined
}

async function apply({ payload, req }: MigrateUpArgs): Promise<void> {
  const { totalDocs } = await payload.count({ collection: 'news', where: { slug: { equals: SLUG } }, req })
  if (totalDocs > 0) return

  const filename = path.basename(CARD.file)
  const { docs } = await payload.find({
    collection: 'media',
    where: { and: [{ filename: { equals: filename } }, { alt: { equals: CARD.alt } }] },
    limit: 1,
    depth: 0,
    req,
  })
  let image = docs[0]?.id
  if (!image) {
    forgetPreviousUpload(req)
    image = (await payload.create({ collection: 'media', data: { alt: CARD.alt }, filePath: path.join(ASSETS, CARD.file), req })).id
  }

  await payload.create({
    collection: 'news',
    req,
    data: {
      title: 'Stakeholders Engagement Meeting on the Draft Order, Wednesday 16 December 2026',
      slug: SLUG,
      link: `/media-center/notices/${SLUG}`,
      publishedDate: '2026-12-08T00:00:00.000Z',
      summary:
        "OGSERC invites stakeholders to a meeting on the draft Order on the State's Grid and Electricity Market and Consultation Paper OGSERC/CP/2026/001: Wednesday 16 December 2026, 10:00 am to 3:00 pm, Kuto, Abeokuta.",
      featuredImage: image,
      _status: 'published',
    },
  })
}

async function revert({ payload, req }: MigrateDownArgs): Promise<void> {
  await payload.delete({ collection: 'news', where: { slug: { equals: SLUG } }, req })
  await payload.delete({
    collection: 'media',
    where: { and: [{ filename: { equals: path.basename(CARD.file) } }, { alt: { equals: CARD.alt } }] },
    req,
  })
}

// Locking off while it runs, so it also runs on a fresh database (D-106).
export const up = (args: MigrateUpArgs): Promise<void> => withoutDocumentLocks(args.payload, () => apply(args))
export const down = (args: MigrateDownArgs): Promise<void> => withoutDocumentLocks(args.payload, () => revert(args))
