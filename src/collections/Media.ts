import { type CollectionBeforeOperationHook, type CollectionConfig, ValidationError } from 'payload'

import { allowAll, isEditorOrAbove, isPublisherOrAbove, userCan } from '../access'
import { PUBLIC_READ } from '../access/two-factor'
import { uploadAuditHooks } from '../lib/audit/hooks'
import { IMAGE_MIME_TYPES, imageUploadProblem } from '../lib/uploads/image-signature'
import { MAX_IMAGE_BYTES } from '../lib/uploads/limits'

/** How long browsers and shared caches may keep a public image (D-127). */
export const MEDIA_CACHE_CONTROL = 'public, max-age=86400, stale-while-revalidate=604800'

const mediaAudit = uploadAuditHooks('media')

/**
 * Checks every uploaded file by its content before Payload stores it: an accepted image type,
 * with a declared type and extension that agree with the bytes, and no larger than the limit.
 *
 * The messages say which rule failed, so they are only for staff who may upload here. Anyone
 * else is left to the access check, which Payload runs after this hook and before it reads the
 * file, and which answers with its generic 403. Trusted server code (overrideAccess) is checked.
 */
export const acceptOnlyRealImages: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if ((operation !== 'create' && operation !== 'update') || !req.file) return args
  const mayUpload = userCan(req.user, operation === 'create' ? 'content:edit' : 'content:publish')
  if (!mayUpload && (args as { overrideAccess?: boolean }).overrideAccess !== true) return args
  const { data, mimetype, name, size } = req.file
  const problem = data?.length
    ? imageUploadProblem({ data, mimetype, name, size }, MAX_IMAGE_BYTES)
    : 'The uploaded file could not be read.'
  if (problem) throw new ValidationError({ errors: [{ message: problem, path: 'file' }] })
  return args
}

export const Media: CollectionConfig = {
  slug: 'media',
  // Images are public, so reading them stays open to visitors who are not signed in (D-084).
  custom: PUBLIC_READ,
  access: {
    read: allowAll,
    create: isEditorOrAbove,
    // Replacing a published image changes it everywhere it is used, so only publishers may.
    update: isPublisherOrAbove,
    delete: isPublisherOrAbove,
  },
  hooks: {
    beforeOperation: [acceptOnlyRealImages],
    // The audit log (D-083), in the request's transaction.
    afterChange: [mediaAudit.afterChange],
    afterDelete: [mediaAudit.afterDelete],
  },
  fields: [
    // Where the file is in the S3 bucket. The S3 storage adapter adds this field itself, replacing
    // this one, but only when it is enabled; defining it here keeps the database schema the same
    // with or without S3 settings (D-086). Same definition as @payloadcms/plugin-cloud-storage.
    { name: '_objectKey', type: 'text', admin: { hidden: true, readOnly: true } },
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
    {
      // D-139: photos are cropped to fill their frames; a flyer cropped that way can lose words.
      name: 'showWhole',
      type: 'checkbox',
      label: 'Show the whole image',
      defaultValue: false,
      admin: {
        description:
          'Tick for flyers and graphics with text, so nothing is cut off. Leave it unticked for photos, which fill their frames.',
      },
    },
  ],
  upload: {
    // Local folder for uploaded files (Payload's default is `media`, relative to the working
    // directory). The database-backed tests point it at a throwaway folder. S3 storage replaces
    // local files in Step 4 (D-013).
    staticDir: process.env.MEDIA_DIR || 'media',
    // Exact types only: no wildcard, no SVG. Payload also checks these against the content.
    mimeTypes: [...IMAGE_MIME_TYPES],
    // A smaller copy for cards and galleries (D-095), made only where sharp can run. On OGSERC's VPS
    // (IMAGE_PROCESSING=off, D-056) none is made and pages use the original, which staff resize
    // before uploading (D-082's option A).
    imageSizes: [{ name: 'card', width: 640, withoutEnlargement: true }],
    // Images are public (read: allowAll), so browsers and shared caches may keep them: fresh for a
    // day, then reused while the ETag is checked in the background, so a replaced image shows
    // within a day and returning visitors do not download unchanged photos again (D-127).
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', MEDIA_CACHE_CONTROL)
      return headers
    },
  },
}
