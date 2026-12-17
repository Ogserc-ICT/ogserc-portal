import { expect, test } from '@playwright/test'

// Search engine indexing (D-078): robots.txt, sitemap.xml, canonical links and link previews.
// Canonical links and the sitemap use SITE_URL, which CI and local runs set to the test address.
const siteUrl = (process.env.SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')

const metaContent = (html: string, attr: 'name' | 'property', key: string) =>
  html.match(new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`))?.[1]

const canonicalOf = (html: string) => html.match(/<link rel="canonical" href="([^"]*)"/)?.[1]

type JsonLd = Record<string, unknown>

/** Every structured data block on a page, parsed (D-125). */
const jsonLdOf = (html: string): JsonLd[] =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
    (m) => JSON.parse(m[1]) as JsonLd,
  )

const ofType = (blocks: JsonLd[], type: string) => blocks.find((block) => block['@type'] === type)

/** Addresses in structured data that point at this site (keys whose values are our own pages or files). */
const OWN_URL_KEYS = new Set(['url', 'item', '@id', 'logo', 'image', 'contentUrl', 'mainEntityOfPage'])
function ownUrls(value: unknown, key = ''): string[] {
  if (typeof value === 'string') return OWN_URL_KEYS.has(key) ? [value] : []
  if (Array.isArray(value)) return value.flatMap((v) => ownUrls(v, key))
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => ownUrls(v, k))
  return []
}

const sitemapUrls = async (request: import('@playwright/test').APIRequestContext) => {
  const response = await request.get('/sitemap.xml')
  expect(response.status()).toBe(200)
  return [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
}

test.describe('Search engines', () => {
  test('robots.txt allows the public site, keeps out staff routes and names the sitemap', async ({
    request,
  }) => {
    const response = await request.get('/robots.txt')
    expect(response.status()).toBe(200)
    const body = await response.text()
    expect(body).toContain('Allow: /')
    expect(body).toContain('Disallow: /admin')
    expect(body).toContain('Disallow: /api')
    expect(body).toContain(`Sitemap: ${siteUrl}/sitemap.xml`)
  })

  test('the sitemap lists public pages and content, never unfinished ones', async ({ request }) => {
    const urls = await sitemapUrls(request)
    expect(urls).toContain(siteUrl)
    expect(urls).toContain(`${siteUrl}/about`)
    expect(urls).toContain(`${siteUrl}/privacy-policy`)
    expect(urls.some((url) => url.startsWith(`${siteUrl}/media-center/news/`))).toBe(true)
    expect(urls.some((url) => url.startsWith(`${siteUrl}/media-center/notices/`))).toBe(true)
    expect(urls.some((url) => url.includes('/orders-and-directives/'))).toBe(true)
    expect(urls.filter((url) => /being-prepared|design-system/.test(url))).toEqual([])
    expect(new Set(urls).size).toBe(urls.length)
  })

  // Before launch, every public page has OGSERC's own text (RUNBOOK Section 11, D-151). Run against the
  // live site too (SITE_URL and the base address set to it) before launch.
  test('every sitemap page loads, may be indexed and names itself as the official address', async ({
    request,
  }) => {
    test.slow()
    for (const url of await sitemapUrls(request)) {
      const path = url.slice(siteUrl.length) || '/'
      const response = await request.get(path)
      expect(response.status(), path).toBe(200)
      const html = await response.text()
      expect(metaContent(html, 'name', 'robots') ?? '', path).not.toContain('noindex')
      // Placeholders are always bracketed ("[OGSERC to supply ...]", "[Sample ..."); real text can say
      // "licensed by OGSERC to supply electricity".
      expect(html, `${path}: placeholder text`).not.toMatch(/\[OGSERC to supply|\[Sample/)
      expect(canonicalOf(html), path).toBe(url)
      expect(metaContent(html, 'property', 'og:url'), path).toBe(url)

      const blocks = jsonLdOf(html)
      for (const own of ownUrls(blocks)) expect(own, `${path}: structured data address`).toMatch(new RegExp(`^${siteUrl}(/|#|$)`))
      if (path !== '/') {
        const trail = ofType(blocks, 'BreadcrumbList')?.itemListElement as JsonLd[] | undefined
        expect(trail?.[0]?.item, `${path}: breadcrumb structured data starts at Home`).toBe(siteUrl)
      }
    }
  })

  test('structured data describes the Commission, news stories and documents', async ({ request }) => {
    const home = jsonLdOf(await (await request.get('/')).text())
    expect(ofType(home, 'GovernmentOrganization')).toMatchObject({ name: 'Ogun State Electricity Regulatory Commission', alternateName: 'OGSERC', url: siteUrl })

    const urls = await sitemapUrls(request)
    const story = urls.find((url) => url.startsWith(`${siteUrl}/media-center/news/`))!
    const article = ofType(jsonLdOf(await (await request.get(story.slice(siteUrl.length))).text()), 'NewsArticle')
    expect(article).toMatchObject({ url: story, publisher: { name: 'Ogun State Electricity Regulatory Commission' } })
    expect(article?.headline).toBeTruthy()
    expect(article?.datePublished).toBeTruthy()

    const order = urls.find((url) => url.includes('/orders-and-directives/'))!
    const doc = ofType(jsonLdOf(await (await request.get(order.slice(siteUrl.length))).text()), 'DigitalDocument')
    expect(doc).toMatchObject({ url: order, encoding: { encodingFormat: 'application/pdf' } })
    expect(['Published', 'Superseded', 'Revoked']).toContain(doc?.creativeWorkStatus)
  })

  test('pages carry a link preview with title, description and image', async ({ request }) => {
    const html = await (await request.get('/about')).text()
    expect(metaContent(html, 'property', 'og:title')).toBeTruthy()
    expect(metaContent(html, 'property', 'og:description')).toBeTruthy()
    expect(metaContent(html, 'property', 'og:site_name')).toContain('OGSERC')
    expect(metaContent(html, 'property', 'og:image')).toMatch(/^https?:\/\/.+opengraph-image/)
    expect(metaContent(html, 'name', 'twitter:card')).toBe('summary_large_image')
  })

  test('a story or notice with its own image previews with it, keeping the site-wide values (D-126)', async ({ request }) => {
    for (const path of ['/media-center/news/ogserc-visits-nerc', '/media-center/notices/stakeholders-meeting-16-december-2026']) {
      const html = await (await request.get(path)).text()
      const image = metaContent(html, 'property', 'og:image') ?? ''
      expect(image, path).toMatch(new RegExp(`^${siteUrl}/api/media/file/`))
      expect(metaContent(html, 'name', 'twitter:image'), path).toBe(image)
      expect(metaContent(html, 'property', 'og:image:alt'), path).toBeTruthy()
      expect(metaContent(html, 'property', 'og:site_name'), path).toContain('OGSERC')
      expect(metaContent(html, 'property', 'og:title'), path).toMatch(/ \| OGSERC$/)
      expect(metaContent(html, 'property', 'og:url'), path).toBe(`${siteUrl}${path}`)
      expect(html.match(/<meta property="og:image" /g), `${path}: one preview image`).toHaveLength(1)
    }
    // A page without an image of its own keeps the site image.
    expect(metaContent(await (await request.get('/about')).text(), 'property', 'og:image')).toMatch(/opengraph-image/)
  })

  test('a filtered address still names the plain page as official', async ({ request }) => {
    const html = await (await request.get('/media-center/news?page=2')).text()
    expect(canonicalOf(html)).toBe(`${siteUrl}/media-center/news`)
  })

  test('the "being prepared" page stays out of search results', async ({ request }) => {
    const html = await (await request.get('/being-prepared')).text()
    expect(metaContent(html, 'name', 'robots')).toContain('noindex')
  })
})
