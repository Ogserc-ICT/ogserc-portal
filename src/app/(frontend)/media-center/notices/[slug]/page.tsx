import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { FileDownloads, FilePreviews } from '@/components/content/FileDownloads'
import { RichText } from '@/components/content/RichText'
import { PageBand } from '@/components/layout/PageBand'
import { SectionBody } from '@/components/layout/SectionBody'
import { MediaCenterNav } from '@/components/layout/SectionNavs'
import { BankAccounts } from '@/components/notices/BankAccounts'
import { MeetingDetails } from '@/components/notices/MeetingDetails'
import { Badge } from '@/components/ui/Badge'
import { buttonClasses } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Panel } from '@/components/ui/Panel'
import { altOf, categoryLabel, findNotice, imageOf } from '@/lib/cms/content'
import { downloadsOf } from '@/lib/cms/files'
import { formatDate } from '@/lib/format-date'
import { routes } from '@/lib/navigation'
import { safeHref } from '@/lib/safe-href'
import { socialMetadata } from '@/lib/social'
import type { Announcement } from '@/payload-types'

type Props = { params: Promise<{ slug: string }> }

// Published notices with a page of their own only (D-096); any other address is a 404.
async function load(params: Props['params']): Promise<Announcement> {
  const notice = await findNotice((await params).slug)
  if (!notice) notFound()
  return notice
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const notice = await load(params)
  const title = `${categoryLabel(notice.category)}: ${notice.title}`
  const flyer = imageOf(notice.flyers?.[0])
  return {
    title,
    description: notice.summary,
    // A notice's first flyer, such as a meeting poster, makes the clearest preview (D-126).
    ...socialMetadata({
      title,
      description: notice.summary,
      preview: flyer ? { image: flyer, alt: altOf(notice.flyers?.[0]) } : undefined,
    }),
  }
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  )
}

const day = (value: string | null | undefined) => (value ? value.slice(0, 10) : undefined)

/**
 * An announcement's own page (FR-NEWS-03, D-065, D-096): the notice as issued, its payment details
 * if any, then who signed it; beside it the notice's details with its downloads and links, and where
 * questions go. An attached PDF is open above the text on wide screens; on narrower ones the details
 * come first, with buttons to view and download it (D-157).
 */
