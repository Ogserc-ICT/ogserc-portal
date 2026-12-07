// Checks on a tariff schedule as staff save it (FR-TAR-03, D-106). Pure, so they can be unit tested.

type RateRow = { customerCategory?: unknown; band?: unknown }

const idOf = (value: unknown): unknown =>
  value && typeof value === 'object' && 'id' in value ? (value as { id: unknown }).id : value

const bandOf = (value: unknown) => (typeof value === 'string' ? value.trim().toLowerCase() : '')

/**
 * A schedule gives each customer category, and each band within it, one rate: two rows for the
 * same pair would make the lookup's answer ambiguous.
 */
export function validateRates(rows: unknown): true | string {
  if (!Array.isArray(rows) || rows.length === 0) return 'Add at least one rate.'
  const seen = new Set<string>()
  for (const [index, row] of (rows as RateRow[]).entries()) {
    const key = `${String(idOf(row?.customerCategory))}|${bandOf(row?.band)}`
    if (seen.has(key)) return `Rate ${index + 1} repeats a customer category and band already given. Give each pair once.`
    seen.add(key)
  }
  return true
}

/** "Effective to" is optional, and never before "effective from". */
export function validateEffectiveTo(to: unknown, from: unknown): true | string {
  if (!to) return true
  if (typeof to !== 'string' || typeof from !== 'string') return true
  return to.slice(0, 10) >= from.slice(0, 10) ? true : 'The end date must be on or after the start date.'
}
