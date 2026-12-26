import type { CollectionConfig } from 'payload'

import { slugField } from '../fields/slug'
import { contentCollection } from './content/content-collection'

// Photo categories (FR-NEWS-04, D-154), such as stakeholders' meetings: staff add, rename and order
// them here, so none is fixed in code. A gallery or a news story names one, and its photos then show
// under that category on Photos & Videos. A category with no published photos is not shown.
export const PhotoCategories: CollectionConfig = contentCollection({
  slug: 'photo-categories',
  labels: { singular: 'Photo category', plural: 'Photo categories' },
  defaultSort: 'order',
  admin: {
    defaultColumns: ['title', 'order', '_status'],
    listSearchableFields: ['title'],
    description: 'The buttons above the photos on Photos & Videos. A category shows once it is published and has published photos.',
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'title', label: 'Name', type: 'text', required: true, maxLength: 60, admin: { description: 'For example "Stakeholders Meeting".' } },
        { name: 'order', type: 'number', defaultValue: 100, min: 0, max: 10000, admin: { description: 'Smaller numbers come first.' } },
      ],
    },
    slugField(),
  ],
})
