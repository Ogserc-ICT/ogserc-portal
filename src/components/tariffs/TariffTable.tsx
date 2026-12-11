import Link from 'next/link'

import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icon'
import { tableClasses as tc } from '@/components/ui/table'
import { formatDate } from '@/lib/format-date'
import { formatKwh, formatNaira } from '@/lib/tariffs/lookup'
import { TARIFF_BASES, type CustomerCategory, type TariffRate, type TariffSchedule } from '@/lib/tariffs/types'

// The Energy Caps page's tariff tables and schedule details (FR-TAR-01, D-107).

export const categoryName = (category: CustomerCategory) => (category.code ? `${category.name} (${category.code})` : category.name)

const BASIS_LABEL = new Map<string, string>(TARIFF_BASES.map(({ value, label }) => [value, label]))

/** "From 1 July 2026", or "1 January to 30 June 2026" when it has an end date. */
export function effectiveText(schedule: TariffSchedule): string {
  return schedule.effectiveTo
    ? `${formatDate(schedule.effectiveFrom)} to ${formatDate(schedule.effectiveTo)}`
    : `From ${formatDate(schedule.effectiveFrom)}`
}

/**
 * The rates as a table: one row per category and band, with only the columns that have figures.
 * Scrolls sideways on a narrow screen, and can be focused so keyboard users can scroll it too.
 */
export function TariffTable({ rates, label }: { rates: TariffRate[]; label: string }) {
  const hasBand = rates.some((rate) => rate.band)
  const hasFixed = rates.some((rate) => rate.fixedCharge !== undefined)
  const hasCap = rates.some((rate) => rate.energyCapKwh !== undefined)
  const hasNotes = rates.some((rate) => rate.notes)
  const cell = tc.cell
  return (
    <div role="region" aria-label={label} tabIndex={0} className={`overflow-x-auto ${tc.frame}`}>
      <table className={`min-w-[28rem] ${tc.table}`}>
        <thead className={tc.head}>
          <tr>
            <th scope="col" className={tc.headCell}>Customer category</th>
            {hasBand ? <th scope="col" className={tc.headCell}>Band</th> : null}
            <th scope="col" className={`${tc.headCell} text-right`}>Energy charge (per kWh)</th>
            {hasFixed ? <th scope="col" className={`${tc.headCell} text-right`}>Fixed charge (per month)</th> : null}
            {hasCap ? <th scope="col" className={`${tc.headCell} text-right`}>Energy cap, unmetered (per month)</th> : null}
            {hasNotes ? <th scope="col" className={tc.headCell}>Notes</th> : null}
          </tr>
        </thead>
        <tbody>
          {rates.map((rate) => (
            <tr key={`${rate.category.id}|${rate.band ?? ''}`} className={tc.row}>
              <th scope="row" className={`${cell} font-semibold`}>{categoryName(rate.category)}</th>
              {hasBand ? <td className={cell}>{rate.band ?? '–'}</td> : null}
              <td className={`${cell} text-right tabular-nums`}>{formatNaira(rate.energyCharge)}</td>
              {hasFixed ? <td className={`${cell} text-right tabular-nums`}>{rate.fixedCharge === undefined ? '–' : formatNaira(rate.fixedCharge)}</td> : null}
              {hasCap ? <td className={`${cell} text-right tabular-nums`}>{rate.energyCapKwh === undefined ? '–' : formatKwh(rate.energyCapKwh)}</td> : null}
              {hasNotes ? <td className={cell}>{rate.notes ?? ''}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Basis, effective dates, the approving document and notes. */
export function ScheduleFacts({ schedule }: { schedule: TariffSchedule }) {
  return (
    <div className="space-y-2 text-sm">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Badge tone={schedule.basis === 'transitional' ? 'gold' : 'green'}>{BASIS_LABEL.get(schedule.basis) ?? schedule.basis}</Badge>
        <span className="inline-flex items-center gap-1.5 text-muted">
          <Icon name="calendar" className="size-4" />
          {effectiveText(schedule)}
        </span>
      </p>
      {schedule.tariffOrder ? (
        <p>
          <span className="text-muted">Approved by </span>
          <Link href={schedule.tariffOrder.href} className="font-semibold text-accent underline underline-offset-4">
            {schedule.tariffOrder.reference || schedule.tariffOrder.title}
          </Link>
        </p>
      ) : null}
      {schedule.notes ? <p className="text-muted">{schedule.notes}</p> : null}
    </div>
  )
}
