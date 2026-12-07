import type { CollectionConfig, Field } from 'payload'

import { validateOptionalSiteLink } from '../fields/common'
import { slugField } from '../fields/slug'
import { contentCollection } from './content/content-collection'

// Licence categories (SRS FR-LICP-01, FR-LICP-04, D-108), as OGSERC confirms them: staff add, rename
// and order them here, so no category is fixed in code. Each licencee's authorisations name one. The
// first is "Registration" (owner, 2026-12-07). Their details make the Licensing & Registration page
// (FR-LICP-02, D-110); every detail is optional and shows only when filled in.

/** A button on the Licensing & Registration page: where it goes, and its words if not the usual ones. */
const linkButton = (name: string, label: string, usual: string, example: string): Field => ({
  name,
  label,
  type: 'group',
  admin: { description: `Optional. Shows a "${usual}" button.` },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'link',
          type: 'text',
          validate: validateOptionalSiteLink,
          admin: { description: `A page of this site (for example ${example}) or an https:// address. Empty: no button.` },
        },
        { name: 'label', label: 'Button words', type: 'text', maxLength: 80, admin: { description: `Empty: "${usual}".` } },
      ],
    },
  ],
})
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
    {
      name: 'description',
      type: 'richText',
      admin: { description: 'What this licence, permit or registration is and who needs it, as OGSERC words it.' },
    },
    {
      name: 'requirements',
      label: 'Requirements checklist',
      type: 'array',
      maxRows: 30,
      labels: { singular: 'Requirement', plural: 'Requirements' },
      admin: { description: 'What an applicant must provide, one item each (for example the application form, supporting documents, the fee).' },
      fields: [{ name: 'item', type: 'text', required: true, maxLength: 300 }],
    },
    linkButton('applicationForm', 'Application form', 'View Application Form', '/regulatory-instruments/forms'),
    linkButton('guidelines', 'Guidelines', 'View Guidelines', '/regulatory-instruments/guidelines'),
    {
      name: 'fees',
      type: 'group',
      admin: { description: 'Optional. The fees, as text, a link to where they are set out, or both.' },
      fields: [
        { name: 'text', type: 'textarea', maxLength: 1000 },
        {
          type: 'row',
          fields: [
            { name: 'link', type: 'text', validate: validateOptionalSiteLink, admin: { description: 'A page of this site or an https:// address.' } },
            { name: 'label', label: 'Link words', type: 'text', maxLength: 80, admin: { description: 'Empty: "View fees".' } },
          ],
        },
      ],
    },
  ],
})
