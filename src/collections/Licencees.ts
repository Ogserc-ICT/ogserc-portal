import type { CollectionConfig, Validate } from 'payload'

import { validateHttpsUrl } from '../fields/common'
import { slugField } from '../fields/slug'
import { numberKey, numberKeys, repeatedNumber, validateExpiry } from '../lib/licences/numbers'
import { contentCollection } from './content/content-collection'

// Licencees: the companies OGSERC licenses, permits or registers, and those NERC licensed before the
// transfer (SRS FR-LIC-01 to FR-LIC-04, Order OGSERC/ORD/2026/001, D-106, D-108). One record per
// company, holding each of its authorisations, so the register, verification, Registered Operators
// and the tariff lookup all read the same list. Everything comes from OGSERC, exactly as supplied.

export const AUTHORISATION_KINDS = [
  { value: 'licence', label: 'Licence' },
  { value: 'permit', label: 'Permit' },
  { value: 'registration', label: 'Registration' },
] as const

export const ISSUERS = [
  { value: 'ogserc', label: 'OGSERC' },
  // Licences, permits and registrations NERC issued before the transfer stay valid (Order 001).
  { value: 'nerc', label: 'NERC' },
] as const

export const AUTHORISATION_STATUSES = [
  { value: 'current', label: 'Current' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'expired', label: 'Expired' },
  { value: 'revoked', label: 'Revoked' },
] as const

/**
 * A number belongs to one authorisation only, so verification gives one answer: never twice on a
 * licencee, nor on another licencee's record (published or draft). Compared without spaces or case.
 */
const validateAuthorisations: Validate = async (value, { req, id }) => {
  const repeated = repeatedNumber(value)
  if (repeated !== true) return repeated
  const keys = numberKeys(value)
  if (keys.length === 0) return true
  // Trusted server code: it must see every record, drafts included, to keep numbers unique.
  const { docs } = await req.payload.find({
    collection: 'licencees',
    where: { and: [{ 'authorisations.numberKey': { in: keys } }, ...(id === undefined ? [] : [{ id: { not_equals: id } }])] },
    overrideAccess: true,
    depth: 0,
    limit: 1,
    req,
  })
  const other = docs[0]
  if (!other) return true
  const taken = (other.authorisations ?? []).find((row) => keys.includes(row.numberKey ?? ''))
  return `Number ${taken?.number ?? ''} is already given to ${other.title}. Each number belongs to one authorisation.`
}

export const Licencees: CollectionConfig = contentCollection({
  slug: 'licencees',
  labels: { singular: 'Licencee', plural: 'Licencees' },
  defaultSort: 'title',
  admin: {
    defaultColumns: ['title', 'shortName', 'location', '_status'],
    listSearchableFields: ['title', 'shortName'],
    description: 'Companies OGSERC has licensed, permitted or registered, and those licensed by NERC before the transfer. Enter them exactly as OGSERC records them.',
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'title', label: 'Name', type: 'text', required: true, maxLength: 200, admin: { description: 'The company’s full name, as on its licence or registration.' } },
        { name: 'shortName', label: 'Short name', type: 'text', maxLength: 40, admin: { description: 'Optional, for example the initials it is known by.' } },
      ],
    },
    slugField(),
    {
      name: 'authorisations',
      label: 'Licences, permits and registrations',
      type: 'array',
      maxRows: 50,
      validate: validateAuthorisations,
      labels: { singular: 'Authorisation', plural: 'Authorisations' },
      admin: { description: 'Each licence, permit or registration the company holds, with its number exactly as issued.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'kind', type: 'select', required: true, defaultValue: 'licence', options: AUTHORISATION_KINDS.map(({ value, label }) => ({ value, label })) },
            { name: 'number', type: 'text', required: true, maxLength: 80, admin: { description: 'For example OGSERC/REG/2026/F-DIS/0001.' } },
            { name: 'category', type: 'relationship', relationTo: 'licence-categories' },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'issuedBy', label: 'Issued by', type: 'select', required: true, defaultValue: 'ogserc', options: ISSUERS.map(({ value, label }) => ({ value, label })) },
            { name: 'issueDate', label: 'Issue date', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
            {
              name: 'expiryDate',
              label: 'Expiry date',
              type: 'date',
              validate: (value: unknown, { siblingData }: { siblingData: Record<string, unknown> }) => validateExpiry(value, siblingData?.issueDate),
              admin: { date: { pickerAppearance: 'dayOnly' }, description: 'Optional.' },
            },
            {
              name: 'status',
              type: 'select',
              required: true,
              defaultValue: 'current',
              options: AUTHORISATION_STATUSES.map(({ value, label }) => ({ value, label })),
            },
          ],
        },
        {
          // The number as verification compares it (D-108); filled in on save, never typed.
          name: 'numberKey',
          type: 'text',
          index: true,
          admin: { hidden: true },
          hooks: { beforeValidate: [({ siblingData }) => numberKey((siblingData as { number?: unknown } | undefined)?.number)] },
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Profile',
      admin: { initCollapsed: false },
      fields: [
        { name: 'logo', type: 'upload', relationTo: 'media', admin: { description: 'Optional, shown on its profile page.' } },
        {
          type: 'row',
          fields: [
            { name: 'location', type: 'text', maxLength: 120, admin: { description: 'Shown in the register, for example the town or local government area.' } },
            { name: 'phone', type: 'text', maxLength: 60 },
            { name: 'email', type: 'email' },
          ],
        },
        { name: 'website', type: 'text', validate: validateHttpsUrl, admin: { description: 'Optional, starting with https://.' } },
        { name: 'address', type: 'textarea', maxLength: 400 },
        { name: 'serviceArea', label: 'Service area', type: 'textarea', maxLength: 1000, admin: { description: 'Where it operates, as its licence or registration states.' } },
        {
          name: 'documents',
          label: 'Regulatory documents and orders',
          type: 'relationship',
          relationTo: 'documents',
          hasMany: true,
          admin: { description: 'Published documents about this licencee, for example orders that concern it.' },
        },
      ],
    },
  ],
})
