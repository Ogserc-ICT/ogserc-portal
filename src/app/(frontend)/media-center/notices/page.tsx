import type { Metadata } from 'next'
import Link from 'next/link'

import { PageBand } from '@/components/layout/PageBand'
import { SectionBody } from '@/components/layout/SectionBody'
import { MediaCenterNav } from '@/components/layout/SectionNavs'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icon'
import { byNewestFirst, formatDate } from '@/lib/format-date'
import { routes } from '@/lib/navigation'
import { listNotices } from '@/lib/cms/content'

const page = routes.notices

export const metadata: Metadata = {
  title: page.label,
  description: 'Public notices issued by the Ogun State Electricity Regulatory Commission.',
}

/**
 * Media Center > Public Notices (D-065, D-096): every published announcement, newest first, each
 * linking to its own page or to the page it is about. Filters arrive with step 9.
 */
export default async function NoticesPage() {
  const items = byNewestFirst(await listNotices())

  return (
    <>
      <PageBand
        breadcrumbs={[{ label: 'Media Center' }, { label: page.label }]}
        eyebrow="Media Center"
        titleId="page-title"
        title={page.label}
      >
        <p className="mt-4 max-w-2xl text-lg text-body">
          Notices issued by OGSERC to operators, consumers and the public.
        </p>
      </PageBand>

      <SectionBody nav={<MediaCenterNav currentPath={routes.notices.path} />}>
        <div>
          <ul data-reveal-children className="space-y-4">
            {items.map((notice) => (
              <li
                key={notice.id}
                className="relative rounded-3xl rounded-br-md border border-edge bg-surface p-5 hover:border-accent sm:p-6"
              >
                <p className="flex flex-wrap items-center gap-3 text-sm text-muted">
                  <Badge>{notice.category}</Badge>
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="calendar" className="size-4" />
                    {notice.issuedDate ? 'Issued' : 'Posted'}{' '}
                    <time dateTime={notice.issuedDate ?? notice.date}>{formatDate(notice.issuedDate ?? notice.date)}</time>
                  </span>
                </p>
                <h2 className="mt-3 text-xl font-bold text-heading">
                  <Link
                    href={notice.href}
                    className="underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline"
                  >
                    {notice.title}
                  </Link>
                </h2>
                {notice.summary !== notice.title ? <p className="mt-2 text-muted">{notice.summary}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      </SectionBody>
    </>
  )
}
