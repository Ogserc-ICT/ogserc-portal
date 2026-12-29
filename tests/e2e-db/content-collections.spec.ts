import { randomBytes } from 'node:crypto'

import { type APIRequestContext, expect, request, test } from '@playwright/test'

import sharp from 'sharp'

import { pdf } from '../support/zip'
import { axe } from '../e2e/support/axe'
import { createStaff, loadAdminAccount, signIn, visitorAddress } from './support/auth'

// The content collections after Documents (D-092, D-093) over HTTP on the running server: each
// follows the content rules (D-049) — an editor's draft is invisible to visitors and cannot be
// published by the editor; a publisher publishes; visitors then see it — and each step is in the
// audit log with the collection as its target. Also the site settings (D-093).

let admin: APIRequestContext
let editor: APIRequestContext
let publisher: APIRequestContext
let visitor: APIRequestContext
let fileId: number | string

/** The smallest rich text Payload's editor accepts: one paragraph. */
const text = (words: string) => ({
  root: {
    type: 'root',
    version: 1,
    direction: null,
    format: '',
    indent: 0,
    children: [{ type: 'paragraph', version: 1, children: [{ type: 'text', version: 1, text: words }] }],
  },
})

const unique = () => randomBytes(4).toString('hex')

/** What each collection needs to be published, with made-up, clearly marked values. */
const COLLECTIONS: Record<string, (title: string) => Record<string, unknown>> = {
  news: (title) => ({ title, publishedDate: '2026-11-23T00:00:00.000Z', summary: '[Test] summary', body: text('[Test] story') }),
  announcements: (title) => ({
    title,
    category: 'public-notice',
    postedDate: '2026-11-23T00:00:00.000Z',
    summary: '[Test] summary',
    body: text('[Test] notice'),
  }),
  events: (title) => ({ title, startsAt: '2026-12-01T09:00:00.000Z', venue: '[Test] venue', summary: '[Test] summary' }),
  tenders: (title) => ({
    title,
    publishedDate: '2026-11-23T00:00:00.000Z',
    closesAt: '2026-12-15T12:00:00.000Z',
    summary: '[Test] summary',
    body: text('[Test] details'),
  }),
  reports: (title) => ({
    title,
    reportType: 'annual',
    period: '2026',
    publishedDate: '2026-11-23T00:00:00.000Z',
    summary: '[Test] summary',
    file: fileId,
  }),
  faqs: (title) => ({ title, answer: text('[Test] answer'), topic: '[Test] topic' }),
  pages: (title) => ({ title, body: text('[Test] page text') }),
  // Step 7 (D-106).
  licencees: (title) => ({ title }),
  'licence-categories': (title) => ({ title }),
  'customer-categories': (title) => ({ title }),
  'photo-categories': (title) => ({ title }),
  galleries: (title) => ({
    title,
    date: '2026-11-23T00:00:00.000Z',
    summary: '[Test] summary',
    videos: [{ url: 'https://www.youtube.com/watch?v=test', title: '[Test] video' }],
  }),
}

/** FAQs and customer categories have no web address of their own; the others make one from the title. */
const HAS_SLUG = (slug: string) => slug !== 'faqs' && slug !== 'customer-categories'

test.beforeAll(async ({ baseURL }) => {
  // Three sign-ins and an upload: slow against a hosted test database.
  test.setTimeout(120_000)
  admin = await signIn(baseURL!, await loadAdminAccount())
  editor = await signIn(baseURL!, await createStaff(admin, 'news-editor', ['editor']))
  publisher = await signIn(baseURL!, await createStaff(admin, 'news-publisher', ['publisher']))
  visitor = await request.newContext({ baseURL, extraHTTPHeaders: visitorAddress() })
  const upload = await editor.post('/api/document-files', {
    multipart: { file: { name: `${unique()}-report.pdf`, mimeType: 'application/pdf', buffer: pdf() }, _payload: JSON.stringify({ title: '[Test] report' }) },
  })
  expect(upload.status()).toBe(201)
  fileId = ((await upload.json()) as { doc: { id: number | string } }).doc.id
})

test.afterAll(async () => {
  await Promise.all([admin, editor, publisher, visitor].map((context) => context?.dispose()))
})

for (const [slug, data] of Object.entries(COLLECTIONS)) {
  test(`${slug}: draft hidden, editor cannot publish, publisher publishes, audit log`, async () => {
    const title = `[Test] ${slug} ${unique()}`
    const created = await editor.post(`/api/${slug}?draft=true&depth=0`, { data: data(title) })
    expect(created.status(), await created.text()).toBe(201)
    const { doc } = (await created.json()) as { doc: { id: number | string; slug?: string } }
    if (HAS_SLUG(slug)) expect(doc.slug).toMatch(/^test-/)

    const seen = async () => {
      const response = await visitor.get(`/api/${slug}?depth=0&draft=true&where[id][equals]=${doc.id}`)
      expect(response.status()).toBe(200)
      return ((await response.json()) as { docs: unknown[] }).docs.length
    }
    expect(await seen()).toBe(0)

    expect((await editor.patch(`/api/${slug}/${doc.id}`, { data: { _status: 'published' } })).status()).toBe(403)
    expect(await seen()).toBe(0)

    const published = await publisher.patch(`/api/${slug}/${doc.id}?depth=0`, { data: { _status: 'published' } })
    expect(published.status(), await published.text()).toBe(200)
    expect(await seen()).toBe(1)

    const log = await admin.get(`/api/audit-log?where[targetType][equals]=${slug}&where[targetId][equals]=${doc.id}&sort=createdAt&depth=0`)
    expect(((await log.json()) as { docs: { action: string }[] }).docs.map((entry) => entry.action)).toEqual([
      'content.created',
      'content.published',
    ])
  })
}

test('an event’s registration link must be an https address', async () => {
  const response = await publisher.post('/api/events?depth=0', {
    data: { ...COLLECTIONS.events!(`[Test] event ${unique()}`), registrationLink: 'http://example.org/register', _status: 'published' },
  })
  expect(response.status()).toBe(400)
  expect(await response.text()).toContain('https://')
})

