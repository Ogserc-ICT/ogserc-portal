import type { Metadata } from 'next'
import Link from 'next/link'

import { VideoPlayer } from '@/components/galleries/VideoPlayer'
import { PageBand } from '@/components/layout/PageBand'
import { SectionBody } from '@/components/layout/SectionBody'
import { MediaCenterNav } from '@/components/layout/SectionNavs'
import { PhotoGallery } from '@/components/news/PhotoGallery'
import { Pagination } from '@/components/ui/Pagination'
import {
  PHOTOS_PER_PAGE,
  PHOTOS_PER_PHONE_PAGE,
  type PhotoView,
  VIDEOS_PER_PAGE,
  pageOf,
  parsePhotoView,
  phoneHref,
  phonePage,
  photosHref,
} from '@/lib/galleries/photos'
import { photoLibrary } from '@/lib/galleries/store'
import { routes } from '@/lib/navigation'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/** The view the address asks for: its heading, and the page of photos or videos to show. */
async function load(searchParams: Props['searchParams']) {
  const library = await photoLibrary()
  const { view, page, part } = parsePhotoView(await searchParams, library.categories)
  const all = view.videos ? [] : library.photos(view.category)
  const photos = pageOf(all, page, PHOTOS_PER_PAGE)
  const phone = pageOf(all, phonePage(page, part), PHOTOS_PER_PHONE_PAGE)
  const videos = pageOf(view.videos ? library.videos : [], page, VIDEOS_PER_PAGE)
  const total = view.videos ? library.videos.length : all.length
  const heading = view.videos
    ? 'Videos'
    : (library.categories.find(({ slug }) => slug === view.category)?.title ?? 'All Photos')
  return { library, view, photos, phone, videos, total, heading, shown: view.videos ? videos : photos }
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { view, heading, shown } = await load(searchParams)
  const label = routes.photosAndVideos.label
  const parts = [
    ...(view.category || view.videos ? [heading] : []),
    label,
    ...(shown.page > 1 ? [`page ${shown.page}`] : []),
  ]
  return {
    title: parts.join(', '),
    description: 'Photos and videos of the Ogun State Electricity Regulatory Commission (OGSERC) at work.',
    alternates: { canonical: photosHref(view, shown.page) },
  }
}

const pill = 'inline-flex min-h-11 items-center rounded-xl border px-4 py-2 text-sm font-semibold'

/** The views as links: All Photos, each category that has photos, and Videos. */
function ViewLinks({ links, current }: { links: { label: string; view: PhotoView }[]; current: string }) {
  return (
    <nav aria-label="Photo categories">
      <ul className="flex flex-wrap gap-2">
        {links.map(({ label, view }) => {
          const href = photosHref(view)
          const isCurrent = href === current
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={isCurrent ? 'page' : undefined}
                className={`${pill} ${isCurrent ? 'border-accent bg-accent text-on-accent' : 'border-edge bg-surface text-heading hover:border-accent hover:bg-surface-raised'}`}
              >
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/**
 * Media Center > Photos & Videos (FR-NEWS-04, D-154): every published photo from the galleries and
 * news stories, newest first, by category and in pages. The view and page are in the address, so each
 * can be shared and works without JavaScript. The server can't know the screen's width, so it sends a
 * page of 20 with two sets of page numbers, and CSS shows phones their 10 and their own (D-155).
 */
export default async function PhotosPage({ searchParams }: Props) {
  const { library, view, photos, phone, videos, total, heading, shown } = await load(searchParams)
  const hasVideos = library.videos.length > 0
  const noun = view.videos ? 'video' : 'photo'
  const links = [
    { label: 'All Photos', view: {} },
    ...library.categories.map(({ slug, title }) => ({ label: title, view: { category: slug } })),
    ...(hasVideos ? [{ label: 'Videos', view: { videos: true } as const }] : []),
  ]

  return (
    <>
      <PageBand breadcrumbs={[{ label: 'Media Center' }, { label: routes.photosAndVideos.label }]} eyebrow="Media Center" titleId="page-title" title={routes.photosAndVideos.label}>
        <p className="mt-4 max-w-2xl text-lg text-body">Photos and videos of OGSERC’s events, visits and work across Ogun State.</p>
      </PageBand>

      <SectionBody nav={<MediaCenterNav currentPath={routes.photosAndVideos.path} />}>
        <div className="space-y-8">
          {links.length > 1 ? <ViewLinks links={links} current={photosHref(view)} /> : null}
          {total > 0 ? (
            <section aria-labelledby="photos-heading">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 id="photos-heading" className="text-2xl font-bold text-heading">
                  {heading}
                </h2>
                <p className="text-sm font-bold text-muted">
                  {total} {total === 1 ? noun : `${noun}s`}
                  {shown.pages > 1 ? <span className={view.videos ? '' : 'max-sm:hidden'}>{`, page ${shown.page} of ${shown.pages}`}</span> : null}
                  {phone.pages > 1 ? <span className="sm:hidden">{`, page ${phone.page} of ${phone.pages}`}</span> : null}
                </p>
              </div>
              <div className="mt-4">
                {view.videos ? (
                  <ul className="grid gap-6 md:grid-cols-2">
                    {videos.items.map((video) => (
                      <li key={video.url}>
                        <VideoPlayer video={video} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <PhotoGallery
                    photos={photos.items}
                    title={heading}
                    library
                    before={(photos.page - 1) * PHOTOS_PER_PAGE}
                    total={total}
                    phonePart={{ start: phone.page % 2 === 0 ? PHOTOS_PER_PHONE_PAGE : 0, size: PHOTOS_PER_PHONE_PAGE }}
                  />
                )}
              </div>
              <div className={`mt-10 ${view.videos ? '' : 'max-sm:hidden'}`}>
                <Pagination page={shown.page} pages={shown.pages} hrefFor={(n) => photosHref(view, n)} label={view.videos ? 'Video pages' : 'Photo pages'} />
              </div>
              <div className="mt-8 sm:hidden">
                <Pagination page={phone.page} pages={phone.pages} hrefFor={(n) => phoneHref(view, n)} label="Photo pages" />
              </div>
            </section>
          ) : (
            <p className="rounded-3xl rounded-br-md border border-edge bg-surface p-5">
              {hasVideos ? 'No photos have been published yet.' : 'No photos or videos have been published yet.'}
            </p>
          )}
        </div>
      </SectionBody>
    </>
  )
}
