// What the site search (Step 10, D-120) knows about one published item: its group, title, summary,
// date, public address and words. Pure, so it can be unit tested, and free of Payload and the
// stores, so collection hooks can use it without loading the site's pages.
//
// Each address here must match the one its page uses (src/lib/*/store.ts and the routes); the unit
// tests check them against the same helpers.

import { safeHref } from '../safe-href'

/** The groups results are shown in (FR-SRCH-02), in the order the search page lists them. */
export const SEARCH_KINDS = [
  { value: 'instrument', label: 'Regulatory instruments' },
  { value: 'tariff', label: 'Tariffs' },
  { value: 'licencee', label: 'Licencees' },
  { value: 'news', label: 'News' },
  { value: 'notice', label: 'Public notices' },
  { value: 'report', label: 'Reports & publications' },
  { value: 'faq', label: 'FAQs' },
  { value: 'tender', label: 'Tenders' },
  { value: 'event', label: 'Events' },
  { value: 'gallery', label: 'Photos & videos' },
  { value: 'page', label: 'Pages' },
] as const

export type SearchKind = (typeof SEARCH_KINDS)[number]['value']

/** The collections whose published items are searchable. */
export const SEARCHABLE_COLLECTIONS = [
  'documents',
  'tariff-schedules',
  'licencees',
  'licence-categories',
  'news',
  'announcements',
  'reports',
  'faqs',
  'tenders',
  'events',
  'galleries',
  'pages',
] as const

export type SearchableCollection = (typeof SEARCHABLE_COLLECTIONS)[number]

export const isSearchable = (slug: string): slug is SearchableCollection => (SEARCHABLE_COLLECTIONS as readonly string[]).includes(slug)

/** The fields that hold document files, whose PDF text is searched with the item (D-122). */
export const FILE_FIELDS: Partial<Record<SearchableCollection, string[]>> = {
  documents: ['file'],
  reports: ['file'],
  news: ['attachments'],
  announcements: ['attachments'],
  events: ['attachments'],
  tenders: ['attachments'],
}

/** The ids of the document files an item uses (ids, or populated files). */
export function fileIdsOf(collection: SearchableCollection, doc: Record<string, unknown>): (number | string)[] {
  const ids = (FILE_FIELDS[collection] ?? []).flatMap((field) => {
    const value = doc[field]
    return (Array.isArray(value) ? value : [value]).map((item) => (item && typeof item === 'object' ? (item as { id?: unknown }).id : item))
  })
  return ids.filter((id): id is number | string => typeof id === 'number' || (typeof id === 'string' && id !== ''))
}

/** One row of the search index. */
export type SearchEntry = {
  /** `<collection>:<id>`, unique. */
  key: string
  kind: SearchKind
  title: string
  summary: string
  /** YYYY-MM-DD, or null when the item has no date of its own. */
  date: string | null
  path: string
  /** Every other word on the item's page, as plain text. */
  body: string
}

/** Longest body kept, in characters: far more than any page, well under Postgres's tsvector limit. */
export const MAX_BODY_CHARS = 200_000

type Doc = Record<string, unknown> & { id: number | string }

// Pages entries are found by address; only these are shown on a page of their own. The others
// (for example the registration notice's intro) are parts of pages already indexed.
const PAGE_ADDRESSES: Record<string, string> = {
  'privacy-policy': '/privacy-policy',
  'terms-of-service': '/terms-of-service',
  'consumer-complaint': '/consumer-complaint',
  'tariff-and-metering': '/resources/tariff-and-metering',
  'consumer-education': '/resources/consumer-education',
  'useful-links': '/resources/useful-links',
  'energy-caps': '/regulatory-instruments/energy-caps',
  'licensing-and-registration': '/mandate/licensing-and-registration',
  'registration-form-selection-guide': '/regulatory-instruments/forms',
}

const str = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')
const day = (value: unknown): string | null => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : null)

/** Every `text` in rich text (paragraphs, headings, lists, and blocks such as tables), space-separated. */
export function richTextWords(value: unknown): string {
  const words: string[] = []
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      node.forEach(walk)
    } else if (node && typeof node === 'object') {
      for (const [key, child] of Object.entries(node)) {
        if (key === 'text' && typeof child === 'string') words.push(child)
        else if (typeof child === 'object') walk(child)
      }
    }
  }
  walk(value)
  return words.join(' ')
}

/** Joins the parts that have words, one per line, and keeps the result within MAX_BODY_CHARS. */
const joinWords = (...parts: unknown[]): string =>
  parts
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean)
    .join('\n')
    .replace(/[ \t]+/g, ' ')
    .slice(0, MAX_BODY_CHARS)

const linkedOrOwn = (doc: Doc, ownPath: string): string | null => {
  const link = str(doc.link)
  return link ? safeHref(link) : ownPath
}

const rowsOf = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter((row) => row && typeof row === 'object') : [])

type Mapped = Omit<SearchEntry, 'key'> | null