test('an announcement needs one of the four categories (FR-NEWS-03)', async () => {
  const response = await publisher.post('/api/announcements?depth=0', {
    data: { ...COLLECTIONS.announcements!(`[Test] notice ${unique()}`), category: 'press-release', _status: 'published' },
  })
  expect(response.status()).toBe(400)
})

test.describe('site settings (D-093)', () => {
  const contact = { addressLines: [{ line: '[Test] address' }], phone: '[Test] phone', email: 'test@example.org' }

  test('visitors can read them; editors cannot change them; publishers can, and it is in the audit log', async () => {
    expect((await visitor.get('/api/globals/site-settings')).status()).toBe(200)
    expect((await editor.post('/api/globals/site-settings', { data: { footerSummary: '[Test] by an editor' } })).status()).toBe(403)
    const summary = `[Test] footer ${unique()}`
    const saved = await publisher.post('/api/globals/site-settings', { data: { contact, footerSummary: summary } })
    expect(saved.status(), await saved.text()).toBe(200)
    const seen = (await (await visitor.get('/api/globals/site-settings')).json()) as { footerSummary?: string }
    expect(seen.footerSummary).toBe(summary)
    const log = await admin.get('/api/audit-log?where[action][equals]=settings.updated&sort=-createdAt&limit=1&depth=0')
    const [entry] = ((await log.json()) as { docs: { details?: { fields?: string[] } }[] }).docs
    expect(entry?.details?.fields).toContain('footerSummary')
  })

  test('About OGSERC (D-098): visitors read it, editors cannot change it, a publisher’s change shows on the page and is logged', async () => {
    expect((await visitor.get('/api/globals/about-ogserc')).status()).toBe(200)
    expect((await editor.post('/api/globals/about-ogserc', { data: { mission: { vision: '[Test] by an editor' } } })).status()).toBe(403)
    const original = (await (await publisher.get('/api/globals/about-ogserc?depth=0')).json()) as { mission: Record<string, unknown> }
    const vision = `[Test] vision ${unique()}`
    try {
      const saved = await publisher.post('/api/globals/about-ogserc', { data: { mission: { ...original.mission, vision } } })
      expect(saved.status(), await saved.text()).toBe(200)
      expect(await (await visitor.get('/about/mission')).text()).toContain(vision)
      const log = await admin.get('/api/audit-log?where[targetType][equals]=about-ogserc&sort=-createdAt&limit=1&depth=0')
      const [entry] = ((await log.json()) as { docs: { action?: string; details?: { fields?: string[] } }[] }).docs
      expect(entry?.action).toBe('settings.updated')
      expect(entry?.details?.fields).toEqual(['mission'])
    } finally {
      await publisher.post('/api/globals/about-ogserc', { data: { mission: original.mission } })
    }
  })

  test('a slide button cannot link to another site over plain http or a script', async () => {
    for (const actionLink of ['http://example.org', 'javascript:alert(1)', '//evil.example']) {
      const response = await publisher.post('/api/globals/site-settings', {
        data: { contact, heroSlides: [{ image: 1, headline: '[Test]', actionLabel: '[Test]', actionLink }] },
      })
      expect(response.status(), actionLink).toBe(400)
    }
  })
})

test.describe('tariff schedules (D-106)', () => {
  const ids: Record<string, number | string> = {}
  const create = async (collection: string, data: Record<string, unknown>, status: 'draft' | 'published' = 'published') => {
    const response = await publisher.post(`/api/${collection}?depth=0${status === 'draft' ? '&draft=true' : ''}`, { data: { ...data, _status: status } })
    expect(response.status(), await response.text()).toBe(201)
    return ((await response.json()) as { doc: { id: number | string } }).doc.id
  }
  const schedule = (title: string, rates: Record<string, unknown>[]) => ({
    title,
    provider: ids.provider,
    basis: 'transitional',
    effectiveFrom: '2026-01-01T00:00:00.000Z',
    rates,
  })

  test.beforeAll(async () => {
    test.setTimeout(120_000)
    ids.provider = await create('licencees', { title: `[Test] provider ${unique()}` })
    ids.category = await create('customer-categories', { title: `[Test] category ${unique()}` })
    ids.draftCategory = await create('customer-categories', { title: `[Test] draft category ${unique()}` }, 'draft')
  })

  test('visitors see a published schedule and its rates, but never a draft category or a draft schedule', async () => {
    const rates = [
      { customerCategory: ids.category, band: '[Test] band', energyCharge: 12.34, fixedCharge: 0, energyCapKwh: 100 },
      { customerCategory: ids.draftCategory, energyCharge: 56.78 },
    ]
    const live = await create('tariff-schedules', schedule(`[Test] schedule ${unique()}`, rates))
    const draft = await create('tariff-schedules', schedule(`[Test] draft schedule ${unique()}`, rates), 'draft')

    const response = await visitor.get(`/api/tariff-schedules?depth=1&where[id][in]=${live},${draft}`)
    expect(response.status()).toBe(200)
    const { docs } = (await response.json()) as { docs: { id: unknown; rates: { customerCategory: unknown; energyCharge: number; energyCapKwh?: number }[] }[] }
    expect(docs.map((doc) => doc.id)).toEqual([live])
    const [own, other] = docs[0]!.rates
    // Exact decimals, and the published category populated; the draft one only as a bare id.
    expect(own).toMatchObject({ energyCharge: 12.34, energyCapKwh: 100 })
    expect(own!.customerCategory).toMatchObject({ id: ids.category })
    expect(other!.customerCategory).toBe(ids.draftCategory)
  })

  test('a schedule gives each customer category and band one rate, and never ends before it starts', async () => {
    const twice = await publisher.post('/api/tariff-schedules?depth=0', {
      data: {
        ...schedule(`[Test] repeated ${unique()}`, [
          { customerCategory: ids.category, band: 'Band A', energyCharge: 1 },
          { customerCategory: ids.category, band: 'band a', energyCharge: 2 },
        ]),
        _status: 'published',
      },
    })
    expect(twice.status()).toBe(400)
    const backwards = await publisher.post('/api/tariff-schedules?depth=0', {
      data: {
        ...schedule(`[Test] backwards ${unique()}`, [{ customerCategory: ids.category, energyCharge: 1 }]),
        effectiveTo: '2025-12-31T00:00:00.000Z',
        _status: 'published',
      },
    })
    expect(backwards.status()).toBe(400)
  })
})

