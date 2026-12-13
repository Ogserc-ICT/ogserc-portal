import Link from 'next/link'

import { JsonLd } from '@/components/seo/JsonLd'
import { breadcrumbList, type Crumb } from '@/lib/structured-data'

/**
 * FR-WEB-03 breadcrumbs. The last crumb is the current page and is not a link. The same trail goes
 * to search engines as a BreadcrumbList (D-125). The design's small muted trail (D-136); links keep
 * their underline so they stand out from the current page.
 */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const trail: Crumb[] = [{ label: 'Home', href: '/' }, ...items]
  return (
    <>
      <JsonLd data={breadcrumbList(trail)} />
      <nav aria-label="Breadcrumb" className="text-[0.8125rem]">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {trail.map((crumb, i) => {
            const isCurrent = i === trail.length - 1
            return (
              <li key={`${crumb.label}-${i}`} className="flex items-center gap-2">
                {i > 0 ? (
                  <span aria-hidden="true" className="text-muted">
                    /
                  </span>
                ) : null}
                {isCurrent || !crumb.href ? (
                  <span
                    aria-current={isCurrent ? 'page' : undefined}
                    className="text-muted"
                  >
                    {crumb.label}
                  </span>
                ) : (
                  <Link
                    href={crumb.href}
                    className="text-muted underline underline-offset-4 hover:text-accent"
                  >
                    {crumb.label}
                  </Link>
                )}
              </li>
            )
          })}
        </ol>
      </nav>
    </>
  )
}
