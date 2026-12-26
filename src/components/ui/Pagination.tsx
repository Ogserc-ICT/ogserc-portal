import Link from 'next/link'

import { Icon } from '@/components/ui/Icon'
import { pageNumbers } from '@/lib/galleries/photos'

const box = 'inline-flex size-11 items-center justify-center rounded-xl border text-sm font-semibold'
const link = `${box} border-edge bg-surface text-heading hover:border-accent hover:bg-surface-raised`

/** Page numbers with previous and next, as links (D-154). Nothing shows for a single page. */
export function Pagination({ page, pages, hrefFor, label }: { page: number; pages: number; hrefFor: (page: number) => string; label: string }) {
  if (pages < 2) return null
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap items-center justify-center gap-1.5">
        {page > 1 ? (
          <li>
            <Link href={hrefFor(page - 1)} rel="prev" aria-label="Previous page" className={link}>
              <Icon name="arrowRight" className="size-4 rotate-180" />
            </Link>
          </li>
        ) : null}
        {pageNumbers(page, pages).map((n, i) => (
          <li key={n ?? `gap-${i}`}>
            {n === null ? (
              <span aria-hidden="true" className="inline-flex w-5 justify-center text-muted">
                …
              </span>
            ) : n === page ? (
              <Link href={hrefFor(n)} aria-current="page" aria-label={`Page ${n}`} className={`${box} border-accent bg-accent text-on-accent`}>
                {n}
              </Link>
            ) : (
              <Link href={hrefFor(n)} aria-label={`Page ${n}`} className={link}>
                {n}
              </Link>
            )}
          </li>
        ))}
        {page < pages ? (
          <li>
            <Link href={hrefFor(page + 1)} rel="next" aria-label="Next page" className={link}>
              <Icon name="arrowRight" className="size-4" />
            </Link>
          </li>
        ) : null}
      </ul>
    </nav>
  )
}