test.describe('licencees and their authorisations (D-108)', () => {
  const number = () => `[TEST]/REG/${unique()}`

  test('a number belongs to one authorisation, whatever its spaces and letter case', async () => {
    const taken = number()
    const first = await publisher.post('/api/licencees?depth=0', {
      data: { title: `[Test] holder ${unique()}`, authorisations: [{ kind: 'registration', number: taken, status: 'current' }], _status: 'published' },
    })
    expect(first.status(), await first.text()).toBe(201)
    const again = await publisher.post('/api/licencees?depth=0', {
      data: {
        title: `[Test] second holder ${unique()}`,
        authorisations: [{ kind: 'licence', number: ` ${taken.toLowerCase()} `, status: 'current' }],
        _status: 'published',
      },
    })
    expect(again.status()).toBe(400)
    expect(await again.text()).toContain('already given to')
  })

  test('Registered Operators lists published current registrations from the CMS, never a draft', async () => {
    const published = { title: `[Test] registered ${unique()}`, number: number() }
    const draft = { title: `[Test] draft registered ${unique()}`, number: number() }
    const suspended = { title: `[Test] suspended ${unique()}`, number: number() }
    for (const [item, status, state] of [
      [published, 'current', 'published'],
      [draft, 'current', 'draft'],
      [suspended, 'suspended', 'published'],
    ] as const) {
      const response = await publisher.post(`/api/licencees?depth=0${state === 'draft' ? '&draft=true' : ''}`, {
        data: { title: item.title, authorisations: [{ kind: 'registration', number: item.number, status }], _status: state },
      })
      expect(response.status(), await response.text()).toBe(201)
    }
    const page = await (await visitor.get('/registered-operators')).text()
    // The migration's record (D-088), then ours.
    expect(page).toContain('VERGE POWER LIMITED')
    expect(page).toContain('OGSERC/REG/2026/F-DIS/0001')
    expect(page).toContain(published.title)
    expect(page).toContain(published.number)
    for (const hidden of [draft.title, draft.number, suspended.title]) expect(page, hidden).not.toContain(hidden)
  })

  test('the register, profiles, verification and sitemap show published records only (D-049, D-109)', async () => {
    test.setTimeout(180_000)
    const category = await publisher.post('/api/licence-categories?depth=0&draft=true', {
      data: { title: `[Test] draft category ${unique()}`, _status: 'draft' },
    })
    expect(category.status(), await category.text()).toBe(201)
    const draftCategory = (await category.json()).doc
    const create = async (title: string, number: string, state: 'published' | 'draft') => {
      const response = await publisher.post(`/api/licencees?depth=0${state === 'draft' ? '&draft=true' : ''}`, {
        data: { title, authorisations: [{ kind: 'licence', number, category: draftCategory.id, status: 'current' }], _status: state },
      })
      expect(response.status(), await response.text()).toBe(201)
      return (await response.json()).doc as { id: number; slug: string }
    }
    const published = { title: `[Test] licensed ${unique()}`, number: number() }
    const draft = { title: `[Test] draft licensed ${unique()}`, number: number() }
    const shown = await create(published.title, published.number, 'published')
    const hidden = await create(draft.title, draft.number, 'draft')
    // A newer draft of a published record: its added number stays private until published.
    const unpublishedNumber = number()
    const edit = await publisher.patch(`/api/licencees/${shown.id}?depth=0&draft=true`, {
      data: {
        authorisations: [
          { kind: 'licence', number: published.number, category: draftCategory.id, status: 'current' },
          { kind: 'permit', number: unpublishedNumber, status: 'current' },
        ],
        _status: 'draft',
      },
    })
    expect(edit.status(), await edit.text()).toBe(200)

    const register = await (await visitor.get('/licences')).text()
    expect(register).toContain(published.title)
    expect(register).toContain(published.number)
    for (const secret of [draft.title, draft.number, unpublishedNumber, draftCategory.title]) expect(register, secret).not.toContain(secret)

    const profile = await visitor.get(`/licences/${shown.slug}`)
    expect(profile.status()).toBe(200)
    const profileText = await profile.text()
    expect(profileText).toContain(published.number)
    for (const secret of [unpublishedNumber, draftCategory.title]) expect(profileText, secret).not.toContain(secret)
    expect((await visitor.get(`/licences/${hidden.slug}`)).status()).toBe(404)

    const verify = (value: string) => visitor.get(`/licences/verify?number=${encodeURIComponent(value)}`).then((r) => r.text())
    expect(await verify(published.number.toLowerCase())).toContain('>Valid<')
    for (const secret of [draft.number, unpublishedNumber]) {
      const answer = await verify(secret)
      expect(answer, secret).toContain('No match found')
      expect(answer, secret).not.toContain(draft.title)
    }

    const sitemap = await (await visitor.get('/sitemap.xml')).text()
    expect(sitemap).toContain(`/licences/${shown.slug}<`)
    expect(sitemap).not.toContain(`/licences/${hidden.slug}<`)
  })

  test('Licensing & Registration shows published categories, details and page text only (D-049, D-110)', async () => {
    test.setTimeout(180_000)
    const PAGE = '/mandate/licensing-and-registration'
    const post = async (path: string, data: Record<string, unknown>, draft: boolean) => {
      const response = await publisher.post(`${path}?depth=0${draft ? '&draft=true' : ''}`, { data: { ...data, _status: draft ? 'draft' : 'published' } })
      expect(response.status(), await response.text()).toBe(201)
      return (await response.json()).doc as { id: number; slug: string }
    }
    const shownTitle = `[Test] category ${unique()}`
    const publishedWords = `[Test] published requirement ${unique()}`
    const shown = await post('/api/licence-categories', { title: shownTitle, requirements: [{ item: publishedWords }] }, false)
    const hidden = await post('/api/licence-categories', { title: `[Test] draft category ${unique()}` }, true)
    // A newer draft of the published category: its words stay private until published.
    const secret = `[Test] unpublished requirement ${unique()}`
    const edit = await publisher.patch(`/api/licence-categories/${shown.id}?depth=0&draft=true`, {
      data: { requirements: [{ item: secret }], description: text(secret), _status: 'draft' },
    })
    expect(edit.status(), await edit.text()).toBe(200)
    // Staff's page text, saved as a draft only.
    const pageSecret = `[Test] draft page text ${unique()}`
    await post('/api/pages', { title: '[Test] Licensing page', slug: 'licensing-and-registration', summary: pageSecret, body: text(pageSecret) }, true)

    const shownPage = await visitor.get(`${PAGE}/${shown.slug}`)
    expect(shownPage.status()).toBe(200)
    const html = await shownPage.text()
    expect(html).toContain(shownTitle)
    expect(html).toContain(publishedWords)
    for (const words of [secret, pageSecret, hidden.slug]) expect(html, words).not.toContain(words)
    expect((await visitor.get(`${PAGE}/${hidden.slug}`)).status()).toBe(404)
    const main = await (await visitor.get(PAGE)).text()
    for (const words of [secret, pageSecret, hidden.slug]) expect(main, words).not.toContain(words)

    const sitemap = await (await visitor.get('/sitemap.xml')).text()
    expect(sitemap).toContain(`${PAGE}/${shown.slug}<`)
    expect(sitemap).not.toContain(`${PAGE}/${hidden.slug}<`)
  })
})

