import type { CollectionConfig } from 'payload'

import { contentCollection } from './content/content-collection'

// Customer categories for tariffs (FR-TAR-01, D-106), such as residential or commercial customers, as
// OGSERC defines them. One list for every provider, so the tariff lookup offers the same choices
// whichever provider is picked. Service bands (Band A to E) are on each rate, not here.
export const CustomerCategories: CollectionConfig = contentCollection({
  slug: 'customer-categories',
  labels: { singular: 'Customer category', plural: 'Customer categories' },
  defaultSort: 'order',
  admin: {
    defaultColumns: ['title', 'code', 'order', '_status'],
    listSearchableFields: ['title', 'code'],
    description: 'The customer categories tariffs are set for, as OGSERC defines them.',
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'title', label: 'Name', type: 'text', required: true, maxLength: 120, admin: { description: 'For example "Residential".' } },
        { name: 'code', type: 'text', maxLength: 20, admin: { description: 'Optional, as tariff orders write it, for example "R2".' } },
        { name: 'order', type: 'number', defaultValue: 100, min: 0, max: 10000, admin: { description: 'Smaller numbers come first in lists.' } },
      ],
    },
    { name: 'description', type: 'textarea', maxLength: 600, admin: { description: 'Who belongs in this category, as OGSERC defines it.' } },
  ],
})
