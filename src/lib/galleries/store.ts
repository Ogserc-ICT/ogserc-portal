import { cache } from 'react'

import { type NewsPhoto, altOf, cms, imageOf, newsHref, showsWhole } from '@/lib/cms/content'
import type { Gallery, News } from '@/payload-types'

import { PHOTOS_PATH, uniqueBy } from './photos'
import { type GalleryVideo, galleryVideo } from './videos'

// Photo and video galleries from the CMS (FR-NEWS-04, D-116), read as a visitor (`overrideAccess:
// false`, no user), so only published ones come back (D-049). A gallery's address is only compared.

const PUBLIC = { overrideAccess: false } as const

export const galleryHref = (slug: string) => `${PHOTOS_PATH}/${slug}`

export type GalleryPhoto = NewsPhoto

export type GalleryPage = {
  slug: string
  title: string
  date: string
  summary: string
  photos: GalleryPhoto[]
  videos: GalleryVideo[]
}

export type PhotoCategoryOption = { slug: string; title: string }

/** Everything on Photos & Videos: photos and videos newest first, and the categories that have photos. */
export type PhotoLibrary = {
  categories: PhotoCategoryOption[]
  /** The photos of one category (by its slug), or all of them; each picture once. */
  photos: (category?: string) => GalleryPhoto[]
  videos: GalleryVideo[]
}

function photosOf(doc: Gallery): GalleryPhoto[] {
  return (doc.photos ?? []).flatMap((row) => {
    const full = imageOf(row.image)
    if (!full) return []
    const caption = row.caption?.trim()
    return [{ full, thumb: imageOf(row.image, 'card') ?? full, alt: altOf(row.image), ...(showsWhole(row.image) ? { whole: true } : {}), ...(caption ? { caption } : {}) }]
  })
}

const videosOf = (doc: Gallery): GalleryVideo[] => (doc.videos ?? []).flatMap((row) => galleryVideo(row.url, row.title) ?? [])

const toPage = (doc: Gallery): GalleryPage => ({
  slug: doc.slug ?? '',
  title: doc.title,
  date: (doc.date ?? '').slice(0, 10),
  summary: doc.summary,
  photos: photosOf(doc),
  videos: videosOf(doc),
})

/** A news story's own photographs. Flyers and graphics (D-139) are left to the story itself. */
const newsPhotosOf = (doc: News): GalleryPhoto[] =>
  [doc.featuredImage, ...(doc.photos ?? [])].flatMap((value) => {
    const full = imageOf(value)
    return full && !showsWhole(value) ? [{ full, thumb: imageOf(value, 'card') ?? full, alt: altOf(value) }] : []
  })

const idOf = (value: unknown): string => String((value && typeof value === 'object' ? (value as { id?: unknown }).id : value) ?? '')

/**
 * The photos of every published gallery and news story, and the galleries' videos (D-154). A story
 * that only links elsewhere has no photographs of its own. Categories are matched against the
 * published ones, so a draft category's name never shows; its photos are then under All Photos only.
 */
export const photoLibrary = cache(async (): Promise<PhotoLibrary> => {
  const payload = await cms()
  const [categories, galleries, news] = await Promise.all([
    payload.find({ collection: 'photo-categories', ...PUBLIC, sort: ['order', 'title'], limit: 100, depth: 0 }),
    payload.find({
      collection: 'galleries',
      ...PUBLIC,
      sort: ['-date', '-createdAt'],
      limit: 500,
      depth: 1,
      select: { title: true, slug: true, date: true, createdAt: true, category: true, photos: true, videos: true },
    }),
    payload.find({
      collection: 'news',
      ...PUBLIC,
      where: { or: [{ link: { exists: false } }, { link: { equals: '' } }] },
      sort: ['-publishedDate', '-createdAt'],
      limit: 500,
      depth: 1,
      select: { title: true, slug: true, link: true, publishedDate: true, createdAt: true, photoCategory: true, featuredImage: true, photos: true },
    }),
  ])

  const sources = [
    ...(galleries.docs as Gallery[]).map((doc) => ({
      date: doc.date ?? '',
      category: idOf(doc.category),
      photos: photosOf(doc).map((photo) => ({ ...photo, from: { title: doc.title, href: galleryHref(doc.slug ?? '') } })),
    })),
    ...(news.docs as News[]).map((doc) => ({
      date: doc.publishedDate ?? '',
      category: idOf(doc.photoCategory),
      photos: newsPhotosOf(doc).map((photo) => ({ ...photo, from: { title: doc.title, href: newsHref(doc) } })),
    })),
    // Newest day first; on the same day galleries come first (the sort keeps their order).
  ].sort((a, b) => b.date.slice(0, 10).localeCompare(a.date.slice(0, 10)))

  const photosIn = (id?: string) =>
    uniqueBy(
      sources.filter((source) => id === undefined || source.category === id).flatMap((source) => source.photos),
      (photo) => photo.full.src,
    )
  const withPhotos = categories.docs.filter((doc) => doc.slug && photosIn(String(doc.id)).length > 0)
  return {
    categories: withPhotos.map((doc) => ({ slug: doc.slug ?? '', title: doc.title })),
    photos: (slug) => {
      const category = slug === undefined ? undefined : withPhotos.find((doc) => doc.slug === slug)
      return photosIn(category && String(category.id))
    },
    videos: uniqueBy((galleries.docs as Gallery[]).flatMap(videosOf), (video) => video.url),
  }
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