test.describe('tenders (D-113)', () => {
  test('open, closed and draft tenders: lists, pages, not the homepage, and the sitemap', async () => {
    test.setTimeout(180_000)
    const day = 24 * 60 * 60 * 1000
    const create = async (title: string, closesAt: Date, state: 'published' | 'draft') => {
      const response = await publisher.post(`/api/tenders?depth=0${state === 'draft' ? '&draft=true' : ''}`, {
        data: {
          title,
          reference: `[TEST]/TND/${unique()}`,
          publishedDate: '2026-12-01T00:00:00.000Z',
          closesAt: closesAt.toISOString(),
          summary: '[Test] summary',
          body: text('[Test] tender details'),
          enquiries: 'tenders@example.com',
          attachments: [fileId],
          _status: state,
        },
      })
      expect(response.status(), await response.text()).toBe(201)
      return (await response.json()).doc as { id: number; slug: string; title: string }
    }
    const open = await create(`[Test] open tender ${unique()}`, new Date(Date.now() + day), 'published')
    const closed = await create(`[Test] closed tender ${unique()}`, new Date(Date.now() - 2 * day), 'published')
    const draft = await create(`[Test] draft tender ${unique()}`, new Date(Date.now() + 10 * day), 'draft')
    // A newer draft of the open tender: its words stay private until published.
    const secret = `[Test] unpublished tender words ${unique()}`
    const edit = await publisher.patch(`/api/tenders/${open.id}?depth=0&draft=true`, { data: { summary: secret, _status: 'draft' } })
    expect(edit.status(), await edit.text()).toBe(200)

    const list = await (await visitor.get('/media-center/tenders')).text()
    expect(list).toContain(open.title)
    expect(list).toContain(closed.title)
    expect(list.indexOf(open.title)).toBeLessThan(list.indexOf('Closed tenders'))
    expect(list.indexOf('Closed tenders')).toBeLessThan(list.indexOf(closed.title))
    for (const words of [draft.title, secret]) expect(list, words).not.toContain(words)

    const page = await visitor.get(`/media-center/tenders/${open.slug}`)
    expect(page.status()).toBe(200)
    const html = await page.text()
    expect(html).toContain('[Test] tender details')
    expect(html).toContain('/api/document-files/')
    expect(html).toContain('mailto:tenders@example.com')
    expect(html).not.toContain(secret)
    expect((await visitor.get(`/media-center/tenders/${closed.slug}`)).status()).toBe(200)
    expect((await visitor.get(`/media-center/tenders/${draft.slug}`)).status()).toBe(404)

    // Tenders left the homepage with the redesign (D-132): none shows there, open or not.
    const home = await (await visitor.get('/')).text()
    for (const words of [open.title, closed.title, draft.title]) expect(home, words).not.toContain(words)

    const sitemap = await (await visitor.get('/sitemap.xml')).text()
    for (const slug of [open.slug, closed.slug]) expect(sitemap).toContain(`/media-center/tenders/${slug}<`)
    expect(sitemap).not.toContain(`/media-center/tenders/${draft.slug}<`)
  })
})

test.describe('events (D-115)', () => {
  test('upcoming, past and draft events: lists, pages, not the homepage, and the sitemap', async () => {
    test.setTimeout(180_000)
    const day = 24 * 60 * 60 * 1000
    const create = async (title: string, startsAt: Date, state: 'published' | 'draft') => {
      const response = await publisher.post(`/api/events?depth=0${state === 'draft' ? '&draft=true' : ''}`, {
        data: {
          title,
          startsAt: startsAt.toISOString(),
          endsAt: new Date(startsAt.getTime() + 3 * 60 * 60 * 1000).toISOString(),
          venue: '[Test] venue',
          summary: '[Test] summary',
          body: text('[Test] event description'),
          registrationLink: 'https://example.com/register',
          attachments: [fileId],
          _status: state,
        },
      })
      expect(response.status(), await response.text()).toBe(201)
      return (await response.json()).doc as { id: number; slug: string; title: string }
    }
    // Starts in an hour, so it is the soonest upcoming event and leads the Events page.
    const upcoming = await create(`[Test] upcoming event ${unique()}`, new Date(Date.now() + 60 * 60 * 1000), 'published')
    const past = await create(`[Test] past event ${unique()}`, new Date(Date.now() - 3 * day), 'published')
    const draft = await create(`[Test] draft event ${unique()}`, new Date(Date.now() + 2 * day), 'draft')
    // A newer draft of the upcoming event: its words stay private until published.
    const secret = `[Test] unpublished event words ${unique()}`
    const edit = await publisher.patch(`/api/events/${upcoming.id}?depth=0&draft=true`, { data: { summary: secret, _status: 'draft' } })
    expect(edit.status(), await edit.text()).toBe(200)

    const list = await (await visitor.get('/media-center/events')).text()
    expect(list).toContain(upcoming.title)
    expect(list).toContain(past.title)
    expect(list.indexOf(upcoming.title)).toBeLessThan(list.indexOf('Past events'))
    expect(list.indexOf('Past events')).toBeLessThan(list.indexOf(past.title))
    for (const words of [draft.title, secret]) expect(list, words).not.toContain(words)

    const page = await visitor.get(`/media-center/events/${upcoming.slug}`)
    expect(page.status()).toBe(200)
    const html = await page.text()
    expect(html).toContain('[Test] event description')
    expect(html).toContain('/api/document-files/')
    expect(html).toContain('https://example.com/register')
    expect(html).not.toContain(secret)
    // A past event keeps its page but no longer offers registration.
    const pastPage = await visitor.get(`/media-center/events/${past.slug}`)
    expect(pastPage.status()).toBe(200)
    const pastHtml = await pastPage.text()
    expect(pastHtml).toContain('Past event')
    expect(pastHtml).not.toContain('https://example.com/register')
    expect((await visitor.get(`/media-center/events/${draft.slug}`)).status()).toBe(404)

    // Events left the homepage with the redesign (D-132): none shows there, upcoming or not.
    const home = await (await visitor.get('/')).text()
    for (const words of [upcoming.title, past.title, draft.title]) expect(home, words).not.toContain(words)

    const sitemap = await (await visitor.get('/sitemap.xml')).text()
    for (const slug of [upcoming.slug, past.slug]) expect(sitemap).toContain(`/media-center/events/${slug}<`)
    expect(sitemap).not.toContain(`/media-center/events/${draft.slug}<`)
  })
})

