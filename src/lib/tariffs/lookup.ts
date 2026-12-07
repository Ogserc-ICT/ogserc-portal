// Which tariff applies, and the lookup's choices (FR-TAR-02, D-107). Pure, so it can be unit tested.

import type { CustomerCategory, TariffProvider, TariffRate, TariffSchedule } from './types'

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

/** Whether a schedule covers a day (all YYYY-MM-DD). */
const covers = (schedule: TariffSchedule, day: string) =>
  schedule.effectiveFrom <= day && (!schedule.effectiveTo || schedule.effectiveTo >= day)

/** Newest first, by the day they take effect. */
export const byNewest = (a: TariffSchedule, b: TariffSchedule) => b.effectiveFrom.localeCompare(a.effectiveFrom) || a.title.localeCompare(b.title)

/** The provider's schedule in force on a day: of those covering it, the one that started last. */
export function scheduleOn(schedules: TariffSchedule[], providerSlug: string, day: string): TariffSchedule | undefined {
  return schedules.filter((s) => s.provider.slug === providerSlug && covers(s, day)).sort(byNewest)[0]
}

/** The providers that have schedules, by name. */
export function providersOf(schedules: TariffSchedule[]): TariffProvider[] {
  const bySlug = new Map(schedules.map((s) => [s.provider.slug, s.provider]))
  return [...bySlug.values()].sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * The page's three lists on a day: each provider's schedule in force, schedules not yet in force,
 * and earlier ones (the tariff history), each newest first.
 */
export function tariffTimeline(schedules: TariffSchedule[], today: string) {
  const current = providersOf(schedules).flatMap((p) => scheduleOn(schedules, p.slug, today) ?? [])
  const inForce = new Set(current.map((s) => s.id))
  const upcoming = schedules.filter((s) => s.effectiveFrom > today).sort(byNewest)
  const history = schedules.filter((s) => s.effectiveFrom <= today && !inForce.has(s.id)).sort(byNewest)
  return { current, upcoming, history }
}

export type LookupQuery = { provider: string; category: string; date: string }

const single = (value: string | string[] | undefined) => (typeof value === 'string' ? value : undefined)

/** A real calendar day, as YYYY-MM-DD. */
function isDay(value: string): boolean {
  if (!ISO_DAY.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

/**
 * The lookup's choices from the address, or undefined until the form is sent. Each value must be
 * one the form offers (a known provider and category, a real day), so nothing else reaches the page;
 * the date defaults to today.
 */
export function parseLookup(
  params: Record<string, string | string[] | undefined>,
  known: { providers: TariffProvider[]; categories: CustomerCategory[] },
  today: string,
): LookupQuery | undefined {
  const provider = single(params.provider)
  const category = single(params.category)
  if (!provider || !category) return undefined
  if (!known.providers.some((p) => p.slug === provider)) return undefined
  if (!known.categories.some((c) => c.id === category)) return undefined
  const date = single(params.date)
  return { provider, category, date: date && isDay(date) ? date : today }
}

export type LookupResult = { schedule?: TariffSchedule; rates: TariffRate[] }

/** The schedule in force for the provider on the day, and its rates for the category (one per band). */
export function lookUp(schedules: TariffSchedule[], query: LookupQuery): LookupResult {
  const schedule = scheduleOn(schedules, query.provider, query.date)
  return { schedule, rates: schedule?.rates.filter((rate) => rate.category.id === query.category) ?? [] }
}

const naira = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 4 })
const whole = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 2 })

/** "₦62.33": at least two decimals, and up to four when the approved rate has them. */
export const formatNaira = (amount: number): string => `₦${naira.format(amount)}`
/** "1,234 kWh". */
export const formatKwh = (amount: number): string => `${whole.format(amount)} kWh`
