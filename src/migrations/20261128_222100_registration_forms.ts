import { readFile } from 'node:fs/promises'
import path from 'node:path'

import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import type { PayloadRequest } from 'payload'

import { FORM_VERSION, FORMS_PUBLISHED, type FrozenForm, forms, guide } from './data/forms-2026-11'
import { withoutDocumentLocks } from './data/without-document-locks'

// Moves the registration forms and the Registration Form Selection Guide from code
// (src/lib/forms/registration.ts, D-063) into the CMS (D-103): each Word file into the document
// files (object storage on the server) and a published document in the Forms category with its
// guide row (Schedule 3 category and fee); the guide's heading, subtitle and rules into a published
// page. It reads only ./data/ and src/assets/forms/, never the app's modules, so it keeps working
// after they change. A form or page whose web address is taken is left alone, so it never replaces
// staff's work.

const FILES = path.resolve(process.cwd(), 'src/assets/forms/registration')
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

const textNode = (text: string) => ({ type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' })
const element = (type: string, children: unknown[], extra: Record<string, unknown> = {}) => ({
  type,
  version: 1,
  direction: null,
  format: '',
  indent: 0,
  ...extra,
  children,
})

/** The guide's rules under their heading, as the page shows them. */
const guideBody = () => ({
  root: element('root', [
    element('heading', [textNode(guide.rulesTitle)], { tag: 'h3' }),
    element(
      'list',
      guide.rules.map((rule, n) => element('listitem', [textNode(rule)], { value: n + 1 })),
      { listType: 'bullet', tag: 'ul', start: 1 },
    ),
  ]),
})

/**
 * With S3, the storage plugin reuses the first file of a request for every later upload in it
 * unless this is cleared before each (D-097).
 */
function forgetPreviousUpload(req: PayloadRequest) {
  if (req.context) delete (req.context as Record<string, unknown>)._payloadCloudStorage
  req.file = undefined
  req.payloadUploadSizes = undefined
}

type Api = MigrateUpArgs['payload']
type Id = number | string

const fileTitle = (form: FrozenForm) => `Form ${form.code}, version ${FORM_VERSION}`

async function uploadFile(api: Api, req: PayloadRequest, form: FrozenForm): Promise<Id> {
  // Reused only if it is this migration's own upload (same file name and title).
  const { docs } = await api.find({
    collection: 'document-files',
    where: { and: [{ filename: { equals: form.fileName } }, { title: { equals: fileTitle(form) } }] },
    limit: 1,
    depth: 0,
    req,
  })
  if (docs[0]) return docs[0].id as Id
  forgetPreviousUpload(req)
  const data = await readFile(path.join(FILES, form.fileName))
  const created = await api.create({
    collection: 'document-files',
    data: { title: fileTitle(form) },
    file: { data, mimetype: DOCX, name: form.fileName, size: data.length },
    req,
  })
  return created.id as Id
}

const formFields = (form: FrozenForm, file: Id) => ({
  title: form.title,
  slug: form.code.toLowerCase(),
  category: 'forms',
  typeLabel: 'Registration form',
  reference: form.code,
  documentStatus: 'published',
  publicationDate: `${FORMS_PUBLISHED}T00:00:00.000Z`,
  description: form.whoRegisters,
  version: FORM_VERSION,
  registration: { scheduleCategory: form.scheduleCategory, fee: form.fee },
  file,
  tags: ['registration', 'forms'],
  _status: 'published' as const,
})

async function apply({ payload, req }: MigrateUpArgs): Promise<void> {
  // One at a time: uploads inside the migration's transaction must not overlap.
  for (const form of forms) {
    const slug = form.code.toLowerCase()
    const { totalDocs } = await payload.count({ collection: 'documents', where: { slug: { equals: slug } }, req })
    if (totalDocs > 0) continue
    const file = await uploadFile(payload, req, form)
    await payload.create({ collection: 'documents', data: formFields(form, file) as never, req })
  }
  const { totalDocs } = await payload.count({ collection: 'pages', where: { slug: { equals: guide.slug } }, req })
  if (totalDocs > 0) return
  await payload.create({
    collection: 'pages',
    req,
    data: { title: guide.title, slug: guide.slug, summary: guide.subtitle, body: guideBody() as never, _status: 'published' },
  })
}

async function revert({ payload, req }: MigrateDownArgs): Promise<void> {
  await payload.delete({ collection: 'pages', where: { slug: { equals: guide.slug } }, req })
  await payload.delete({ collection: 'documents', where: { slug: { in: forms.map((form) => form.code.toLowerCase()) } }, req })
  await payload.delete({ collection: 'document-files', where: { title: { in: forms.map(fileTitle) } }, req })
}

// Locking off while it runs, so it also runs on a fresh database (D-106).
export const up = (args: MigrateUpArgs): Promise<void> => withoutDocumentLocks(args.payload, () => apply(args))

// Locking off while it runs, so it also runs on a fresh database (D-106).
export const down = (args: MigrateDownArgs): Promise<void> => withoutDocumentLocks(args.payload, () => revert(args))
