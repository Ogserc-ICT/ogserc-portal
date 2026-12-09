import { expect, test } from '@playwright/test'

import { eventHref } from '../../src/lib/events/events'
import { faqHref } from '../../src/lib/faqs/faqs'
import { licenceeHref, licensingHref } from '../../src/lib/licences/register'
import { routes } from '../../src/lib/navigation'
import { reportHref } from '../../src/lib/reports/reports'
import { MAX_BODY_CHARS, SEARCHABLE_COLLECTIONS, SEARCH_KINDS, richTextWords, toSearchEntry } from '../../src/lib/search/entries'
import { tenderHref } from '../../src/lib/tenders/tenders'

// What the search index (D-120) stores for each kind of published item: the page's own address, and
// its words as plain text. Placeholder values only.

const text = (...paragraphs: string[]) => ({
  root: { type: 'root', children: paragraphs.map((words) => ({ type: 'paragraph', children: [{ type: 'text', text: words }] })) },
})

test('rich text becomes its words, blocks included, in order', () => {
  const value = {
    root: {
      children: [
        { type: 'heading', tag: 'h2', children: [{ type: 'text', text: 'Metering' }] },
        { type: 'paragraph', children: [{ type: 'text', text: 'Prepaid' }, { type: 'link', children: [{ type: 'text', text: 'meters' }] }] },
        { type: 'block', fields: { rows: [{ cells: [{ text: 'Band A' }] }] } },
      ],
    },
  }
  expect(richTextWords(value)).toBe('Metering Prepaid meters Band A')
  expect(richTextWords(null)).toBe('')
})

test('every searchable collection maps, with the address its page uses', () => {
  const cases: [(typeof SEARCHABLE_COLLECTIONS)[number], Record<string, unknown>, string][] = [
    ['documents', { category: 'rules-and-regulations', description: '[Test] d' }, '/regulatory-instruments/rules-and-regulations/item'],
    ['documents', { category: 'forms', description: '[Test] d' }, `${routes.forms.path}#item`],
    ['tariff-schedules', { slug: undefined }, routes.energyCaps.path],
    ['licencees', {}, licenceeHref('item')],
    ['licence-categories', {}, licensingHref('item')],
    ['news', { summary: '[Test] s' }, `${routes.news.path}/item`],
    ['announcements', { summary: '[Test] s' }, `${routes.notices.path}/item`],
    ['reports', { summary: '[Test] s' }, reportHref('item')],
    ['faqs', { slug: undefined }, faqHref('7')],
    ['tenders', { summary: '[Test] s' }, tenderHref('item')],
    ['events', { summary: '[Test] s' }, eventHref('item')],
    ['galleries', { summary: '[Test] s' }, '/media-center/photos-and-videos/item'],
    ['pages', { slug: 'privacy-policy' }, '/privacy-policy'],
  ]
  for (const [collection, fields, path] of cases) {
    const entry = toSearchEntry(collection, { id: 7, title: '[Test] title', slug: 'item', ...fields })
    expect(entry?.path, collection).toBe(path)
    expect(entry?.key, collection).toBe(`${collection}:7`)
    expect(SEARCH_KINDS.map((kind) => kind.value), collection).toContain(entry?.kind)
  }
  expect(new Set(cases.map(([collection]) => collection))).toEqual(new Set(SEARCHABLE_COLLECTIONS))
})

test('the words come from the fields shown on the page', () => {
  const news = toSearchEntry('news', { id: 1, title: '[Test] story', slug: 's', summary: '[Test] summary', publishedDate: '2026-12-01T00:00:00.000Z', author: 'Desk', body: text('First words.', 'Second words.') })
  expect(news).toMatchObject({ kind: 'news', summary: '[Test] summary', date: '2026-12-01' })
  expect(news?.body).toBe('Desk\nFirst words. Second words.')
  const faq = toSearchEntry('faqs', { id: 3, title: '[Test] question', topic: 'Metering', answer: text('[Test] answer') })
  expect(faq?.body).toBe('Metering\n[Test] answer')
  const document = toSearchEntry('documents', { id: 2, title: '[Test] regulation', slug: 'r', category: 'rules-and-regulations', reference: 'OGSERC/REG/1', description: '[Test] about', body: text('[Test] full text'), tags: 'meters' })
  expect(document?.summary).toBe('[Test] about')
  expect(document?.body).toContain('OGSERC/REG/1')
  expect(document?.body).toContain('[Test] full text')
})

test('news and notices that link elsewhere use the link, only if it is safe', () => {
  expect(toSearchEntry('news', { id: 1, title: '[Test] t', slug: 's', link: '/media-center/notices/n' })?.path).toBe('/media-center/notices/n')
  expect(toSearchEntry('news', { id: 1, title: '[Test] t', slug: 's', link: 'https://example.com/x' })?.path).toBe('https://example.com/x')
  expect(toSearchEntry('announcements', { id: 1, title: '[Test] t', slug: 's', link: 'javascript:alert(1)' })).toBeNull()
})

test('items without a public address are left out', () => {
  expect(toSearchEntry('pages', { id: 1, title: '[Test] t', slug: 'commencement-of-operations-and-mandatory-registration' })).toBeNull()
  expect(toSearchEntry('news', { id: 1, title: '[Test] t' })).toBeNull()
  expect(toSearchEntry('documents', { id: 1, title: '[Test] t', slug: 's' })).toBeNull()
  expect(toSearchEntry('faqs', { id: 1, title: '' })).toBeNull()
})

test('very long text is cut to the limit', () => {
  const entry = toSearchEntry('pages', { id: 1, title: '[Test] t', slug: 'useful-links', body: text('word '.repeat(MAX_BODY_CHARS)) })
  expect(entry?.body.length).toBe(MAX_BODY_CHARS)
})
