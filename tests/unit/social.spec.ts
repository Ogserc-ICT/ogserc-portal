import { expect, test } from '@playwright/test'

import { absoluteUrl } from '../../src/lib/site-url'
import { SITE_NAME, socialMetadata } from '../../src/lib/social'

// Link previews (D-126): a page with its own image uses it and keeps the site-wide values, because
// Next.js replaces the layout's whole openGraph object; a page without one keeps the site image.

const image = { src: '/api/media/file/sample.jpg', width: 1200, height: 800 }

test('a page without its own image changes nothing, so the site image stays', () => {
  expect(socialMetadata({ title: '[Sample]', description: '[Sample]' })).toEqual({})
})

test('a page with its own image uses it, with the site name, title format and absolute address', () => {
  const meta = socialMetadata({
    title: '[Sample story]',
    description: '[Sample summary]',
    preview: { image, alt: '[Sample alt]' },
  })
  expect(meta.openGraph).toMatchObject({
    siteName: SITE_NAME,
    locale: 'en_NG',
    url: './',
    title: '[Sample story] | OGSERC',
    description: '[Sample summary]',
    images: [
      {
        url: absoluteUrl('/api/media/file/sample.jpg'),
        width: 1200,
        height: 800,
        alt: '[Sample alt]',
      },
    ],
  })
  expect(meta.twitter).toMatchObject({
    card: 'summary_large_image',
    title: '[Sample story] | OGSERC',
    images: [{ url: absoluteUrl('/api/media/file/sample.jpg') }],
  })
})
