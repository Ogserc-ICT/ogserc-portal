import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'

import { type APIRequestContext, expect, test } from '@playwright/test'

import type { ProbeResult } from '../support/search-index-probe'
import { createStaff, loadAdminAccount, signIn, visitorAddress } from './support/auth'
import { runTestDbScript } from './support/db-script'

// The search index (D-120) over HTTP on the running server: only what visitors can see is ever
// indexed (D-049). A draft has no row; a newer draft of a published item leaves the published words;
// unpublishing or deleting removes the row; the full-text column finds the words; the rebuild task
// restores missing rows and removes rows whose item is gone. The index is read with a test-only
// script, because nobody can read it through Payload. The text of uploaded PDFs (D-122) is searched
// with the items that use them, and only staff see it.

let admin: APIRequestContext
let publisher: APIRequestContext

const unique = () => randomBytes(4).toString('hex')
const text = (words: string) => ({
  root: { type: 'root', version: 1, direction: null, format: '', indent: 0, children: [{ type: 'paragraph', version: 1, children: [{ type: 'text', version: 1, text: words }] }] },
})

// The probe reads uploaded files from the same test uploads folder as the test server.
const probe = async (mode: 'read' | 'rebuild' | 'extract', args: string[]) =>
  (await runTestDbScript('tests/support/search-index-probe.ts', [mode, ...args], { MEDIA_DIR: process.env.E2E_MEDIA_DIR ?? '' })) as ProbeResult

test.beforeAll(async ({ baseURL }) => {
  test.setTimeout(120_000)
  admin = await signIn(baseURL!, await loadAdminAccount())
  publisher = await signIn(baseURL!, await createStaff(admin, 'search-publisher', ['publisher']))
})

test.afterAll(async () => {
  await Promise.all([admin, publisher].map((context) => context?.dispose()))
})

const createNews = async (title: string, words: string, state: 'published' | 'draft') => {
  const response = await publisher.post(`/api/news?depth=0${state === 'draft' ? '&draft=true' : ''}`, {
    data: { title, publishedDate: '2026-12-01T00:00:00.000Z', summary: '[Test] summary', body: text(words), _status: state },
  })
  expect(response.status(), await response.text()).toBe(201)
  return (await response.json()).doc as { id: number; slug: string }
}

test('only published words are indexed, and the full-text column finds them', async () => {
  test.setTimeout(300_000)
  const marker = `zq${unique()}`
  const published = await createNews(`[Test] indexed story ${unique()}`, `[Test] ${marker} meters`, 'published')
  const draft = await createNews(`[Test] draft story ${unique()}`, `[Test] ${marker} draft`, 'draft')
  const faq = await publisher.post('/api/faqs?depth=0', { data: { title: `[Test] question ${unique()}`, answer: text(`[Test] ${marker} answer`), topic: '[Test] topic', _status: 'published' } })
  expect(faq.status(), await faq.text()).toBe(201)
  const faqId = (await faq.json()).doc.id as number
  // A newer draft of the published story: its words must not reach the index.
  const secret = `zs${unique()}`
  const edit = await publisher.patch(`/api/news/${published.id}?depth=0&draft=true`, { data: { body: text(`[Test] ${secret}`), _status: 'draft' } })
  expect(edit.status(), await edit.text()).toBe(200)

  const keys = [`news:${published.id}`, `news:${draft.id}`, `faqs:${faqId}`]
  try {
    const found = await probe('read', [marker, ...keys])
    expect(found.rows[`news:${published.id}`]).toMatchObject({ kind: 'news', path: `/media-center/news/${published.slug}`, date: '2026-12-01', summary: '[Test] summary' })
    expect(found.rows[`news:${published.id}`]?.body).toContain(marker)
    expect(found.rows[`news:${published.id}`]?.body).not.toContain(secret)
    expect(found.rows[`news:${draft.id}`]).toBeNull()
    expect(found.rows[`faqs:${faqId}`]).toMatchObject({ kind: 'faq', path: `/faqs#faq-${faqId}` })
    expect(new Set(found.matches)).toEqual(new Set([`news:${published.id}`, `faqs:${faqId}`]))
    // Word stems: "meter" finds "meters".
    expect((await probe('read', [`${marker} meter`, ...keys])).matches).toEqual([`news:${published.id}`])
    expect((await probe('read', [secret, ...keys])).matches).toEqual([])

    // Publishing the newer draft brings its words in.
    const publish = await publisher.patch(`/api/news/${published.id}?depth=0`, { data: { _status: 'published' } })
    expect(publish.status(), await publish.text()).toBe(200)
    expect((await probe('read', [secret, ...keys])).matches).toEqual([`news:${published.id}`])

    // Unpublishing and deleting remove rows.
    const unpublish = await publisher.patch(`/api/news/${published.id}?depth=0`, { data: { _status: 'draft' } })
    expect(unpublish.status(), await unpublish.text()).toBe(200)
    expect((await admin.delete(`/api/faqs/${faqId}`)).status()).toBe(200)
    const after = await probe('read', [marker, ...keys])
    expect(after.rows[`news:${published.id}`]).toBeNull()
    expect(after.rows[`faqs:${faqId}`]).toBeNull()
  } finally {
    for (const id of [published.id, draft.id]) await admin.delete(`/api/news/${id}`)
    await admin.delete(`/api/faqs/${faqId}`)
  }
})

