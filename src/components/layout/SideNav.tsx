import Link from 'next/link'
import type { ReactNode } from 'react'

const chip =
  'relative flex min-h-11 items-center gap-1.5 rounded-full border px-4 py-2 text-sm lg:min-h-10 lg:rounded-l-xs lg:border-0 lg:border-l-4 lg:pr-4 lg:pl-3 lg:text-[0.9375rem]'
const current =
  'border-gold-500 bg-gold-400 font-bold text-green-900 lg:border-gold-400 lg:bg-surface-raised lg:font-semibold lg:text-heading'
const other =
  'border-edge bg-surface-raised font-semibold text-heading hover:bg-surface-tag lg:border-transparent lg:bg-transparent lg:font-normal lg:text-body lg:hover:bg-surface-raised'

export type SideNavItem = { key: string; href: string; label: string; extra?: ReactNode }

type Props = {
  /** The navigation's name, as a heading (visually hidden unless `showTitle`). */
  title: string
  titleId: string
  items: SideNavItem[]
  currentKey?: string
  /** Show the title above the list, as the design does for licence categories. */
  showTitle?: boolean
}

/**
 * The pages of one section beside its content (D-140, D-142). On phones the design's chips,
 * wrapping onto as many rows as they need, the current one gold; from 1024px a sidebar list whose
 * current item is a raised pill with a gold bar on its left.
 */
export function SideNav({ title, titleId, items, currentKey, showTitle = false }: Props) {
  return (
    <nav aria-labelledby={titleId} className="min-w-0">
      <h2 id={titleId} className={showTitle ? 'mb-3 text-xs font-bold tracking-widest text-kicker uppercase' : 'sr-only'}>
        {title}
      </h2>
      <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
        {items.map((item) => {
          const isCurrent = item.key === currentKey
          return (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={isCurrent ? 'page' : undefined}
                className={`${chip} ${isCurrent ? current : other}`}
              >
                {item.label}
                {item.extra}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
