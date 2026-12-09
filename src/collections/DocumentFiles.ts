import path from 'path'
import {
  type CollectionAfterChangeHook,
  type CollectionBeforeChangeHook,
  type CollectionBeforeOperationHook,
  type CollectionConfig,
  type FieldAccess,
  ValidationError,
} from 'payload'

import { allowAll, isEditorOrAbove, isPublisherOrAbove, isStaffUser, userCan } from '../access'
import { PUBLIC_READ } from '../access/two-factor'
import { uploadAuditHooks } from '../lib/audit/hooks'
import { FILE_TEXT_FROM_JOB, TEXT_STATUSES, fileText } from '../lib/search/pdf-text'
import { MAX_BODY_CHARS } from '../lib/search/entries'
import { syncItemsUsingFile } from '../lib/search/sync'
import { DOCUMENT_MIME_TYPES, documentUploadProblem } from '../lib/uploads/document-signature'
import { MAX_DOCUMENT_BYTES } from '../lib/uploads/limits'

const fileAudit = uploadAuditHooks('document-files')

/**
 * Checks every uploaded file by its content before Payload stores it: a PDF, Word (.docx) or Excel
 * (.xlsx) file without macros, whose declared type and extension agree with it, within the limit.
 * As for images (Media), the messages are only for staff who may upload here; anyone else gets the
 * access check's generic 403. Trusted server code (overrideAccess) is checked too.
 */
export const acceptOnlyRealDocuments: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if ((operation !== 'create' && operation !== 'update') || !req.file) return args
  const mayUpload = userCan(req.user, operation === 'create' ? 'content:edit' : 'content:publish')
  if (!mayUpload && (args as { overrideAccess?: boolean }).overrideAccess !== true) return args
  const { data, mimetype, name, size } = req.file
  const problem = data?.length
    ? documentUploadProblem({ data, mimetype, name, size }, MAX_DOCUMENT_BYTES)
    : 'The uploaded file could not be read.'
  if (problem) throw new ValidationError({ errors: [{ message: problem, path: 'file' }] })
  return args
}

/**
 * Reads the text of each newly uploaded file for the site search (FR-SRCH-04, D-122): a PDF's text
 * layer, or its status when it has none. Runs only when a file arrives, so editing a title costs
 * nothing.
 */
const readUploadedText: CollectionBeforeChangeHook = async ({ context, data, originalDoc, req }) => {
  if (req.file?.data?.length) {
    const { status, text } = await fileText(new Uint8Array(req.file.data))
    return { ...data, textStatus: status, searchText: text }
  }
  // The text-reading job sets them for older files; nobody else can, whatever a request sends.
  if (context[FILE_TEXT_FROM_JOB] === true) return data
  return { ...data, textStatus: originalDoc?.textStatus ?? null, searchText: originalDoc?.searchText ?? null }
}

/** When a file's text changes, the published items that use it are searched with the new text. */
const reindexItemsUsingFile: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  if ((doc.searchText ?? null) !== (previousDoc?.searchText ?? null)) await syncItemsUsingFile(req.payload, doc.id, req)
  return doc
}

/** Only staff see what was read from a file; visitors download the file itself. */
const staffOnly: FieldAccess = ({ req }) => isStaffUser(req.user)

/**
 * The files of regulatory documents, reports and other downloads (FR-DOC-02, FR-REP-02). Public from
 * the moment they are uploaded, before the item that uses them is published (owner, D-089): staff
 * must never upload anything confidential. Images go in Media.
 */
export const DocumentFiles: CollectionConfig = {
  slug: 'document-files',
  labels: { singular: 'Document file', plural: 'Document files' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'filename', 'textStatus', 'filesize', 'updatedAt'],
    description:
      'PDF, Word (.docx) and Excel (.xlsx) files, up to 25 MB. Anyone with a file\'s address can open it as soon as it is uploaded, so never upload anything confidential.',
  },
  custom: PUBLIC_READ,
  access: {
    read: allowAll,
    create: isEditorOrAbove,
    // Replacing a file changes every published item that uses it, so only publishers may.
    update: isPublisherOrAbove,
    delete: isPublisherOrAbove,
  },
  hooks: {
    beforeOperation: [acceptOnlyRealDocuments],
    beforeChange: [readUploadedText],
    afterChange: [fileAudit.afterChange, reindexItemsUsingFile],
    afterDelete: [fileAudit.afterDelete],
  },
  fields: [
    // As in Media: the S3 adapter's own field, defined here so the schema is the same without S3 (D-086).
    { name: '_objectKey', type: 'text', admin: { hidden: true, readOnly: true } },
    // The bucket folder (`document-files`, lib/uploads/storage.ts); also the adapter's own field, kept for the same reason.
    { name: 'prefix', type: 'text', admin: { hidden: true, readOnly: true } },
    {
      name: 'title',
      type: 'text',
      required: true,
      admin: { description: 'For staff, to find the file. The public sees the title of the item that uses it.' },
    },
    {
      name: 'textStatus',
      label: 'Searchable text',
      type: 'select',
      index: true,
      options: TEXT_STATUSES.map(({ value, label }) => ({ value, label })),
      access: { read: staffOnly },
      admin: {
        position: 'sidebar',
        readOnly: true,
        description:
          'Read from the file when it is uploaded. "No text: scanned" means the site search cannot read this PDF: replace it with a PDF that has text (for example one saved from Word, not scanned).',
      },
    },
    // The text itself: searched with every published item that uses the file (D-122). Not shown.
    { name: 'searchText', type: 'textarea', maxLength: MAX_BODY_CHARS, access: { read: staffOnly }, admin: { hidden: true } },
  ],
  upload: {
    // Local folder in development and tests (a subfolder of MEDIA_DIR when that is set, so the
    // database tests' throwaway folder holds both); the S3 bucket in production (D-086).
    staticDir: process.env.MEDIA_DIR ? path.join(process.env.MEDIA_DIR, 'document-files') : 'document-files',
    mimeTypes: [...DOCUMENT_MIME_TYPES],
  },
}
