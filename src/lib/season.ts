import { todayInLagos } from '@/lib/documents/consultation'

// The Christmas hat on the header logo (D-114) shows from 1 December to 6 January, Lagos date, and
// goes away by itself, so nobody has to remember to take it down.

/** Whether today (YYYY-MM-DD) falls in the Christmas season, 1 December to 6 January inclusive. */
export function isChristmasSeason(today: string = todayInLagos()): boolean {
  const monthDay = today.slice(5)
  return monthDay >= '12-01' || monthDay <= '01-06'
}

/** The designer's two strings of lights above the header (D-164). */
export type LightSet = 'christmas' | 'independence'

/**
 * Which lights hang above the header: a set, or null for none. Switched by hand, not by date: the
 * owner says when they go on and off (2027-01-02, D-164).
 */
export const SEASONAL_LIGHTS: LightSet | null = 'christmas'
