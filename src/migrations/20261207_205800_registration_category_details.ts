import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

import { withoutDocumentLocks } from './data/without-document-locks'

// The Registration category's details for the Licensing & Registration page (D-110), from the published
// Registration Form Selection Guide (Form REG-GUIDE, version 2026.1, docs/source/registration-guide.md)
// only, word for word (owner, 2026-12-07): its subtitle and its first rule as the description, and links
// to the forms, the guide and its fee table on the Forms page. No requirements checklist: OGSERC writes
// it. Fills only details that are still empty, so it never replaces staff's work.

const SLUG = 'registration'
const DESCRIPTION = [
  'Which form to file under the OGSERC Commencement and Registration Order, 2026 (Schedule 3 categories)',
  'One registration covers all your activities and locations in Ogun State (para 11(4)).',
]
const FORMS = '/regulatory-instruments/forms'
const DETAILS = {
  applicationForm: { link: `${FORMS}#forms-title`, label: 'View Application Forms' },
  guidelines: { link: `${FORMS}#guide-title`, label: 'View the Registration Form Selection Guide' },
  fees: { link: `${FORMS}#guide-title`, label: 'View registration fees' },
}

const textNode = (text: string) => ({ type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' })
const paragraph = (text: string) => ({
  type: 'paragraph',
  version: 1,
  direction: null,
  format: '',
  indent: 0,
  textFormat: 0,
  children: [textNode(text)],
})
const richText = (paragraphs: string[]) => ({
  root: { type: 'root', version: 1, direction: null, format: '', indent: 0, children: paragraphs.map(paragraph) },
})

type Link = { link?: string | null; label?: string | null } | null | undefined
const isEmpty = (group: Link) => !group?.link

async function apply({ payload, req }: MigrateUpArgs): Promise<void> {
  const { docs } = await payload.find({ collection: 'licence-categories', where: { slug: { equals: SLUG } }, limit: 1, depth: 0, req })
  const category = docs[0]
  if (!category) return
  const data: Record<string, unknown> = {}
  if (!category.description) data.description = richText(DESCRIPTION)
  for (const [name, value] of Object.entries(DETAILS)) {
    if (isEmpty(category[name as keyof typeof DETAILS] as Link)) data[name] = value
  }
  if (Object.keys(data).length === 0) return
  await payload.update({ collection: 'licence-categories', id: category.id, req, data: { ...data, _status: 'published' } })
}

async function revert({ payload, req }: MigrateDownArgs): Promise<void> {
  const { docs } = await payload.find({ collection: 'licence-categories', where: { slug: { equals: SLUG } }, limit: 1, depth: 0, req })
  const category = docs[0]
  if (!category) return
  const empty = { link: null, label: null }
  await payload.update({
    collection: 'licence-categories',
    id: category.id,
    req,
    data: { description: null, applicationForm: empty, guidelines: empty, fees: { text: null, ...empty }, _status: 'published' },
  })
}

// Locking off while it runs, so it also runs on a fresh database (D-106).
export const up = (args: MigrateUpArgs): Promise<void> => withoutDocumentLocks(args.payload, () => apply(args))
export const down = (args: MigrateDownArgs): Promise<void> => withoutDocumentLocks(args.payload, () => revert(args))
