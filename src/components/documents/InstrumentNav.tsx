import { SideNav } from '@/components/layout/SideNav'
import { categoryCounts } from '@/lib/documents/store'
import { hrefFor, instrumentCategories, routes } from '@/lib/navigation'

/**
 * The Regulatory Instruments categories beside a document list or page (D-140). "All instruments"
 * comes first, as in the design. Counts show in brackets; screen readers hear them as
 * "(2 documents)".
 */
export async function InstrumentNav({ currentPath }: { currentPath: string }) {
  const counts = await categoryCounts()
  const items = [
    { path: routes.regulatoryInstruments.path, href: hrefFor(routes.regulatoryInstruments), label: 'All instruments', count: 0 },
    ...instrumentCategories().map((category) => ({
      path: category.path,
      href: category.href,
      label: category.label,
      count: counts.get(category.path) ?? 0,
    })),
  ]
  return (
    <SideNav
      title="Instrument types"
      titleId="instrument-types"
      currentKey={currentPath}
      items={items.map((item) => ({
        key: item.path,
        href: item.href,
        label: item.label,
        extra:
          item.count > 0 ? (
            <>
              <span aria-hidden="true">({item.count})</span>
              <span className="sr-only">{` (${item.count} ${item.count === 1 ? 'document' : 'documents'})`}</span>
            </>
          ) : null,
      }))}
    />
  )
}
