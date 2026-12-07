// Licence, permit and registration numbers (FR-LIC-03, D-108). Pure, so they can be unit tested.

/**
 * The form a number is compared in: spaces removed and letters in capitals, so
 * "ogserc/reg/2026/f-dis/0001 " matches "OGSERC/REG/2026/F-DIS/0001".
 */
export const numberKey = (value: unknown): string => (typeof value === 'string' ? value.replace(/\s+/g, '').toUpperCase() : '')

/** The keys of a licencee's authorisations, each once. */
export const numberKeys = (rows: unknown): string[] =>
  Array.isArray(rows) ? [...new Set(rows.map((row) => numberKey((row as { number?: unknown })?.number)).filter(Boolean))] : []

/** Why a licencee's own authorisations repeat a number, or true. */
export function repeatedNumber(rows: unknown): true | string {
  if (!Array.isArray(rows)) return true
  const seen = new Set<string>()
  for (const [index, row] of rows.entries()) {
    const key = numberKey((row as { number?: unknown })?.number)
    if (!key) continue
    if (seen.has(key)) return `Authorisation ${index + 1} repeats a number already given above. Give each number once.`
    seen.add(key)
  }
  return true
}

/** "Expiry date" is optional, and never before "issue date". */
export function validateExpiry(expiry: unknown, issued: unknown): true | string {
  if (!expiry || typeof expiry !== 'string' || typeof issued !== 'string' || !issued) return true
  return expiry.slice(0, 10) >= issued.slice(0, 10) ? true : 'The expiry date must be on or after the issue date.'
}
