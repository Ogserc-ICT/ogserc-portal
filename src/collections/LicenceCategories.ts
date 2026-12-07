import type { CollectionConfig } from 'payload'

import { slugField } from '../fields/slug'
import { contentCollection } from './content/content-collection'

// Licence categories (SRS FR-LICP-01, FR-LICP-04, D-108), as OGSERC confirms them: staff add, rename
// and order them here, so no category is fixed in code. Each licencee's authorisations name one. The
// first is "Registration" (owner, 2026-12-07); the Licensing & Registration page adds their details
// in build step 8, slice 3.
export const LicenceCategories: CollectionConfig = contentCollection({
  slug: 'licence-categories',
  labels: { singular: 'Licence category', plural: 'Licence categories' },
  defaultSort: 'order',
  admin: {
    defaultColumns: ['title', 'order', '_status'],
    listSearchableFields: ['title'],
    description: 'The categories of licence, permit and registration OGSERC issues, as OGSERC confirms them.',
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'title', label: 'Name', type: 'text', required: true, maxLength: 120, admin: { description: 'For example "Registration" or "Distribution".' } },
        { name: 'order', type: 'number', defaultValue: 100, min: 0, max: 10000, admin: { description: 'Smaller numbers come first.' } },
      ],
    },
    slugField(),
  ],
})
