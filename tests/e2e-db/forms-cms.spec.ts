import { randomBytes } from 'node:crypto'

import { type APIRequestContext, expect, request, test } from '@playwright/test'

import { createStaff, loadAdminAccount, signIn, visitorAddress } from './support/auth'

// The Forms page and Downloads read the registration forms and the selection guide from the CMS
// (D-103). The migration's eleven forms are there with their Word files and guide rows; a draft form
// never appears on the Forms page, in Downloads or in the sitemap (D-049, CLAUDE.md); an editor's
// unpublished change to the guide or to a form leaves the public page unchanged.
// Generous: each page is made per visit from a hosted test database, slow from a developer's machine.
test.describe.configure({ mode: 'serial', timeout: 120_000 })

const FORMS = '/regulatory-instruments/forms'
const tag = randomBytes(4).toString('hex')
const DRAFT_TITLE = `[Test] Draft form ${tag}`

let admin: APIRequestContext
let editor: APIRequestContext
let visitor: APIRequestContext
let draftId: number | string | undefined

async function html(path: string): Promise<{ status: number; body: string }> {
  const response = await visitor.get(path)
  return { status: response.status(), body: await response.text() }
}

type Found = { docs: { id: number | string; title: string; file: number | string | { id: number | string } }[] }

async function findBySlug(collection: string, slug: string) {
  const response = await admin.get(`/api/${collection}?where[slug][equals]=${slug}&depth=0&limit=1`)
  expect(response.status()).toBe(200)
  return ((await response.json()) as Found).docs[0]
}

test.beforeAll(async ({ baseURL }) => {
  test.setTimeout(120_000)
  admin = await signIn(baseURL!, await loadAdminAccount())
  editor = await signIn(baseURL!, await createStaff(admin, 'forms-cms-editor', ['editor']))
  visitor = await request.newContext({ baseURL, extraHTTPHeaders: visitorAddress() })
})

test.afterAll(async () => {
  if (draftId !== undefined) await admin.delete(`/api/documents/${draftId}`)
  await Promise.all([admin, editor, visitor].map((context) => context?.dispose()))
})

test('the migration put in the eleven forms, published, each with its Word file and guide row', async () => {
  const { status, body } = await html(FORMS)
  expect(status).toBe(200)
  for (const letter of 'ABCDEFGHIJK') {
    expect(body, letter).toContain(`id="reg-01${letter.toLowerCase()}"`)
  }
  const files = [...body.matchAll(/href="(\/api\/document-files\/file\/OGSERC_Form_REG-01[A-K]_[^"]+\.docx[^"]*)"/g)].map((m) => m[1].replaceAll('&amp;', '&'))
  expect(new Set(files).size).toBe(11)
  const response = await visitor.get(files[0])
  expect(response.status()).toBe(200)
  // A Word file is a zip archive.
  expect((await response.body()).subarray(0, 2).toString()).toBe('PK')
  expect(body).toContain('REGISTRATION FORM SELECTION GUIDE')
  expect(body).toContain('Rules for choosing')
  expect(body).toContain('₦1,000,000')
})

test('a draft form is not on the Forms page, in Downloads or in the sitemap', async () => {
  const existing = await findBySlug('documents', 'reg-01k')
  const file = typeof existing.file === 'object' ? existing.file.id : existing.file
  const made = await editor.post('/api/documents?draft=true&depth=0', {
    data: {
      title: DRAFT_TITLE,
      category: 'forms',
      reference: `[Test] REG-${tag}`,
      documentStatus: 'published',
      publicationDate: '2099-01-01T00:00:00.000Z',
      description: `[Test] who registers ${tag}`,
      registration: { scheduleCategory: 'Z', fee: `[Test] fee ${tag}` },
      file,
    },
  })
  expect(made.status()).toBe(201)
  const draft = ((await made.json()) as { doc: { id: number | string; slug: string } }).doc
  draftId = draft.id
  for (const path of [FORMS, '/resources/downloads', '/sitemap.xml']) {
    const { status, body } = await html(path)
    expect(status, path).toBe(200)
    expect(body, path).not.toContain(DRAFT_TITLE)
    expect(body, path).not.toContain(tag)
  }
})

test('an editor’s unpublished changes to the guide and to a form leave the page unchanged', async () => {
  const guide = await findBySlug('pages', 'registration-form-selection-guide')
  const form = await findBySlug('documents', 'reg-01c')
  const guideChange = `[Test] Unpublished guide ${tag}`
  const formChange = `[Test] Unpublished form ${tag}`
  try {
    expect((await editor.patch(`/api/pages/${guide.id}?draft=true&depth=0`, { data: { title: guideChange } })).status()).toBe(200)
    expect((await editor.patch(`/api/documents/${form.id}?draft=true&depth=0`, { data: { title: formChange } })).status()).toBe(200)
    const { body } = await html(FORMS)
    expect(body).toContain('REGISTRATION FORM SELECTION GUIDE')
    expect(body).toContain(form.title)
    expect(body).not.toContain(guideChange)
    expect(body).not.toContain(formChange)
  } finally {
    // Put the drafts back to the published text, so later tests and runs see the migration's content.
    await admin.patch(`/api/pages/${guide.id}?draft=true&depth=0`, { data: { title: guide.title } })
    await admin.patch(`/api/documents/${form.id}?draft=true&depth=0`, { data: { title: form.title } })
  }
})
