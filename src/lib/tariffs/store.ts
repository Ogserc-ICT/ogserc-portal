import { cache } from 'react'

import { cms } from '@/lib/cms/content'
import { categoryPathOf, documentHref } from '@/lib/documents/store'
import type { CustomerCategory as CmsCategory, Document as CmsDocument, Licencee, TariffSchedule as CmsSchedule } from '@/payload-types'

import type { CustomerCategory, TariffBasis, TariffProvider, TariffRate, TariffSchedule } from './types'

// Tariffs from the CMS (D-106, D-107), read as a visitor (`overrideAccess: false`, no user): only
// published schedules, and through them only a published provider, customer category or tariff
// order. One that is not published comes back as a bare id, so a schedule without its provider and a
// rate without its category are left out (D-049). Nothing from the request reaches a query here.

/** The Pages entry holding the page's introduction, tariff methodology and review process (D-107). */
export const ENERGY_CAPS_PAGE_SLUG = 'energy-caps'

const PUBLIC = { overrideAccess: false } as const
const LIMIT = 500

const isoDay = (value: string | null | undefined) => (value ?? '').slice(0, 10)
const isObject = <T>(value: unknown, key: string): value is T => Boolean(value && typeof value === 'object' && key in value)

const providerOf = (value: unknown): TariffProvider | undefined =>
  isObject<Licencee>(value, 'title') && value.slug
    ? { slug: value.slug, name: value.title, ...(value.shortName ? { shortName: value.shortName } : {}) }
    : undefined

const categoryOf = (value: unknown): CustomerCategory | undefined =>
  isObject<CmsCategory>(value, 'title')
    ? {
        id: String(value.id),
        name: value.title,
        ...(value.code ? { code: value.code } : {}),
        ...(value.description ? { description: value.description } : {}),
      }
    : undefined

const orderOf = (value: unknown): TariffSchedule['tariffOrder'] =>
  isObject<CmsDocument>(value, 'slug') && value.slug
    ? { title: value.title, reference: value.reference ?? '', href: documentHref({ categoryPath: categoryPathOf(value.category), slug: value.slug }) }
    : undefined

function ratesOf(rows: CmsSchedule['rates']): TariffRate[] {
  return (rows ?? []).flatMap((row) => {
    const category = categoryOf(row.customerCategory)
    if (!category) return []
    return [
      {
        category,
        energyCharge: row.energyCharge,
        ...(row.band?.trim() ? { band: row.band.trim() } : {}),
        ...(typeof row.fixedCharge === 'number' ? { fixedCharge: row.fixedCharge } : {}),
        ...(typeof row.energyCapKwh === 'number' ? { energyCapKwh: row.energyCapKwh } : {}),
        ...(row.notes ? { notes: row.notes } : {}),
      },
    ]
  })
}

function toSchedule(doc: CmsSchedule): TariffSchedule | undefined {
  const provider = providerOf(doc.provider)
  const rates = ratesOf(doc.rates)
  if (!provider || rates.length === 0) return undefined
  const tariffOrder = orderOf(doc.tariffOrder)
  return {
    id: String(doc.id),
    title: doc.title,
    provider,
    basis: doc.basis as TariffBasis,
    ...(tariffOrder ? { tariffOrder } : {}),
    effectiveFrom: isoDay(doc.effectiveFrom),
    ...(doc.effectiveTo ? { effectiveTo: isoDay(doc.effectiveTo) } : {}),
    rates,
    ...(doc.notes ? { notes: doc.notes } : {}),
  }
}

/** Every published schedule with a published provider and at least one rate shown. */
export const tariffSchedules = cache(async (): Promise<TariffSchedule[]> => {
  const { docs } = await (await cms()).find({ collection: 'tariff-schedules', ...PUBLIC, sort: '-effectiveFrom', limit: LIMIT, depth: 1 })
  return docs.flatMap((doc) => toSchedule(doc) ?? [])
})

/** The published customer categories, in their display order. */
export const customerCategories = cache(async (): Promise<CustomerCategory[]> => {
  const { docs } = await (await cms()).find({ collection: 'customer-categories', ...PUBLIC, sort: ['order', 'title'], limit: LIMIT, depth: 0 })
  return docs.flatMap((doc) => categoryOf(doc) ?? [])
})
