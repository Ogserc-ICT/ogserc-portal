import { cache } from 'react'

import { type ImageSource, altOf, cms, imageOf } from '@/lib/cms/content'
import { type Download, downloadOf } from '@/lib/cms/files'
import type { Report } from '@/payload-types'

import type { ReportListing } from './reports'

// Reports from the CMS (D-117), read as a visitor (`overrideAccess: false`, no user), so only
// published ones come back (D-049). A report's address is only compared, never trusted.

const PUBLIC = { overrideAccess: false } as const

export type ReportImage = { full: ImageSource; thumb: ImageSource; alt: string }

export type ReportSummary = ReportListing & {
  id: string
  slug: string
  period: string
  summary: string
  cover?: { image: ImageSource; alt: string }
  download?: Download
}

export type ReportPage = ReportSummary & { images: ReportImage[] }

function imagesOf(values: Report['images']): ReportImage[] {
  return (values ?? []).flatMap((value) => {
    const full = imageOf(value)
    return full ? [{ full, thumb: imageOf(value, 'card') ?? full, alt: altOf(value) }] : []
  })
}

function toSummary(doc: Report): ReportSummary {
  const cover = imageOf(doc.thumbnail, 'card')
  const download = downloadOf(doc.file)
  return {
    id: String(doc.id),
    slug: doc.slug ?? '',
    title: doc.title,
    reportType: doc.reportType,
    period: doc.period,
    publishedDate: (doc.publishedDate ?? '').slice(0, 10),
    summary: doc.summary,
    ...(cover ? { cover: { image: cover, alt: altOf(doc.thumbnail) } } : {}),
    ...(download ? { download } : {}),
  }
}

const toPage = (doc: Report): ReportPage => ({ ...toSummary(doc), images: imagesOf(doc.images) })

/** Every published report, with its cover, file and infographics, newest first. */
export const listReports = cache(async (): Promise<ReportPage[]> => {
  const { docs } = await (await cms()).find({ collection: 'reports', ...PUBLIC, sort: ['-publishedDate', 'title'], limit: 500, depth: 1 })
  return docs.filter((doc) => doc.slug).map(toPage)
})

/** A published report by its address, or null. */
export const findReport = cache(async (slug: string): Promise<ReportPage | null> => {
  const { docs } = await (await cms()).find({ collection: 'reports', ...PUBLIC, where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  return docs[0] ? toPage(docs[0]) : null
})

/** Published reports' addresses and when they changed, for the sitemap. */
export const reportPages = cache(async (): Promise<{ slug: string; updatedAt: string }[]> => {
  const { docs } = await (await cms()).find({ collection: 'reports', ...PUBLIC, limit: 500, depth: 0, select: { slug: true, updatedAt: true } })
  return docs.flatMap((doc) => (doc.slug ? [{ slug: doc.slug, updatedAt: doc.updatedAt }] : []))
})
