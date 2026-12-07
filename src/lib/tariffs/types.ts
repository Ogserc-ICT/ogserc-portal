// Tariffs as the Energy Caps page shows them (FR-TAR-01, FR-TAR-02, D-106, D-107), read from the
// tariff-schedules, licencees and customer-categories collections (src/lib/tariffs/store.ts).

export const TARIFF_BASES = [
  // Order OGSERC/ORD/2026/002 keeps each licensee's existing tariffs until OGSERC's own tariff order.
  { value: 'transitional', label: 'Transitional tariff' },
  { value: 'tariff-order', label: 'OGSERC tariff order' },
] as const

export type TariffBasis = (typeof TARIFF_BASES)[number]['value']

export type TariffProvider = { slug: string; name: string; shortName?: string }

export type CustomerCategory = { id: string; name: string; code?: string; description?: string }

export type TariffRate = {
  category: CustomerCategory
  band?: string
  /** ₦ per kWh. */
  energyCharge: number
  /** ₦ per month. */
  fixedCharge?: number
  /** kWh per month an unmetered customer may be billed for. */
  energyCapKwh?: number
  notes?: string
}

export type TariffSchedule = {
  id: string
  title: string
  provider: TariffProvider
  basis: TariffBasis
  /** The document that approves the rates, if it is published. */
  tariffOrder?: { title: string; reference: string; href: string }
  /** YYYY-MM-DD. */
  effectiveFrom: string
  effectiveTo?: string
  rates: TariffRate[]
  notes?: string
}
