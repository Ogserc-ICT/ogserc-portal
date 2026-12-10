import type { Metadata } from 'next'

import type { ImageSource } from '@/lib/cms/content'
import { absoluteUrl } from '@/lib/site-url'

// Link previews on WhatsApp, Facebook and X (D-078, D-126). The layout sets the site-wide values and
// the site image (opengraph-image.png). A page with an image of its own uses it instead; Next.js
// merges metadata shallowly, so that page must repeat the site-wide values, which live here.

export const SITE_NAME = 'Ogun State Electricity Regulatory Commission (OGSERC)'
export const TITLE_TEMPLATE = '%s | OGSERC'

export const siteOpenGraph = {
  type: 'website',
  siteName: SITE_NAME,
  locale: 'en_NG',
  // './' resolves to each page's own path without its query string (D-078).
  url: './',
} as const

export type PreviewImage = { image: ImageSource; alt: string }

/**
 * Link-preview metadata for a page with its own image: the image, plus the title and description
 * the preview would otherwise take from the page. With no image, nothing: the page keeps the
 * site image from the layout.
 */
export function socialMetadata(input: {
  title: string
  description: string
  preview?: PreviewImage
}): Pick<Metadata, 'openGraph' | 'twitter'> {
  if (!input.preview) return {}
  const { image, alt } = input.preview
  const title = TITLE_TEMPLATE.replace('%s', input.title)
  const url = absoluteUrl(image.src)
  return {
    openGraph: {
      ...siteOpenGraph,
      title,
      description: input.description,
      images: [{ url, width: image.width, height: image.height, alt }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: input.description,
      images: [{ url, alt }],
    },
  }
}
