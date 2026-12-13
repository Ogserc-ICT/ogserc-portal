import Link from 'next/link'

import { categoryCounts } from '@/lib/documents/store'
import { hrefFor, instrumentCategories, routes } from '@/lib/navigation'

const chip =
  'relative flex min-h-11 items-center gap-1.5 rounded-full border px-4 py-2 text-sm lg:min-h-10 lg:rounded-l-xs lg:border-0 lg:border-l-4 lg:pr-4 lg:pl-3 lg:text-[0.9375rem]'
const current =
  'border-gold-500 bg-gold-400 font-bold text-green-900 lg:border-gold-400 lg:bg-surface-raised lg:font-semibold lg:text-heading'
const other =
  'border-edge bg-surface-raised font-semibold text-heading hover:bg-surface-tag lg:border-transparent lg:bg-transparent lg:font-normal lg:text-body lg:hover:bg-surface-raised'

/**
 * The Regulatory Instruments categories beside a document list or page (D-140). On phones the
 * design's chips, wrapping onto as many rows as they need; from 1024px a sidebar list whose current
 * item is a raised pill with a gold bar on its left. "All instruments" comes first, as in the design.
 * Counts show in brackets; screen readers hear them as "(2 documents)".
 */
export async function InstrumentNav({ currentPath }: { currentPath: string }) {
  const counts = await categoryCounts()
  const items = [
    {
      path: routes.regulatoryInstruments.path,
      href: hrefFor(routes.regulatoryInstruments),
      label: 'All instruments',
      count: 0,
    },
    ...instrumentCategories().map((category) => ({
      path: category.path,
      href: category.href,
      label: category.label,
      count: counts.get(category.path) ?? 0,
    })),
  ]
  return (
    <nav aria-labelledby="instrument-types" className="min-w-0">
      <h2 id="instrument-types" className="sr-only">
        Instrument types
      </h2>
      <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
        {items.map((item) => {
          const isCurrent = item.path === currentPath
          return (
            <li key={item.path}>
              <Link
                href={item.href}
                aria-current={isCurrent ? 'page' : undefined}
                className={`${chip} ${isCurrent ? current : other}`}
              >
                {item.label}
                {item.count > 0 ? (
                  <>
                    <span aria-hidden="true">({item.count})</span>
                    <span className="sr-only">{` (${item.count} ${item.count === 1 ? 'document' : 'documents'})`}</span>
                  </>
                ) : null}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
