import { expect, test } from '@playwright/test'

import type { RegulatoryDocument } from '../../src/lib/documents/types'
import { absoluteUrl } from '../../src/lib/site-url'
import {
  breadcrumbList,
  event,
  newsArticle,
  organisation,
  regulatoryDocument,
  serialiseJsonLd,
} from '../../src/lib/structured-data'

// Structured data for search engines (D-125): built only from CMS values, empty values left out,
// addresses absolute, and safe to place inside a script element.

test('the serialised JSON cannot end its script element early', () => {
  const json = serialiseJsonLd({ name: '</script><script>alert(1)</script>' })
  expect(json).not.toContain('<')
  expect(JSON.parse(json)).toEqual({ name: '</script><script>alert(1)</script>' })
})

test('breadcrumbs skip crumbs without an address and name the current page last', () => {
  const list = breadcrumbList([
    { label: 'Home', href: '/' },
    { label: 'Media Center' },
    { label: 'News & Updates', href: '/media-center/news' },
    { label: 'A story' },
  ])
  expect(list).toEqual({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'News & Updates',
        item: absoluteUrl('/media-center/news'),
      },
      { '@type': 'ListItem', position: 3, name: 'A story' },
    ],
  })
  expect(breadcrumbList([{ label: 'Home', href: '/' }])).toBeUndefined()
})

test('the organisation leaves out contact details the site settings do not hold', () => {
  const empty = organisation({ addressLines: [], phone: '', email: '', socialLinks: [] })
  expect(empty).not.toHaveProperty('address')
  expect(empty).not.toHaveProperty('telephone')
  expect(empty).not.toHaveProperty('sameAs')
  expect(empty).toMatchObject({
    '@type': 'GovernmentOrganization',
    alternateName: 'OGSERC',
    url: absoluteUrl('/'),
  })

  const full = organisation({
    addressLines: ['[Sample line 1]', '[Sample line 2]'],
    phone: '[Sample phone]',
    email: 'sample@example.org',
    socialLinks: [{ href: 'https://example.org/ogserc' }],
  })
  expect(full).toMatchObject({
    address: {
      '@type': 'PostalAddress',
      streetAddress: '[Sample line 1], [Sample line 2]',
      addressCountry: 'NG',
    },
    telephone: '[Sample phone]',
    email: 'sample@example.org',
    sameAs: ['https://example.org/ogserc'],
  })
})

test('a news story names its image and dates, with the Commission as publisher', () => {
  const article = newsArticle({
    title: '[Sample story]',
    summary: '[Sample summary]',
    path: '/media-center/news/sample',
    publishedDate: '2026-12-01T00:00:00.000Z',
    imagePaths: ['/api/media/file/sample.jpg'],
  })
  expect(article).toMatchObject({
    '@type': 'NewsArticle',
    headline: '[Sample story]',
    url: absoluteUrl('/media-center/news/sample'),
    image: [absoluteUrl('/api/media/file/sample.jpg')],
    datePublished: '2026-12-01T00:00:00.000Z',
    publisher: { '@type': 'GovernmentOrganization' },
  })
  expect(article).not.toHaveProperty('dateModified')
})

test('an event without an end time has no endDate', () => {
  const data = event({
    title: '[Sample event]',
    summary: '[Sample summary]',
    path: '/media-center/events/sample',
    startsAt: '2027-01-15T09:00:00.000Z',
    endsAt: null,
    venue: '[Sample venue]',
  })
  expect(data).toMatchObject({
    '@type': 'Event',
    startDate: '2027-01-15T09:00:00.000Z',
    location: { '@type': 'Place', name: '[Sample venue]', address: '[Sample venue]' },
  })
  expect(data).not.toHaveProperty('endDate')
})

test('a document carries its status, reference and file', () => {
  const doc = {
    slug: 'sample',
    title: '[Sample order]',
    categoryPath: '/regulatory-instruments/orders-and-directives',
    typeLabel: 'Order',
    reference: 'OGSERC/SAMPLE/001',
    publicationDate: '2026-11-01',
    description: '[Sample description]',
    status: 'superseded',
    file: {
      href: '/api/document-files/file/sample.pdf',
      kind: 'PDF',
      downloadName: 'sample.pdf',
      sizeBytes: 1,
      description: '',
    },
    replaces: [],
    related: [],
    tags: [],
  } satisfies RegulatoryDocument
  expect(
    regulatoryDocument(doc, '/regulatory-instruments/orders-and-directives/sample'),
  ).toMatchObject({
    '@type': 'DigitalDocument',
    identifier: 'OGSERC/SAMPLE/001',
    creativeWorkStatus: 'Superseded',
    datePublished: '2026-11-01',
    encoding: {
      contentUrl: absoluteUrl('/api/document-files/file/sample.pdf'),
      encodingFormat: 'application/pdf',
    },
  })
})
