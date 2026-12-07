import { randomBytes } from 'node:crypto'

import AxeBuilder from '@axe-core/playwright'
import { type APIRequestContext, expect, request, test } from '@playwright/test'

import { createStaff, loadAdminAccount, signIn, visitorAddress } from './support/auth'

// The Energy Caps page with tariffs (FR-TAR-01, FR-TAR-02, D-107): the tariff in force, one coming
// into effect, the history, the lookup on a past and a present day, and drafts (a schedule, a
// provider, a category) never showing (D-049). Made-up, clearly marked figures.
test.describe.configure({ mode: 'serial', timeout: 120_000 })

const PATH = '/regulatory-instruments/energy-caps'
const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const tag = randomBytes(4).toString('hex')
const name = (what: string) => `[Test] ${what} ${tag}`

let admin: APIRequestContext
let publisher: APIRequestContext
let visitor: APIRequestContext
const made: { collection: string; id: number | string }[] = []
let provider: { id: number | string; slug: string }
let residential: number | string
let commercial: number | string

async function create(collection: string, data: Record<string, unknown>, status: 'draft' | 'published' = 'published') {
  const response = await publisher.post(`/api/${collection}?depth=0${status === 'draft' ? '&draft=true' : ''}`, { data: { ...data, _status: status } })
  expect(response.status(), await response.text()).toBe(201)
  const { doc } = (await response.json()) as { doc: { id: number | string; slug?: string } }
  made.push({ collection, id: doc.id })
  return doc
}

const schedule = (what: string, providerId: number | string, from: string, charge: number, to?: string) => ({
  title: name(what),
  provider: providerId,
  basis: 'transitional',
  effectiveFrom: `${from}T00:00:00.000Z`,
  ...(to ? { effectiveTo: `${to}T00:00:00.000Z` } : {}),
  rates: [
    { customerCategory: residential, band: name('band'), energyCharge: charge, energyCapKwh: 150 },
    { customerCategory: draftCategoryId, energyCharge: 77.77 },
  ],
})
let draftCategoryId: number | string

async function html(path: string) {
  const response = await visitor.get(path)
  expect(response.status(), path).toBe(200)
  return response.text()
}

test.beforeAll(async ({ baseURL }) => {
  test.setTimeout(240_000)
  admin = await signIn(baseURL!, await loadAdminAccount())
  publisher = await signIn(baseURL!, await createStaff(admin, 'energy-caps-publisher', ['publisher']))
  visitor = await request.newContext({ baseURL, extraHTTPHeaders: visitorAddress() })

  provider = (await create('licencees', { title: name('Provider') })) as typeof provider
  const hidden = await create('licencees', { title: name('Draft provider') }, 'draft')
  residential = (await create('customer-categories', { title: name('Residential'), order: 1 })).id
  commercial = (await create('customer-categories', { title: name('Commercial'), order: 2 })).id
  draftCategoryId = (await create('customer-categories', { title: name('Draft category') }, 'draft')).id

  await create('tariff-schedules', schedule('earlier', provider.id, '2020-01-01', 11.11))
  await create('tariff-schedules', schedule('current', provider.id, '2021-01-01', 22.22))
  await create('tariff-schedules', schedule('upcoming', provider.id, '2099-01-01', 33.33))
  await create('tariff-schedules', schedule('draft', provider.id, '2022-01-01', 99.99), 'draft')
  await create('tariff-schedules', schedule('of a draft provider', hidden.id, '2021-01-01', 88.88))
})

test.afterAll(async () => {
  // Deleting what the tests made is slow on a hosted database.
  test.setTimeout(120_000)
  for (const { collection, id } of [...made].reverse()) await admin.delete(`/api/${collection}/${id}`)
  await Promise.all([admin, publisher, visitor].map((context) => context?.dispose()))
})

test('shows the tariff in force, the one coming into effect and the history, never a draft', async () => {
  const page = await html(PATH)
  expect(page).not.toContain('No tariffs have been published yet.')
  for (const text of ['Current tariffs', 'Coming into effect', 'Tariff history', name('Provider'), name('Residential'), '₦22.22', '₦33.33', '₦11.11', '150 kWh']) {
    expect(page, text).toContain(text)
  }
  for (const text of [name('Draft provider'), name('Draft category'), '₦99.99', '₦88.88', '₦77.77']) {
    expect(page, text).not.toContain(text)
  }
})

test('the lookup gives the rate in force on the day asked, or says there is none', async () => {
  const ask = (category: number | string, date: string) => html(`${PATH}?provider=${provider.slug}&category=${category}&date=${date}`)
  const past = await ask(residential, '2020-06-01')
  expect(past).toContain('Your tariff')
  const answer = past.slice(past.indexOf('id="tariff-result"'))
  expect(answer.slice(0, answer.indexOf('</section>'))).toContain('₦11.11')

  const now = await ask(residential, '2026-12-07')
  const current = now.slice(now.indexOf('id="tariff-result"'))
  expect(current.slice(0, current.indexOf('</section>'))).toContain('₦22.22')

  expect(await ask(commercial, '2026-12-07')).toContain('sets no rate for this customer category')
  expect(await ask(residential, '2019-01-01')).toContain('No published tariff covers this provider on that date.')
  // A draft category is not a choice, so asking for it gives no answer at all.
  expect(await ask(draftCategoryId, '2026-12-07')).not.toContain('Your tariff')
})

test('with tariffs and an answer: no WCAG 2.1 AA violations and no sideways scrolling at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto(`${PATH}?provider=${provider.slug}&category=${residential}&date=2026-12-07`)
  await expect(page.getByRole('heading', { name: 'Your tariff', exact: true })).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBe(0)
  const results = await new AxeBuilder({ page }).withTags(WCAG_21_AA).analyze()
  expect(results.violations).toEqual([])
})
