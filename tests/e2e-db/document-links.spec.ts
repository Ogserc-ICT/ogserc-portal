import { randomBytes } from 'node:crypto'

import { type APIRequestContext, expect, request, test } from '@playwright/test'

import { pdf } from '../support/zip'
import { createStaff, loadAdminAccount, signIn, visitorAddress } from './support/auth'

// Status and links between documents (step 6 slice 4, D-105): a superseded document names and links
// its replacement, which says what it replaces; a revoked one says so; related documents show on
// both; a consultation is open or closed by its closing date and links its final document once
// adopted. A draft never appears through any of these links (D-049).
test.describe.configure({ mode: 'serial', timeout: 120_000 })

const ORDERS = '/regulatory-instruments/orders-and-directives'
const CONSULTATION = '/regulatory-instruments/consultation'
const tag = randomBytes(4).toString('hex')
const title = (name: string) => `[Test] ${name} ${tag}`

let admin: APIRequestContext
let publisher: APIRequestContext
let visitor: APIRequestContext
let fileId: number | string
type Made = { id: number | string; slug: string }
const made: Made[] = []
let current: Made
let old: Made
let revoked: Made
let closed: Made
let open: Made
let draft: Made

async function html(path: string): Promise<string> {
  const response = await visitor.get(path)
  expect(response.status(), path).toBe(200)
  return response.text()
}

async function create(name: string, data: Record<string, unknown>, status: 'published' | 'draft' = 'published'): Promise<Made> {
  const response = await publisher.post(`/api/documents?depth=0${status === 'draft' ? '&draft=true' : ''}`, {
    data: {
      title: title(name),
      category: 'orders-and-directives',
      typeLabel: 'Order',
      reference: `[Test] ${name.toUpperCase()}/${tag}`,
      documentStatus: 'published',
      publicationDate: '2099-01-01T00:00:00.000Z',
      description: `[Test] description of ${name}`,
      file: fileId,
      ...data,
      _status: status,
    },
  })
  expect(response.status(), name).toBe(201)
  const doc = ((await response.json()) as { doc: Made }).doc
  made.push(doc)
  return doc
}

test.beforeAll(async ({ baseURL }) => {
  test.setTimeout(180_000)
  admin = await signIn(baseURL!, await loadAdminAccount())
  publisher = await signIn(baseURL!, await createStaff(admin, 'document-links-publisher', ['publisher']))
  visitor = await request.newContext({ baseURL, extraHTTPHeaders: visitorAddress() })

  const upload = await publisher.post('/api/document-files', {
    multipart: { file: { name: `${tag}-links.pdf`, mimeType: 'application/pdf', buffer: pdf() }, _payload: JSON.stringify({ title: `[Test] ${tag}` }) },
  })
  expect(upload.status()).toBe(201)
  fileId = ((await upload.json()) as { doc: { id: number | string } }).doc.id

  current = await create('Current Order', {})
  old = await create('Old Order', { documentStatus: 'superseded', supersededBy: current.id, related: [current.id] })
  revoked = await create('Revoked Order', { documentStatus: 'revoked' })
  // A draft naming the current Order as related and as its replacement: never shown.
  draft = await create('Draft Order', { documentStatus: 'superseded', supersededBy: current.id, related: [current.id] }, 'draft')
  const consultation = (closingDate: string, finalDocument: Made['id']) => ({
    category: 'consultation',
    typeLabel: 'Consultation paper',
    consultation: { closingDate, commentEmail: 'test@example.com', finalDocument },
  })
  closed = await create('Closed Paper', consultation('2000-01-01T00:00:00.000Z', current.id))
  open = await create('Open Paper', consultation('2099-12-31T00:00:00.000Z', draft.id))
})

test.afterAll(async () => {
  for (const doc of [...made].reverse()) await admin.delete(`/api/documents/${doc.id}`)
  await Promise.all([admin, publisher, visitor].map((context) => context?.dispose()))
})

test('a superseded document says so and links the document that replaces it', async () => {
  const page = await html(`${ORDERS}/${old.slug}`)
  expect(page).toContain('This document has been superseded')
  expect(page).toContain('It is kept on this site for reference.')
  expect(page).toContain(`href="${ORDERS}/${current.slug}"`)
  expect(page).toContain('Replaced by')
})

test('the replacement says what it replaces and shows the related document, but never the draft', async () => {
  const page = await html(`${ORDERS}/${current.slug}`)
  expect(page).not.toContain('This document has been superseded')
  expect(page).toContain('Replaces')
  expect(page).toContain(`href="${ORDERS}/${old.slug}"`)
  // The old Order names this one as related; it shows here too.
  expect(page).toContain('Related documents')
  expect(page).toContain(title('Old Order'))
  expect(page).not.toContain(title('Draft Order'))
  expect(page).not.toContain(draft.slug)
})

test('a revoked document says so', async () => {
  const page = await html(`${ORDERS}/${revoked.slug}`)
  expect(page).toContain('This document has been revoked')
  expect(page).not.toContain('Replaced by')
})

test('a closed consultation says so and links its final document', async () => {
  const page = await html(`${CONSULTATION}/${closed.slug}`)
  expect(page).toContain('Closed for comments')
  expect(page).toContain('Consultation closed')
  expect(page).toContain('Final document')
  expect(page).toContain(`href="${ORDERS}/${current.slug}"`)
  expect(page).not.toContain('mailto:test@example.com')
  const list = await html(CONSULTATION)
  expect(list).toContain('Closed for comments')
})

test('an open consultation takes comments and does not link an unpublished final document', async () => {
  const page = await html(`${CONSULTATION}/${open.slug}`)
  expect(page).toContain('Open for comments until 31 December 2099')
  expect(page).toContain('Have your say')
  expect(page).toContain('mailto:test@example.com')
  expect(page).not.toContain('Final document')
  expect(page).not.toContain(draft.slug)
})