test('the rebuild task restores missing rows, removes stale ones and skips drafts', async () => {
  test.setTimeout(300_000)
  // More than Payload's default page of 10, run as the live server runs jobs (over REST): every
  // published item comes back, not only the newest 10 (D-123).
  const published = []
  for (let i = 0; i < 11; i++) published.push(await createNews(`[Test] rebuilt story ${i} ${unique()}`, '[Test] rebuilt words', 'published'))
  const draft = await createNews(`[Test] rebuild draft ${unique()}`, '[Test] draft words', 'draft')
  try {
    const result = await probe('rebuild', [...published.map((item) => `news:${item.id}`), `news:${draft.id}`])
    expect(result.jobSucceeded).toBe(true)
    expect(result.staleRemoved).toBe(true)
    for (const item of published) expect(result.rows[`news:${item.id}`]).toMatchObject({ kind: 'news', path: `/media-center/news/${item.slug}` })
    expect(result.rows[`news:${draft.id}`]).toBeNull()
  } finally {
    for (const item of [...published, draft]) await admin.delete(`/api/news/${item.id}`)
  }
})

test('the search page shows published items only: never a draft, never a newer draft’s words (D-049, D-121)', async ({ request }) => {
  test.setTimeout(300_000)
  const marker = `zq${unique()}`
  const published = await createNews(`[Test] searchable story ${unique()}`, `[Test] ${marker} published words`, 'published')
  const draft = await createNews(`[Test] unpublished story ${unique()}`, `[Test] ${marker} draft words`, 'draft')
  const secret = `zs${unique()}`
  const edit = await publisher.patch(`/api/news/${published.id}?depth=0&draft=true`, { data: { title: `[Test] retitled ${secret}`, body: text(`[Test] ${secret}`), _status: 'draft' } })
  expect(edit.status(), await edit.text()).toBe(200)
  const search = async (q: string) => (await request.get(`/search?q=${q}`, { headers: visitorAddress() })).text()
  try {
    const found = await search(marker)
    expect(found).toContain(`/media-center/news/${published.slug}`)
    expect(found).not.toContain(`/media-center/news/${draft.slug}`)
    expect(found).not.toContain('[Test] unpublished story')
    const hidden = await search(secret)
    expect(hidden).toContain('No results for')
    expect(hidden).not.toContain(`/media-center/news/${published.slug}`)
  } finally {
    for (const id of [published.id, draft.id]) await admin.delete(`/api/news/${id}`)
  }
})

test('nobody can read or write the index through the API', async ({ request }) => {
  for (const context of [request, publisher, admin]) {
    expect([403, 404]).toContain((await context.get('/api/search-index')).status())
    expect([403, 404]).toContain((await context.post('/api/search-index', { data: { key: 'news:1', kind: 'news', title: 'x', path: '/' } })).status())
  }
})

// OGSERC's own published files: the consultation paper has a text layer ("waterfall" appears only in
// the PDF); Order 001 is a scan.
const uploadPdf = async (asset: string) => {
  const response = await publisher.post('/api/document-files?depth=0', {
    multipart: {
      file: { name: `${unique()}-${asset}`, mimeType: 'application/pdf', buffer: readFileSync(`src/assets/documents/${asset}`) },
      _payload: JSON.stringify({ title: '[Test] PDF for search' }),
    },
  })
  expect(response.status(), await response.text()).toBe(201)
  return (await response.json()).doc as { id: number; textStatus?: string; searchText?: string }
}

test('the text of an uploaded PDF is searched with the report using it; only staff see it (D-122)', async ({ request }) => {
  test.setTimeout(300_000)
  const file = await uploadPdf('ogserc-cp-2026-001.pdf')
  expect(file.textStatus).toBe('text')
  expect(file.searchText).toMatch(/waterfall/i)
  let reportId: number | undefined
  try {
    const visitorView = await request.get(`/api/document-files/${file.id}?depth=0`, { headers: visitorAddress() })
    expect(visitorView.status()).toBe(200)
    const seen = await visitorView.json()
    expect(seen).not.toHaveProperty('textStatus')
    expect(seen).not.toHaveProperty('searchText')

    // Staff cannot set the text by hand: it always comes from the file.
    const forged = await publisher.patch(`/api/document-files/${file.id}?depth=0`, { data: { textStatus: 'scanned', searchText: '[Test] forged' } })
    expect(forged.status(), await forged.text()).toBe(200)
    expect((await forged.json()).doc).toMatchObject({ textStatus: 'text' })

    const report = await publisher.post('/api/reports?depth=0', {
      data: { title: `[Test] report with a PDF ${unique()}`, reportType: 'annual', period: '2026', publishedDate: '2026-12-01T00:00:00.000Z', summary: '[Test] summary', file: file.id, _status: 'published' },
    })
    expect(report.status(), await report.text()).toBe(201)
    const created = (await report.json()).doc as { id: number; slug: string }
    reportId = created.id
    const key = `reports:${created.id}`

    const found = await probe('read', ['waterfall', key])
    expect(found.matches).toEqual([key])
    expect(found.rows[key]?.body).not.toContain('[Test] forged')
    const page = await (await request.get('/search?q=waterfall', { headers: visitorAddress() })).text()
    expect(page).toContain(`/resources/reports-and-publications/${created.slug}`)

    // A file uploaded before D-122 has no text yet: the queued job reads it and the report is re-indexed.
    const backfilled = await probe('extract', [String(file.id), key])
    expect(backfilled.jobSucceeded).toBe(true)
    expect(backfilled.textStatus).toBe('text')
    expect(backfilled.rows[key]?.body).toMatch(/waterfall/i)
  } finally {
    if (reportId) await admin.delete(`/api/reports/${reportId}`)
    await admin.delete(`/api/document-files/${file.id}`)
  }
})

test('a scanned PDF is flagged for staff, and has no text (D-122)', async () => {
  test.setTimeout(120_000)
  const file = await uploadPdf('ogserc-ord-2026-001.pdf')
  try {
    expect(file.textStatus).toBe('scanned')
    expect(file.searchText ?? null).toBeNull()
  } finally {
    await admin.delete(`/api/document-files/${file.id}`)
  }
})
