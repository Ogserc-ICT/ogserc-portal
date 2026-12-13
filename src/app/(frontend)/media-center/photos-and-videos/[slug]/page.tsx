import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { VideoPlayer } from '@/components/galleries/VideoPlayer'
import { PageBand } from '@/components/layout/PageBand'
import { SectionBody } from '@/components/layout/SectionBody'
import { MediaCenterNav } from '@/components/layout/SectionNavs'
import { PhotoGallery } from '@/components/news/PhotoGallery'
import { Icon } from '@/components/ui/Icon'
import { formatDate } from '@/lib/format-date'
import { type GalleryPage, findGallery } from '@/lib/galleries/store'
import { hrefFor, routes } from '@/lib/navigation'
import { socialMetadata } from '@/lib/social'

type Props = { params: Promise<{ slug: string }> }

// Published galleries only (D-049); any other address is a 404.
async function load(params: Props['params']): Promise<GalleryPage> {
  const gallery = await findGallery((await params).slug)
  if (!gallery) notFound()
  return gallery
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const gallery = await load(params)
  const [first] = gallery.photos
  return {
    title: gallery.title,
    description: gallery.summary,
    ...socialMetadata({
      title: gallery.title,
      description: gallery.summary,
      preview: first ? { image: first.full, alt: first.alt } : undefined,
    }),
  }
}

/**
 * A gallery's own page (FR-NEWS-04, D-116): its photos, which open in the site's photo viewer
 * (D-069), and its videos, which load only when the visitor presses play.
 */
export default async function GalleryPageView({ params }: Props) {
  const gallery = await load(params)
  return (
    <>
      <PageBand
        breadcrumbs={[{ label: 'Media Center' }, { label: routes.photosAndVideos.label, href: hrefFor(routes.photosAndVideos) }, { label: gallery.title }]}
        eyebrow="Photos & Videos"
        titleId="gallery-title"
        title={gallery.title}
        long
      >
        <p className="mt-4 max-w-3xl text-lg text-body">{gallery.summary}</p>
        <p className="mt-6 inline-flex items-center gap-1.5 text-sm text-body">
          <Icon name="calendar" className="size-4" />
          <time dateTime={gallery.date}>{formatDate(gallery.date)}</time>
        </p>
      </PageBand>

      <SectionBody nav={<MediaCenterNav currentPath={routes.photosAndVideos.path} />}>
        <div className="space-y-12">
          {gallery.photos.length > 0 ? (
            <section aria-labelledby="photos-heading">
              <h2 id="photos-heading" className="text-2xl font-bold text-heading">
                Photos
              </h2>
              <div className="mt-4">
                <PhotoGallery photos={gallery.photos} title={gallery.title} />
              </div>
            </section>
          ) : null}
          {gallery.videos.length > 0 ? (
            <section aria-labelledby="videos-heading">
              <h2 id="videos-heading" className="text-2xl font-bold text-heading">
                Videos
              </h2>
              <ul className="mt-4 grid gap-6 md:grid-cols-2">
                {gallery.videos.map((video, index) => (
                  <li key={`${video.url}-${index}`}>
                    <VideoPlayer video={video} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {gallery.photos.length === 0 && gallery.videos.length === 0 ? (
            <p className="rounded-3xl rounded-br-md border border-edge bg-surface p-5">This gallery has no photos or videos yet.</p>
          ) : null}
        </div>
      </SectionBody>
    </>
  )
}