test.describe('photos and videos (D-116)', () => {
  test('published and draft galleries: list, pages, the sitemap, and videos that load only on play', async ({ page }) => {
    test.setTimeout(180_000)
    const png = await sharp({ create: { width: 16, height: 12, channels: 3, background: '#1D7248' } }).png().toBuffer()
    const uploaded = await publisher.post('/api/media', {
      multipart: { file: { name: `${unique()}-gallery.png`, mimeType: 'image/png', buffer: png }, _payload: JSON.stringify({ alt: '[Test] gallery photo' }) },
    })
    expect(uploaded.status(), await uploaded.text()).toBe(201)
    const imageId = ((await uploaded.json()) as { doc: { id: number | string } }).doc.id
    const create = async (title: string, state: 'published' | 'draft') => {
      const response = await publisher.post(`/api/galleries?depth=0${state === 'draft' ? '&draft=true' : ''}`, {
        data: {
          title,
          date: '2026-11-30T00:00:00.000Z',
          summary: '[Test] gallery summary',
          photos: [{ image: imageId, caption: '[Test] photo caption' }],
          videos: [{ url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', title: '[Test] gallery video' }],
          _status: state,
        },
      })
      expect(response.status(), await response.text()).toBe(201)
      return (await response.json()).doc as { id: number; slug: string; title: string }
    }
    const shown = await create(`[Test] published gallery ${unique()}`, 'published')
    const hidden = await create(`[Test] draft gallery ${unique()}`, 'draft')
    const secret = `[Test] unpublished gallery words ${unique()}`
    const edit = await publisher.patch(`/api/galleries/${shown.id}?depth=0&draft=true`, { data: { summary: secret, _status: 'draft' } })
    expect(edit.status(), await edit.text()).toBe(200)

    const PAGE = '/media-center/photos-and-videos'
    const list = await (await visitor.get(PAGE)).text()
    expect(list).toContain('[Test] gallery photo')
    expect(await (await visitor.get(`${PAGE}?show=videos`)).text()).toContain('[Test] gallery video')
    for (const words of [hidden.title, secret]) expect(list, words).not.toContain(words)
    expect((await visitor.get(`${PAGE}/${hidden.slug}`)).status()).toBe(404)

    const sitemap = await (await visitor.get('/sitemap.xml')).text()
    expect(sitemap).toContain(`${PAGE}/${shown.slug}<`)
    expect(sitemap).not.toContain(`${PAGE}/${hidden.slug}<`)

    // In a browser: nothing comes from YouTube until play is pressed; then the privacy-mode player loads.
    const youtube: string[] = []
    await page.route(/youtube(-nocookie)?\.com|ytimg\.com/, async (route) => {
      youtube.push(route.request().url())
      await route.fulfill({ contentType: 'text/html', body: '<title>[Test] player</title>' })
    })
    await page.setExtraHTTPHeaders(visitorAddress())
    await page.goto(`${PAGE}/${shown.slug}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(shown.title)
    await expect(page.getByText('[Test] photo caption').first()).toBeVisible()
    await expect(page.getByAltText('[Test] gallery photo').first()).toBeVisible()
    expect(await page.content()).not.toContain(secret)
    const play = page.getByRole('button', { name: 'Play video: [Test] gallery video' })
    await expect(play).toBeVisible()
    expect(youtube).toEqual([])
    await play.click()
    const player = page.locator('iframe[title="Video: [Test] gallery video"]')
    await expect(player).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0')
    await expect.poll(() => youtube.some((url) => url.startsWith('https://www.youtube-nocookie.com/embed/'))).toBe(true)
    await expect(player).toBeFocused()
  })
})

test.describe('photo categories (D-154)', () => {
  const PAGE = '/media-center/photos-and-videos'
  const post = async (collection: string, data: Record<string, unknown>, state: 'published' | 'draft' = 'published') => {
    const response = await publisher.post(`/api/${collection}?depth=0${state === 'draft' ? '&draft=true' : ''}`, { data: { ...data, _status: state } })
    expect(response.status(), await response.text()).toBe(201)
    return ((await response.json()) as { doc: { id: number; slug: string; title: string } }).doc
  }

  test('all photos and each category in pages of 20, 10 on phones; drafts never show', async ({ page }) => {
    test.setTimeout(300_000)
    const png = await sharp({ create: { width: 16, height: 12, channels: 3, background: '#1D7248' } }).png().toBuffer()
    const run = unique()
    const upload = async (alt: string) => {
      const response = await publisher.post('/api/media?depth=0', {
        multipart: { file: { name: `${unique()}-photo.png`, mimeType: 'image/png', buffer: png }, _payload: JSON.stringify({ alt }) },
      })
      expect(response.status(), await response.text()).toBe(201)
      return ((await response.json()) as { doc: { id: number } }).doc.id
    }
    // 47 uploads, five at a time: 45 for the gallery, one for the story, one for the drafts.
    const ids: number[] = []
    for (let start = 0; start < 47; start += 5) {
      const batch = Array.from({ length: Math.min(5, 47 - start) }, (_, i) => upload(`[Test] ${run} picture ${start + i + 1}.`))
      ids.push(...(await Promise.all(batch)))
    }
    const [storyOnly, draftOnly] = ids.slice(45)
    const category = await post('photo-categories', { title: `[Test] meeting ${run}`, order: 1 })
    const empty = await post('photo-categories', { title: `[Test] empty ${run}` })
    const draftCategory = await post('photo-categories', { title: `[Test] draft category ${run}` }, 'draft')
    const gallery = (title: string, photos: number[], categoryId: number, date: string) => ({
      title: `[Test] ${title} ${run}`,
      date,
      summary: '[Test] summary',
      category: categoryId,
      photos: photos.map((image) => ({ image })),
    })
    // Far in the future, so these photos come before any others in this database.
    const album = await post('galleries', gallery('album', ids.slice(0, 45), category.id, '2099-02-01T00:00:00.000Z'))
    await post('galleries', gallery('draft album', [draftOnly!], category.id, '2099-03-01T00:00:00.000Z'), 'draft')
    const story = await post('news', {
      title: `[Test] story ${run}`,
      publishedDate: '2099-01-01T00:00:00.000Z',
      summary: '[Test] summary',
      body: text('[Test] story'),
      // The first picture is in the album too, so it shows once.
      photos: [ids[0], storyOnly],
      photoCategory: category.id,
    })
    // A published gallery whose category is still a draft: under All Photos only, the name hidden.
    await post('galleries', gallery('uncategorised', [ids[1]!], draftCategory.id, '2099-01-01T00:00:00.000Z'))

    try {
      await page.setExtraHTTPHeaders(visitorAddress())
      await page.goto(PAGE)
      const categories = page.getByRole('navigation', { name: 'Photo categories' })
      await expect(categories.getByRole('link', { name: 'All Photos' })).toHaveAttribute('aria-current', 'page')
      const photos = page.getByRole('link', { name: /opens larger/ })
      await expect(photos).toHaveCount(20)
      await expect(photos.first()).toHaveAccessibleName(new RegExp(`${run} picture 1\\.`))
      for (const hidden of [draftCategory.title, empty.title, `${run} picture 47.`]) expect(await page.content(), hidden).not.toContain(hidden)

      await categories.getByRole('link', { name: category.title }).click()
      await expect(page).toHaveURL(new RegExp(`category=${category.slug}$`))
      await expect(page.getByRole('heading', { level: 2, name: category.title })).toBeVisible()
      await expect(page.getByText('page 1 of 3')).toBeVisible()
      await expect(page.getByText('page 1 of 5')).toBeHidden() // a phone's
      await expect(photos).toHaveCount(20)
      expect((await (await axe(page)).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([])

      const pages = page.getByRole('navigation', { name: 'Photo pages' })
      await pages.getByRole('link', { name: 'Next page' }).click()
      await expect(page).toHaveURL(/page=2$/)
      await expect(photos).toHaveCount(20)
      await expect(photos.first()).toHaveAccessibleName(/photo 21 of 46/)
      await expect(pages.getByRole('link', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page')
      await pages.getByRole('link', { name: 'Next page' }).click()
      await expect(page).toHaveURL(/page=3$/)
      await expect(photos).toHaveCount(6)

      // The viewer names where the photo is from, and Tab stays inside it.
      await photos.last().click()
      const viewer = page.getByRole('dialog')
      await expect(viewer.getByRole('link', { name: `From: ${story.title}` })).toHaveAttribute('href', `/media-center/news/${story.slug}`)
      await viewer.getByRole('button', { name: 'Previous photo' }).click()
      await expect(viewer.getByRole('link', { name: `From: ${album.title}` })).toHaveAttribute('href', `${PAGE}/${album.slug}`)
      await viewer.getByRole('link').focus()
      await page.keyboard.press('Tab')
      await expect(viewer.getByRole('button', { name: 'Close photos' })).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(viewer).toBeHidden()

      // On a phone: pages of 10, each half of a page of 20, with their own numbers.
      await page.setViewportSize({ width: 360, height: 780 })
      await page.goto(`${PAGE}?category=${category.slug}`)
      await expect(photos).toHaveCount(10) // hidden ones are not in the accessibility tree
      await expect(page.getByText('page 1 of 5')).toBeVisible()
      await expect(page.getByText('page 1 of 3')).toBeHidden()
      for (const [address, firstPhoto, count] of [[/&part=2$/, 11, 10], [/&page=2$/, 21, 10], [/&page=2&part=2$/, 31, 10], [/&page=3$/, 41, 6]] as const) {
        await pages.getByRole('link', { name: 'Next page' }).click()
        await expect(page).toHaveURL(address)
        await expect(photos).toHaveCount(count)
        await expect(photos.first()).toHaveAccessibleName(new RegExp(`photo ${firstPhoto} of 46`))
      }
      await expect(pages.getByRole('link', { name: 'Next page' })).toHaveCount(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
      expect((await (await axe(page)).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([])

      if (process.env.PHOTO_SHOTS) {
        await page.screenshot({ path: `${process.env.PHOTO_SHOTS}/phone.png` })
        await page.setViewportSize({ width: 1440, height: 1000 })
        await page.goto(PAGE)
        await page.screenshot({ path: `${process.env.PHOTO_SHOTS}/desktop.png`, fullPage: true })
      }

      // A phone's link opened on a wide screen shows the whole page it is part of.
      await page.setViewportSize({ width: 1280, height: 900 })
      await page.goto(`${PAGE}?category=${category.slug}&page=2&part=2`)
      await expect(photos).toHaveCount(20)
      await expect(pages.getByRole('link', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page')

      // The phone's pages need no JavaScript.
      const plain = await page.context().browser()!.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 780 }, extraHTTPHeaders: visitorAddress() })
      const plainPage = await plain.newPage()
      await plainPage.goto(new URL(`${PAGE}?category=${category.slug}`, page.url()).href)
      await expect(plainPage.getByRole('link', { name: /opens larger/ })).toHaveCount(10)
      await plainPage.getByRole('link', { name: 'Next page' }).click()
      await expect(plainPage.getByRole('link', { name: /opens larger/ }).first()).toHaveAccessibleName(/photo 11 of 46/)
      await plain.close()
    } finally {
      // Dated 2099: out of the way of the other specs on this database.
      for (const [collection, field] of [['galleries', 'title'], ['news', 'title']] as const) {
        const { docs } = (await (await publisher.get(`/api/${collection}?depth=0&draft=true&where[${field}][contains]=${run}`)).json()) as { docs: { id: number }[] }
        for (const { id } of docs) await admin.delete(`/api/${collection}/${id}`)
      }
    }
  })
})

test.describe('reports and statistics (D-117)', () => {
  test('published and draft reports: list, filters, pages, statistics and the sitemap', async ({ page }) => {
    test.setTimeout(180_000)
    const png = await sharp({ create: { width: 16, height: 12, channels: 3, background: '#1D9D62' } }).png().toBuffer()
    const uploaded = await publisher.post('/api/media', {
      multipart: { file: { name: `${unique()}-chart.png`, mimeType: 'image/png', buffer: png }, _payload: JSON.stringify({ alt: '[Test] infographic' }) },
    })
    expect(uploaded.status(), await uploaded.text()).toBe(201)
    const imageId = ((await uploaded.json()) as { doc: { id: number | string } }).doc.id
    const create = async (title: string, reportType: string, publishedDate: string, state: 'published' | 'draft') => {
      const response = await publisher.post(`/api/reports?depth=0${state === 'draft' ? '&draft=true' : ''}`, {
        data: {
          title,
          reportType,
          period: '[Test] period',
          publishedDate,
          summary: '[Test] report summary',
          file: fileId,
          images: reportType === 'statistics' ? [imageId] : [],
          _status: state,
        },
      })
      expect(response.status(), await response.text()).toBe(201)
      return (await response.json()).doc as { id: number; slug: string; title: string }
    }
    const statistics = await create(`[Test] statistics report ${unique()}`, 'statistics', '2026-07-01T00:00:00.000Z', 'published')
    const annual = await create(`[Test] annual report ${unique()}`, 'annual', '2025-03-01T00:00:00.000Z', 'published')
    const draft = await create(`[Test] draft statistics report ${unique()}`, 'statistics', '2026-08-01T00:00:00.000Z', 'draft')
    const secret = `[Test] unpublished report words ${unique()}`
    const edit = await publisher.patch(`/api/reports/${statistics.id}?depth=0&draft=true`, { data: { summary: secret, _status: 'draft' } })
    expect(edit.status(), await edit.text()).toBe(200)

    const PAGE = '/resources/reports-and-publications'
    const list = await (await visitor.get(PAGE)).text()
    expect(list.indexOf(statistics.title)).toBeGreaterThan(-1)
    expect(list.indexOf(statistics.title)).toBeLessThan(list.indexOf(annual.title))
    for (const words of [draft.title, secret]) expect(list, words).not.toContain(words)
    const byType = await (await visitor.get(`${PAGE}?type=annual`)).text()
    expect(byType).toContain(annual.title)
    expect(byType).not.toContain(statistics.title)
    const byYear = await (await visitor.get(`${PAGE}?year=2026`)).text()
    expect(byYear).toContain(statistics.title)
    expect(byYear).not.toContain(annual.title)

    const reportPage = await visitor.get(`${PAGE}/${annual.slug}`)
    expect(reportPage.status()).toBe(200)
    const html = await reportPage.text()
    expect(html).toContain('Annual report')
    expect(html).toContain('/api/document-files/')
    expect((await visitor.get(`${PAGE}/${draft.slug}`)).status()).toBe(404)

    const stats = await (await visitor.get('/resources/statistics')).text()
    expect(stats).toContain(statistics.title)
    expect(stats).toContain('Download the data')
    for (const words of [annual.title, draft.title, secret]) expect(stats, words).not.toContain(words)

    const sitemap = await (await visitor.get('/sitemap.xml')).text()
    for (const slug of [statistics.slug, annual.slug]) expect(sitemap).toContain(`${PAGE}/${slug}<`)
    expect(sitemap).not.toContain(`${PAGE}/${draft.slug}<`)

    // In a browser: the filter form works, and a statistics report's page shows its infographic.
    await page.setExtraHTTPHeaders(visitorAddress())
    await page.goto(PAGE)
    await page.getByLabel('Type').selectOption('statistics')
    await page.getByRole('button', { name: 'Apply filters' }).click()
    await expect(page).toHaveURL(/type=statistics/)
    await expect(page.getByRole('heading', { name: /1 report matches your filters/ })).toBeVisible()
    await page.getByRole('link', { name: statistics.title }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(statistics.title)
    await expect(page.getByAltText('[Test] infographic').first()).toBeVisible()
    await expect(page.getByRole('link', { name: /Download the report/ })).toBeVisible()
  })
})

test.describe('Resources text pages (D-118)', () => {
  test('a published page shows its text, sections and related pages; a draft stays "being prepared"', async ({ page }) => {
    test.setTimeout(180_000)
    const section = (words: string) => ({ type: 'heading', tag: 'h2', version: 1, children: [{ type: 'text', version: 1, text: words }] })
    const paragraph = (words: string) => ({ type: 'paragraph', version: 1, children: [{ type: 'text', version: 1, text: words }] })
    const body = (...children: object[]) => ({ root: { type: 'root', version: 1, direction: null, format: '', indent: 0, children } })
    const create = async (slug: string, title: string, state: 'published' | 'draft') => {
      const response = await publisher.post(`/api/pages?depth=0${state === 'draft' ? '&draft=true' : ''}`, {
        data: {
          title,
          slug,
          summary: '[Test] page summary',
          body: body(section('Metering policy'), paragraph('[Test] metering words'), section('Meter faults'), paragraph('[Test] fault words')),
          _status: state,
        },
      })
      expect(response.status(), await response.text()).toBe(201)
      return (await response.json()).doc as { id: number }
    }
    const shown = await create('tariff-and-metering', '[Test] Tariff & Metering Information', 'published')
    const hidden = await create('useful-links', '[Test] Useful Links', 'draft')
    const secret = `[Test] unpublished resources words ${unique()}`
    const edit = await publisher.patch(`/api/pages/${shown.id}?depth=0&draft=true`, { data: { summary: secret, _status: 'draft' } })
    expect(edit.status(), await edit.text()).toBe(200)

    try {
      const sitemap = await (await visitor.get('/sitemap.xml')).text()
      expect(sitemap).toContain('/resources/tariff-and-metering<')
      expect(sitemap).not.toContain('/resources/useful-links<')
      const draftPage = await (await visitor.get('/resources/useful-links')).text()
      expect(draftPage).toContain('This section is being prepared')
      expect(draftPage).not.toContain('[Test] Useful Links')

      await page.setExtraHTTPHeaders(visitorAddress())
      await page.goto('/resources/tariff-and-metering')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('[Test] Tariff & Metering Information')
      await expect(page.getByText('[Test] metering words')).toBeVisible()
      expect(await page.content()).not.toContain(secret)
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0)
      const outline = page.getByRole('navigation', { name: 'On this page' })
      await outline.getByRole('link', { name: 'Meter faults' }).click()
      await expect(page).toHaveURL(/#meter-faults$/)
      const related = page.getByRole('region', { name: 'Related pages' })
      await expect(related.getByRole('link', { name: 'Energy Caps' })).toHaveAttribute('href', '/regulatory-instruments/energy-caps')
      await expect(related.getByRole('link', { name: 'Standards' })).toHaveAttribute('href', '/regulatory-instruments/standards')
    } finally {
      // Other specs on this database expect these addresses unpublished.
      for (const { id } of [shown, hidden]) await admin.delete(`/api/pages/${id}`)
    }
  })
})

test.describe('FAQs page (D-119)', () => {
  test('published questions show grouped by topic with anchors; drafts and newer draft words never show', async ({ page }) => {
    test.setTimeout(180_000)
    const topic = `[Test] topic ${unique()}`
    const create = async (title: string, order: number, state: 'published' | 'draft') => {
      const response = await publisher.post(`/api/faqs?depth=0${state === 'draft' ? '&draft=true' : ''}`, {
        data: { title, answer: text(`[Test] answer to ${title}`), topic, order, _status: state },
      })
      expect(response.status(), await response.text()).toBe(201)
      return (await response.json()).doc as { id: number; title: string }
    }
    const second = await create(`[Test] second question ${unique()}`, 20, 'published')
    const first = await create(`[Test] first question ${unique()}`, 10, 'published')
    const draft = await create(`[Test] draft question ${unique()}`, 5, 'draft')
    const secret = `[Test] unpublished answer words ${unique()}`
    const edit = await publisher.patch(`/api/faqs/${first.id}?depth=0&draft=true`, { data: { answer: text(secret), _status: 'draft' } })
    expect(edit.status(), await edit.text()).toBe(200)

    try {
      const html = await (await visitor.get('/faqs')).text()
      expect(html).toContain(topic)
      expect(html.indexOf(first.title)).toBeLessThan(html.indexOf(second.title))
      expect(html).toContain(`[Test] answer to ${first.title}`)
      for (const words of [draft.title, secret]) expect(html, words).not.toContain(words)

      const sitemap = await (await visitor.get('/sitemap.xml')).text()
      expect(sitemap).toContain('/faqs<')

      await page.setExtraHTTPHeaders(visitorAddress())
      await page.goto(`/faqs#faq-${second.id}`)
      await expect(page.locator(`#faq-${second.id}`)).toHaveText(second.title)
      await expect(page.getByRole('heading', { level: 2, name: topic })).toBeVisible()
    } finally {
      for (const { id } of [first, second, draft]) await admin.delete(`/api/faqs/${id}`)
    }
  })
})

test.describe('attached files on notices and news stories (D-157)', () => {
  const create = async (slug: 'announcements' | 'news', extra: Record<string, unknown> = {}) => {
    const response = await publisher.post(`/api/${slug}?depth=0`, {
      data: { ...COLLECTIONS[slug]!(`[Test] ${slug} with a file ${unique()}`), attachments: [fileId], _status: 'published', ...extra },
    })
    expect(response.status(), await response.text()).toBe(201)
    return ((await response.json()).doc as { slug: string }).slug
  }

  test('a notice shows its PDF open on a wide screen, with View and Download', async ({ page }) => {
    await page.goto(`/media-center/notices/${await create('announcements')}`)
    const preview = page.locator('iframe#attachment-preview-1')
    await expect(preview).toBeVisible()
    await expect(preview).toHaveAttribute('src', /^\/api\/document-files\/file\/.+\.pdf/)
    const details = page.getByRole('region', { name: 'Notice details' })
    const view = details.getByRole('link', { name: /^View PDF/ })
    await expect(details.getByRole('link', { name: /^Download PDF/ })).toHaveAttribute('download', '')
    const file = await visitor.get((await view.getAttribute('href'))!)
    expect(file.status()).toBe(200)
    expect(file.headers()['content-type']).toBe('application/pdf')
    // An attachment disposition would download the file instead of showing it.
    expect(file.headers()['content-disposition'] ?? '').not.toContain('attachment')
    // Beside the text, not above it.
    const box = (await details.boundingBox())!
    const article = (await page.getByRole('article').boundingBox())!
    expect(box.x).toBeGreaterThan(article.x + article.width - 1)
    expect((await (await axe(page)).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([])
  })

  test('on a phone the notice details and their buttons come before the text', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 })
    await page.goto(`/media-center/notices/${await create('announcements', { enquiries: { email: 'notices@example.com' } })}`)
    const details = page.getByRole('region', { name: 'Notice details' })
    await expect(details.getByRole('link', { name: /^View PDF/ })).toBeVisible()
    await expect(page.locator('iframe')).toHaveCount(0)
    const top = async (name: string) => (await page.getByRole('region', { name }).boundingBox())!.y
    const text = (await page.getByRole('article').boundingBox())!.y
    expect(await top('Notice details')).toBeLessThan(text)
    expect(await top('Questions?')).toBeGreaterThan(text)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
    expect((await (await axe(page)).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([])
  })

  test('a news story offers its files too', async ({ page }) => {
    await page.goto(`/media-center/news/${await create('news')}`)
    const details = page.getByRole('region', { name: 'Story details' })
    await expect(details.getByRole('link', { name: /^View PDF/ })).toBeVisible()
    await expect(details.getByRole('link', { name: /^Download PDF/ })).toBeVisible()
  })
})
