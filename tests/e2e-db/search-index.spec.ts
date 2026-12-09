import { randomBytes } from 'node:crypto'

import { type APIRequestContext, expect, test } from '@playwright/test'

import type { ProbeResult } from '../support/search-index-probe'
import { createStaff, loadAdminAccount, signIn, visitorAddress } from './support/auth'
import { runTestDbScript } from './support/db-script'

// The search index (D-120) over HTTP on the running server: only what visitors can see is ever
// indexed (D-049). A draft has no row; a newer draft of a published item leaves the published words;
// unpublishing or deleting removes the row; the full-text column finds the words; the rebuild task
// restores missing rows and removes rows whose item is gone. The index is read with a test-only
// script, because nobody can read it through Payload.

let admin: APIRequestContext
let publisher: APIRequestContext

const unique = () => randomBytes(4).toString('hex')
const text = (words: string) => ({
  root: { type: 'root', version: 1, direction: null, format: '', indent: 0, children: [{ type: 'paragraph', version: 1, children: [{ type: 'text', version: 1, text: words }] }] },
})

const probe = async (mode: 'read' | 'rebuild', args: string[]) => (await runTestDbScript('tests/support/search-index-probe.ts', [mode, ...args])) as ProbeResult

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
  const published = await createNews(`[Test] rebuilt story ${unique()}`, '[Test] rebuilt words', 'published')
  const draft = await createNews(`[Test] rebuild draft ${unique()}`, '[Test] draft words', 'draft')
  try {
    const result = await probe('rebuild', [`news:${published.id}`, `news:${draft.id}`])
    expect(result.jobSucceeded).toBe(true)
    expect(result.staleRemoved).toBe(true)
    expect(result.rows[`news:${published.id}`]).toMatchObject({ kind: 'news', path: `/media-center/news/${published.slug}` })
    expect(result.rows[`news:${draft.id}`]).toBeNull()
  } finally {
    for (const id of [published.id, draft.id]) await admin.delete(`/api/news/${id}`)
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