export default async function NoticePage({ params }: Props) {
  const notice = await load(params)
  const category = categoryLabel(notice.category)
  const issued = day(notice.issuedDate) ?? day(notice.postedDate)!
  const accounts = notice.payment?.accounts ?? []
  const links = (notice.relatedLinks ?? []).flatMap((link) => {
    const href = safeHref(link.link)
    return href ? [{ ...link, href }] : []
  })
  const underRef = notice.issuedUnder?.reference
  const underLabel = notice.issuedUnder?.label
  const underHref = safeHref(notice.issuedUnder?.link)
  const enquiries = notice.enquiries
  const signOff = notice.signOff
  const meeting = notice.meeting
  const files = downloadsOf(notice.attachments)
  const flyers = (notice.flyers ?? []).flatMap((value) => {
    const src = imageOf(value)
    return src ? [{ src, alt: altOf(value) }] : []
  })

  return (
    <>
      <PageBand
        breadcrumbs={[
          { label: 'Media Center' },
          { label: routes.notices.label, href: routes.notices.path },
          { label: notice.title },
        ]}
        eyebrow={category}
        titleId="notice-title"
        title={notice.title}
        long
      >
        <p className="mt-4 max-w-3xl text-body">
          Ogun State Electricity Regulatory Commission (OGSERC)
          {underRef ? (
            <>
              .{underLabel ? ` ${underLabel}` : ''}{' '}
              {underHref ? (
                <Link href={underHref} className="font-semibold underline underline-offset-4">
                  {underRef}
                </Link>
              ) : (
                underRef
              )}
            </>
          ) : null}
        </p>
        <p className="mt-6 inline-flex items-center gap-1.5 text-sm text-body">
          <Icon name="calendar" className="size-4" />
          {notice.issuedAt ? `Issued at ${notice.issuedAt}, ` : 'Issued '}
          <time dateTime={issued}>{formatDate(issued)}</time>
        </p>
      </PageBand>

      <SectionBody nav={<MediaCenterNav currentPath={routes.notices.path} />}>
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_18rem] xl:grid-rows-[auto_1fr]">
          <aside aria-label="About this notice" className="min-w-0 xl:col-start-2">
            <Panel id="notice-details" title="Notice details">
              <dl className="space-y-3 text-sm">
                <DetailRow label="Type">
                  <Badge>{category}</Badge>
                </DetailRow>
                <DetailRow label="Issued">
                  <time dateTime={issued}>{formatDate(issued)}</time>
                </DetailRow>
                {underRef ? <DetailRow label={(underLabel ?? '').replace(/\s*No\.?$/, '') || 'Under'}>{underRef}</DetailRow> : null}
              </dl>
              <FileDownloads files={files} />
              {links.map((link, n) => (
                <Link
                  key={link.id ?? link.href}
                  href={link.href}
                  className={buttonClasses(n === 0 ? 'outline' : 'secondary', n === 0 ? 'mt-6 w-full' : 'mt-3 w-full')}
                >
                  <Icon name={n === 0 ? 'document' : 'arrowRight'} className="size-4" />
                  {link.label}
                </Link>
              ))}
            </Panel>
          </aside>

          <div className="min-w-0 space-y-8 xl:col-start-1 xl:row-span-2 xl:row-start-1">
            <FilePreviews files={files} />
            <article
              aria-labelledby="notice-title"
              className="min-w-0 space-y-10 rounded-3xl rounded-br-md border border-edge bg-surface p-5 text-lg leading-relaxed sm:p-8"
            >
              {meeting?.date ? <MeetingDetails meeting={{ ...meeting, date: meeting.date }} /> : null}

              <RichText data={notice.body} className="space-y-4" />

              {flyers.length > 0 ? (
                <section aria-labelledby="flyers" className="space-y-4">
                  <h2 id="flyers" className="text-xl font-bold text-heading sm:text-2xl">
                    {flyers.length === 1 ? 'Flyer' : 'Flyers'}
                  </h2>
                  <ul className="grid gap-6 sm:grid-cols-2">
                    {flyers.map((flyer) => (
                      <li key={flyer.src.src}>
                        <a href={flyer.src.src} className="group block rounded-md focus-visible:outline-offset-4">
                          <Image
                            src={flyer.src}
                            alt={flyer.alt}
                            sizes="(min-width: 80rem) 26rem, (min-width: 40rem) 45vw, 100vw"
                            className="h-auto w-full rounded-md border border-edge"
                          />
                          <span className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent underline underline-offset-4 group-hover:no-underline">
                            <Icon name="arrowRight" className="size-4" />
                            Open full size
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {accounts.length > 0 ? (
                <section aria-labelledby="payment" className="space-y-4">
                  <h2 id="payment" className="text-xl font-bold text-heading sm:text-2xl">
                    Payment details
                  </h2>
                  {notice.payment?.intro ? <p>{notice.payment.intro}</p> : null}
                  <BankAccounts accounts={accounts} />
                </section>
              ) : null}

              {signOff?.closing || signOff?.signatories ? (
                <footer className="space-y-2 border-t border-divider pt-6">
                  {signOff.closing ? <p>{signOff.closing}</p> : null}
                  {signOff.signatories ? <p className="font-semibold text-heading">{signOff.signatories}</p> : null}
                </footer>
              ) : null}
            </article>
          </div>

          {enquiries?.note || enquiries?.email ? (
            <aside aria-label="Questions about this notice" className="min-w-0 xl:col-start-2">
              <Panel id="notice-questions" title="Questions?">
                {enquiries.note ? <p className="text-sm text-muted">{enquiries.note}</p> : null}
                {enquiries.email ? (
                  <a
                    href={`mailto:${enquiries.email}`}
                    className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent underline underline-offset-4"
                  >
                    <Icon name="mail" className="size-4" />
                    {enquiries.email}
                  </a>
                ) : null}
              </Panel>
            </aside>
          ) : null}
        </div>
      </SectionBody>
    </>
  )
}
