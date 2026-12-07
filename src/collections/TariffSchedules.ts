import type { CollectionConfig } from 'payload'

import { validateEffectiveTo, validateRates } from '../lib/tariffs/validate'
import { contentCollection } from './content/content-collection'

// Tariff schedules (SRS 6.6 FR-TAR-01 to FR-TAR-03, Section 11, D-106): one provider's approved rates
// from a date, as structured records so the lookup works, not only as a PDF. A schedule is replaced
// by the provider's next one, so earlier schedules are the tariff history. Every figure comes from
// OGSERC, signed off; nothing is entered from anywhere else.

export const TARIFF_BASES = [
  // Order OGSERC/ORD/2026/002 keeps each licensee's existing tariffs until OGSERC's own tariff order.
  { value: 'transitional', label: 'Transitional tariff' },
  { value: 'tariff-order', label: 'OGSERC tariff order' },
] as const

export const TariffSchedules: CollectionConfig = contentCollection({
  slug: 'tariff-schedules',
  labels: { singular: 'Tariff schedule', plural: 'Tariff schedules' },
  defaultSort: '-effectiveFrom',
  admin: {
    defaultColumns: ['title', 'provider', 'basis', 'effectiveFrom', '_status'],
    listSearchableFields: ['title'],
    description: 'One provider’s approved rates from a date. Enter only figures OGSERC has signed off, exactly as approved.',
  },
  fields: [
    { name: 'title', type: 'text', required: true, maxLength: 200, admin: { description: 'For example "[Provider] tariffs from 1 January 2027".' } },
    {
      type: 'row',
      fields: [
        { name: 'provider', type: 'relationship', relationTo: 'licencees', required: true, index: true },
        {
          name: 'basis',
          type: 'select',
          required: true,
          defaultValue: 'tariff-order',
          options: TARIFF_BASES.map(({ value, label }) => ({ value, label })),
          admin: { description: 'Transitional: a licensee’s existing tariff, kept by Order OGSERC/ORD/2026/002.' },
        },
      ],
    },
    {
      name: 'tariffOrder',
      label: 'Tariff order',
      type: 'relationship',
      relationTo: 'documents',
      filterOptions: { category: { in: ['energy-caps', 'orders-and-directives'] } },
      admin: { description: 'The order or document that approves these rates, from Energy Caps or Orders & Directives.' },
    },
    {
      type: 'row',
      fields: [
        { name: 'effectiveFrom', label: 'Effective from', type: 'date', required: true, index: true, admin: { date: { pickerAppearance: 'dayOnly' } } },
        {
          name: 'effectiveTo',
          label: 'Effective to',
          type: 'date',
          validate: (value: unknown, { siblingData }: { siblingData: Record<string, unknown> }) => validateEffectiveTo(value, siblingData?.effectiveFrom),
          admin: { date: { pickerAppearance: 'dayOnly' }, description: 'Optional. Left empty, the schedule applies until the provider’s next one.' },
        },
      ],
    },
    {
      name: 'rates',
      type: 'array',
      required: true,
      minRows: 1,
      maxRows: 200,
      validate: validateRates,
      labels: { singular: 'Rate', plural: 'Rates' },
      admin: { description: 'One row per customer category, and per band where the order sets rates by band.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'customerCategory', label: 'Customer category', type: 'relationship', relationTo: 'customer-categories', required: true },
            { name: 'band', type: 'text', maxLength: 40, admin: { description: 'Optional, for example "Band A".' } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'energyCharge', label: 'Energy charge (₦ per kWh)', type: 'number', required: true, min: 0, max: 100000 },
            { name: 'fixedCharge', label: 'Fixed charge (₦ per month)', type: 'number', min: 0, max: 100000000, admin: { description: 'Optional.' } },
            {
              name: 'energyCapKwh',
              label: 'Energy cap (kWh per month)',
              type: 'number',
              min: 0,
              max: 1000000,
              admin: { description: 'Optional: the most an unmetered customer may be billed for in a month.' },
            },
          ],
        },
        { name: 'notes', type: 'text', maxLength: 300 },
      ],
    },
    { name: 'notes', type: 'textarea', maxLength: 1500, admin: { description: 'Optional, shown with the schedule: conditions the order sets out.' } },
  ],
})
