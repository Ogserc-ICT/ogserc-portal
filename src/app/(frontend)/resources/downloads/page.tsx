import type { Metadata } from 'next'
import Link from 'next/link'

import { StatusBadge } from '@/components/documents/StatusBadge'
import { PageBand } from '@/components/layout/PageBand'
import { SectionBody } from '@/components/layout/SectionBody'
import { ResourcesNav } from '@/components/layout/SectionNavs'
import { buttonClasses } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { type DownloadGroup, type DownloadItem, downloadGroups } from '@/lib/downloads'
import { formatDate } from '@/lib/format-date'
import { routes } from '@/lib/navigation'

const page = routes.downloads

export const metadata: Metadata = {
  title: page.label,
  description:
    'Every document and form published by the Ogun State Electricity Regulatory Commission, by type, to download.',
}

const countLabel = (n: number) => `${n} ${n === 1 ? 'file' : 'files'}`

/** Resources > Downloads (D-067): every file on the site, grouped by document type. */
export default async function DownloadsPage() {
  const groups = await downloadGroups()

  return (
    <>
      <PageBand
        breadcrumbs={[{ label: 'Resources' }, { label: page.label }]}
        eyebrow="Resources"
        titleId="page-title"
        title={page.label}
      >
        <p className="mt-4 max-w-2xl text-lg text-body">
          Every document and form on this site, by type. Each entry also links to its own page.
        </p>
      </PageBand>

      <SectionBody nav={<ResourcesNav currentPath={routes.downloads.path} />}>
        <div className="space-y-10">
          <nav aria-labelledby="download-types" className="min-w-0">
            <h2
              id="download-types"
              className="text-xs font-semibold tracking-widest text-muted uppercase"
            >
              Document types
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {groups.map((group) => (
                <li key={group.id}>
                  <a
                    href={`#${group.id}`}
                    className="flex min-h-11 items-center gap-3 rounded-3xl rounded-br-md border border-edge bg-surface px-4 py-2 text-sm hover:bg-surface-raised"
                  >
                    {group.label}
                    <span aria-hidden="true" className="text-muted">
                      {group.items.length}
                    </span>
                    <span className="sr-only">{` (${countLabel(group.items.length)})`}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {groups.map((group) => (
            <Group key={group.id} group={group} />
          ))}
        </div>
      </SectionBody>
    </>
  )
}

function Group({ group }: { group: DownloadGroup }) {
  return (
    <section id={group.id} aria-labelledby={`${group.id}-heading`} className="scroll-mt-6">
      <h2 id={`${group.id}-heading`} className="text-2xl font-bold text-heading">
        {group.label}
      </h2>
      <p className="mt-1 text-sm text-muted">{countLabel(group.items.length)}</p>
      <ul className="mt-4 divide-y divide-edge rounded-3xl rounded-br-md border border-edge bg-surface">
        {group.items.map((item) => (
          <li key={item.id}>
            <Entry item={item} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function Entry({ item }: { item: DownloadItem }) {
  const isPdf = item.fileSummary.startsWith('PDF')
  return (
    <article
      aria-labelledby={`dl-${item.id}`}
      className="flex flex-col gap-4 p-4 sm:p-5 md:flex-row md:items-center md:justify-between"
    >
      <div className="flex min-w-0 gap-3">
        <span
          aria-hidden="true"
          className="h-fit shrink-0 rounded-md bg-surface-tag px-2 py-1 text-xs font-bold text-heading"
        >
          {isPdf ? 'PDF' : 'DOC'}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-muted">{item.reference}</p>
          <h3 id={`dl-${item.id}`} className="font-semibold text-heading">
            <Link href={item.pageHref} className="underline-offset-4 hover:underline">
              {item.title}
            </Link>
          </h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span>{item.fileSummary}</span>
            {item.date ? <time dateTime={item.date}>{formatDate(item.date)}</time> : null}
            {item.version ? <span>Version {item.version}</span> : null}
            {item.status ? <StatusBadge status={item.status} /> : null}
          </p>
        </div>
      </div>
      <a
        href={item.href}
        download={item.downloadName}
        aria-label={item.downloadLabel}
        className={buttonClasses('secondary', 'shrink-0 self-start md:self-center')}
      >
        <Icon name="download" className="size-4" />
        Download
      </a>
    </article>
  )
}