const MAPPERS: Record<SearchableCollection, (doc: Doc, slug: string) => Mapped> = {
  documents: (doc, slug) => {
    const category = str(doc.category)
    if (!category) return null
    const base = `/regulatory-instruments/${category}`
    return {
      kind: 'instrument',
      title: str(doc.title),
      summary: str(doc.description),
      date: day(doc.publicationDate),
      // Forms are entries on the Forms page, not pages of their own (D-103).
      path: category === 'forms' ? `${base}#${slug}` : `${base}/${slug}`,
      body: joinWords(doc.reference, doc.typeLabel, doc.fileDescription, richTextWords(doc.body), doc.tags),
    }
  },
  'tariff-schedules': (doc) => ({
    kind: 'tariff',
    title: str(doc.title),
    summary: str(doc.notes),
    date: day(doc.effectiveFrom),
    path: '/regulatory-instruments/energy-caps',
    body: joinWords(...rowsOf(doc.rates).flatMap((rate) => [rate.band, rate.notes])),
  }),
  licencees: (doc, slug) => ({
    kind: 'licencee',
    title: str(doc.title),
    summary: str(doc.serviceArea) || str(doc.location),
    date: null,
    path: `/licences/${slug}`,
    body: joinWords(doc.shortName, doc.location, doc.address, ...rowsOf(doc.authorisations).map((row) => row.number)),
  }),
  'licence-categories': (doc, slug) => ({
    kind: 'page',
    title: str(doc.title),
    summary: richTextWords(doc.description).slice(0, 400),
    date: null,
    path: `/mandate/licensing-and-registration/${slug}`,
    body: joinWords(richTextWords(doc.description), ...rowsOf(doc.requirements).map((row) => row.item), (doc.fees as { text?: unknown } | null | undefined)?.text),
  }),
  news: (doc, slug) => {
    const path = linkedOrOwn(doc, `/media-center/news/${slug}`)
    return path ? { kind: 'news', title: str(doc.title), summary: str(doc.summary), date: day(doc.publishedDate), path, body: joinWords(doc.author, richTextWords(doc.body)) } : null
  },
  announcements: (doc, slug) => {
    const path = linkedOrOwn(doc, `/media-center/notices/${slug}`)
    return path ? { kind: 'notice', title: str(doc.title), summary: str(doc.summary), date: day(doc.postedDate), path, body: joinWords(doc.reference, richTextWords(doc.body)) } : null
  },
  reports: (doc, slug) => ({ kind: 'report', title: str(doc.title), summary: str(doc.summary), date: day(doc.publishedDate), path: `/resources/reports-and-publications/${slug}`, body: joinWords(doc.period) }),
  faqs: (doc) => ({ kind: 'faq', title: str(doc.title), summary: '', date: null, path: `/faqs#faq-${doc.id}`, body: joinWords(str(doc.topic), richTextWords(doc.answer)) }),
  tenders: (doc, slug) => ({ kind: 'tender', title: str(doc.title), summary: str(doc.summary), date: day(doc.publishedDate), path: `/media-center/tenders/${slug}`, body: joinWords(doc.reference, richTextWords(doc.body)) }),
  events: (doc, slug) => ({ kind: 'event', title: str(doc.title), summary: str(doc.summary), date: day(doc.startsAt), path: `/media-center/events/${slug}`, body: joinWords(doc.venue, richTextWords(doc.body)) }),
  galleries: (doc, slug) => ({
    kind: 'gallery',
    title: str(doc.title),
    summary: str(doc.summary),
    date: day(doc.date),
    path: `/media-center/photos-and-videos/${slug}`,
    body: joinWords(...rowsOf(doc.photos).map((row) => row.caption), ...rowsOf(doc.videos).map((row) => row.title)),
  }),
  pages: (doc, slug) => {
    const path = PAGE_ADDRESSES[slug]
    // `lastUpdated` is free text ("1 December 2026"), not a date.
    return path ? { kind: 'page', title: str(doc.title), summary: str(doc.summary), date: null, path, body: joinWords(richTextWords(doc.body)) } : null
  },
}

/**
 * The index row for a published item, or null when it has no public address (a Pages entry no page
 * shows, a link that is not safe to follow, or an item without its address yet). Call it only with
 * the item's published state: drafts never reach the index (D-049). `fileText` is the text of the
 * PDFs it uses.
 */
export function toSearchEntry(collection: SearchableCollection, doc: Doc, fileText = ''): SearchEntry | null {
  const slug = str(doc.slug)
  if (collection !== 'faqs' && collection !== 'tariff-schedules' && !slug) return null
  const mapped = MAPPERS[collection](doc, slug)
  if (!mapped || !mapped.title) return null
  // The text of its PDFs (D-122) after the item's own words, within the same limit.
  return { key: searchKey(collection, doc.id), ...mapped, body: fileText ? joinWords(mapped.body, fileText) : mapped.body }
}

export const searchKey = (collection: string, id: number | string) => `${collection}:${id}`
