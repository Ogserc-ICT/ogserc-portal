import { cache } from 'react'

import { type ImageSource, altOf, cms, imageOf } from '@/lib/cms/content'
import type { Gallery } from '@/payload-types'

import { type GalleryVideo, galleryVideo } from './videos'

// Photo and video galleries from the CMS (FR-NEWS-04, D-116), read as a visitor (`overrideAccess:
// false`, no user), so only published ones come back (D-049). A gallery's address is only compared.

const PUBLIC = { overrideAccess: false } as const

export const GALLERIES_PATH = '/media-center/photos-and-videos'
export const galleryHref = (slug: string) => `${GALLERIES_PATH}/${slug}`

export type GalleryPhoto = { full: ImageSource; thumb: ImageSource; alt: string; caption?: string }

export type GalleryCard = {
  id: string
  slug: string
  title: string
  date: string
  summary: string
  cover?: { image: ImageSource; alt: string }
  photoCount: number
  videoCount: number
}

export type GalleryPage = GalleryCard & { photos: GalleryPhoto[]; videos: GalleryVideo[] }

function photosOf(doc: Gallery): GalleryPhoto[] {
  return (doc.photos ?? []).flatMap((row) => {
    const full = imageOf(row.image)
    if (!full) return []
    const caption = row.caption?.trim()
    return [{ full, thumb: imageOf(row.image, 'card') ?? full, alt: altOf(row.image), ...(caption ? { caption } : {}) }]
  })
}

const videosOf = (doc: Gallery): GalleryVideo[] => (doc.videos ?? []).flatMap((row) => galleryVideo(row.url, row.title) ?? [])

function toCard(doc: Gallery, photos: GalleryPhoto[], videos: GalleryVideo[]): GalleryCard {
  const cover = photos[0] ? { image: photos[0].thumb, alt: photos[0].alt } : undefined
  return {
    id: String(doc.id),
    slug: doc.slug ?? '',
    title: doc.title,
    date: (doc.date ?? '').slice(0, 10),
    summary: doc.summary,
    ...(cover ? { cover } : {}),
    photoCount: photos.length,
    videoCount: videos.length,
  }
}

function toPage(doc: Gallery): GalleryPage {
  const photos = photosOf(doc)
  const videos = videosOf(doc)
  return { ...toCard(doc, photos, videos), photos, videos }
}

/** Every published gallery, newest first. */
export const listGalleries = cache(async (): Promise<GalleryCard[]> => {
  const { docs } = await (await cms()).find({ collection: 'galleries', ...PUBLIC, sort: ['-date', '-createdAt'], limit: 500, depth: 1 })
  return docs.filter((doc) => doc.slug).map((doc) => toCard(doc, photosOf(doc), videosOf(doc)))
})

/** A published gallery by its address, or null. */
export const findGallery = cache(async (slug: string): Promise<GalleryPage | null> => {
  const { docs } = await (await cms()).find({ collection: 'galleries', ...PUBLIC, where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  return docs[0] ? toPage(docs[0]) : null
})

/** Published galleries' addresses and when they changed, for the sitemap. */
export const galleryPages = cache(async (): Promise<{ slug: string; updatedAt: string }[]> => {
  const { docs } = await (await cms()).find({ collection: 'galleries', ...PUBLIC, limit: 500, depth: 0, select: { slug: true, updatedAt: true } })
  return docs.flatMap((doc) => (doc.slug ? [{ slug: doc.slug, updatedAt: doc.updatedAt }] : []))
})
