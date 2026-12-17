import { randomBytes } from 'node:crypto'

import { type APIRequestContext, expect, request, test } from '@playwright/test'

import { createStaff, loadAdminAccount, signIn, totpCode, type TestAccount } from './support/auth'

// The critical staff journey in a real browser (Step 12, tests/README.md): a publisher signs in with
// a password and a two-factor code typed into the admin screens, publishes an editor's draft, and
// the public sees it without a deploy. The rules behind each step have their own API tests
// (two-factor, documents, public-pages, drafts); this proves the screens carry a person through.
test.describe.configure({ mode: 'serial' })

let baseURL: string
let admin: APIRequestContext
let editor: APIRequestContext
let visitor: APIRequestContext
let publisher: TestAccount

const tag = randomBytes(4).toString('hex')
const TITLE = `[Test] Story published in the browser ${tag}`
const text = (words: string) => ({
  root: { type: 'root', version: 1, direction: null, format: '', indent: 0, children: [{ type: 'paragraph', version: 1, children: [{ type: 'text', version: 1, text: words }] }] },
})
let draft: { id: number; slug: string }

test.beforeAll(async ({ baseURL: url }) => {
  baseURL = url!
  admin = await signIn(baseURL, await loadAdminAccount())
  editor = await signIn(baseURL, await createStaff(admin, 'journey-editor', ['editor']))
  publisher = await createStaff(admin, 'journey-publisher', ['publisher'])
  // Two-factor set up once through the API (its own screens are tested in two-factor.spec.ts), so
  // the browser below signs in as staff do every day: password, then a code.
  await (await signIn(baseURL, publisher)).dispose()
  visitor = await request.newContext({ baseURL })

  const response = await editor.post('/api/news?draft=true&depth=0', {
    data: { title: TITLE, publishedDate: '2099-01-01T00:00:00.000Z', summary: '[Test] summary', body: text('[Test] story') },
  })
  expect(response.status()).toBe(201)
  draft = ((await response.json()) as { doc: { id: number; slug: string } }).doc
})

test.afterAll(async () => {
  await Promise.all([admin, editor, visitor].map((context) => context?.dispose()))
})

test('a publisher signs in with a code, publishes an editor’s draft, and the public sees it', async ({ browser }) => {
  test.setTimeout(180_000)
  expect((await visitor.get(`/media-center/news/${draft.slug}`)).status()).toBe(404)

  const context = await browser.newContext({ baseURL })
  const page = await context.newPage()
  try {
    // Password first; the panel then asks for the code.
    await page.goto('/admin/login')
    await page.getByLabel(/email/i).fill(publisher.email)
    await page.getByLabel(/password/i).fill(publisher.password)
    await page.getByRole('button', { name: /log ?in|sign ?in/i }).click()
    await page.waitForURL(/\/admin\/verify-totp/, { timeout: 60_000 })

    // The code for the next 30-second period: set-up used the current one, and each is accepted once.
    // The code page has one box per digit, with the first focused, and sends the code itself once
    // the sixth digit is in: typed, as a person does.
    await expect(page.locator('input:focus')).toBeAttached({ timeout: 30_000 })
    await page.keyboard.type(totpCode(publisher.totpSecret!, 1), { delay: 50 })
    await page.waitForURL((url) => url.pathname === '/admin' || url.pathname === '/admin/', { timeout: 60_000 })

    // The editor's draft, published from its edit screen.
    await page.goto(`/admin/collections/news/${draft.id}`)
    await expect(page.locator('#field-title')).toHaveValue(TITLE, { timeout: 60_000 })
    await page.getByRole('button', { name: /^Publish/ }).first().click()
    await expect(page.getByText(/published successfully|updated successfully/i).first()).toBeVisible({ timeout: 30_000 })
  } finally {
    await context.close()
  }

  const story = await visitor.get(`/media-center/news/${draft.slug}`)
  expect(story.status()).toBe(200)
  expect(await story.text()).toContain(TITLE)
})
