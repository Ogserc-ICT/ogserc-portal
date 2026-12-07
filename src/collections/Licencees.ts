import type { CollectionConfig } from 'payload'

import { slugField } from '../fields/slug'
import { contentCollection } from './content/content-collection'

// Licencees: the companies OGSERC licenses or registers (SRS Section 11, module 8, D-106). Step 7 adds
// only the basics, so tariff schedules can name their provider (FR-TAR-02); Step 8 adds the rest and
// the public register. Names and details come from OGSERC only, never from elsewhere.

/** SRS Section 15 item 4's initial list; OGSERC is to confirm the final categories. */
export const LICENCE_CATEGORIES = [
  { value: 'generation', label: 'Generation' },
  { value: 'transmission', label: 'Transmission' },
  { value: 'distribution', label: 'Distribution' },
  { value: 'trading', label: 'Trading' },
  { value: 'supply', label: 'Supply' },
] as const

export const LICENCE_STATUSES = [
  { value: 'current', label: 'Current' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'expired', label: 'Expired' },
  { value: 'revoked', label: 'Revoked' },
] as const

export const Licencees: CollectionConfig = contentCollection({
  slug: 'licencees',
  labels: { singular: 'Licencee', plural: 'Licencees' },
  defaultSort: 'title',
  admin: {
    defaultColumns: ['title', 'shortName', 'licenceCategory', 'licenceStatus', '_status'],
    listSearchableFields: ['title', 'shortName'],
    description: 'Companies OGSERC has licensed or registered. Enter them exactly as OGSERC records them.',
  },
  fields: [
    { name: 'title', label: 'Name', type: 'text', required: true, maxLength: 200, admin: { description: 'The company’s full name, for example "… Electricity Distribution Plc".' } },
    slugField(),
    {
      type: 'row',
      fields: [
        { name: 'shortName', label: 'Short name', type: 'text', maxLength: 40, admin: { description: 'Optional, for example the initials it is known by.' } },
        {
          name: 'licenceCategory',
          label: 'Licence category',
          type: 'select',
          index: true,
          options: LICENCE_CATEGORIES.map(({ value, label }) => ({ value, label })),
        },
        {
          name: 'licenceStatus',
          label: 'Licence status',
          type: 'select',
          required: true,
          defaultValue: 'current',
          index: true,
          options: LICENCE_STATUSES.map(({ value, label }) => ({ value, label })),
        },
      ],
    },
  ],
})
