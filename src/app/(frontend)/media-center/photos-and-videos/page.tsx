import type { Metadata } from 'next'
import Image from 'next/image'

import { PageBand } from '@/components/layout/PageBand'
import { SectionBody } from '@/components/layout/SectionBody'
import { MediaCenterNav } from '@/components/layout/SectionNavs'
import { Card } from '@/components/ui/Card'
import { formatDate } from '@/lib/format-date'
import { type GalleryCard, galleryHref, listGalleries } from '@/lib/galleries/store'
import { routes } from '@/lib/navigation'

export const metadata: Metadata = {
  title: routes.photosAndVideos.label,
  description: 'Photos and videos of the Ogun State Electricity Regulatory Commission (OGSERC) at work.',
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

/** What a gallery holds: "12 photos, 2 videos". */
const contents = (gallery: GalleryCard) =>
  [
    ...(gallery.photoCount > 0 ? [plural(gallery.photoCount, 'photo', 'photos')] : []),
    ...(gallery.videoCount > 0 ? [plural(gallery.videoCount, 'video', 'videos')] : []),
  ].join(', ')

/** Media Center > Photos & Videos (FR-NEWS-04, D-116): every published gallery, newest first. */
export default async function GalleriesPage() {
  const galleries = await listGalleries()
  return (
    <>
      <PageBand breadcrumbs={[{ label: 'Media Center' }, { label: routes.photosAndVideos.label }]} eyebrow="Media Center" titleId="page-title" title={routes.photosAndVideos.label}>
        <p className="mt-4 max-w-2xl text-lg text-body">Photos and videos of OGSERC’s events, visits and work across Ogun State.</p>
      </PageBand>

      <SectionBody nav={<MediaCenterNav currentPath={routes.photosAndVideos.path} />}>
        <div>
          {galleries.length > 0 ? (
            <ul data-reveal-children className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {galleries.map((gallery) => (
                <li key={gallery.id}>
                  <Card
                    title={gallery.title}
                    href={galleryHref(gallery.slug)}
                    headingLevel="h2"
                    media={
                      gallery.cover ? (
                        <Image
                          src={gallery.cover.image}
                          alt={gallery.cover.alt}
                          sizes="(min-width: 64rem) 22rem, (min-width: 40rem) 45vw, 100vw"
                          className="aspect-4/3 w-full object-cover"
                        />
                      ) : null
                    }
                    meta={
                      <>
                        <time dateTime={gallery.date}>{formatDate(gallery.date)}</time>
                        {contents(gallery) ? ` · ${contents(gallery)}` : null}
                      </>
                    }
                  >
                    <p>{gallery.summary}</p>
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-3xl rounded-br-md border border-edge bg-surface p-5">No photos or videos have been published yet.</p>
          )}
        </div>
      </SectionBody>
    </>
  )
}
