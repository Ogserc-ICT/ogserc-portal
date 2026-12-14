import Link from 'next/link'

import { ArrowDisc } from '@/components/home/ArrowDisc'
import { Badge } from '@/components/ui/Badge'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { byNewestFirst, formatDate } from '@/lib/format-date'
import { hrefFor, routes } from '@/lib/navigation'
import type { Notice } from '@/lib/cms/content'

/**
 * FR-WEB-04: notices on the homepage, newest first, in the design's rows (D-138): date, category,
 * title and a gold arrow, the newest on a tinted background. Cards on phones. The title is the
 * row's only link; its hit area covers the row.
 */
export function PublicNotices({ items }: { items: Notice[] }) {
  return (
    <section data-reveal aria-labelledby="public-notices-heading" className="py-10 lg:py-12">
      <Container>
        <SectionHeading
          id="public-notices-heading"
          title="Public notices"
          size="display"
          action={{ label: 'View all notices', href: hrefFor(routes.notices) }}
        />
        <ul className="flex flex-col gap-3 lg:gap-0">
          {byNewestFirst(items).map((notice, i) => (
            <li
              key={notice.id}
              className={`group relative flex flex-col gap-3 rounded-3xl rounded-br-md border p-5 transition-colors lg:flex-row lg:items-center lg:gap-0 lg:rounded-[1.25rem] lg:border-0 lg:px-6 lg:py-5 lg:hover:bg-surface-raised lg:[&+&]:rounded-t-none lg:[&+&]:border-t lg:[&+&]:border-divider ${
                i === 0 ? 'border-edge bg-surface-raised' : 'border-edge bg-surface lg:bg-transparent'
              }`}
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 lg:contents">
                <time dateTime={notice.date} className="shrink-0 text-sm font-medium text-muted lg:w-50 lg:text-[0.9375rem]">
                  {formatDate(notice.date)}
                </time>
                <div className="shrink-0 lg:w-46">
                  <Badge>{notice.category}</Badge>
                </div>
              </div>
              <div className="flex items-end justify-between gap-4 lg:flex-1 lg:items-center">
                <h3 className="min-w-0 text-[1.0625rem] leading-snug font-bold text-heading lg:max-w-[41.25rem] lg:text-lg lg:leading-[1.625rem]">
                  <Link
                    href={notice.href}
                    className="underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline"
                  >
                    {notice.title}
                  </Link>
                </h3>
                <ArrowDisc className="max-sm:hidden" />
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
