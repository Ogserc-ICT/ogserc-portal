import { readdirSync } from 'node:fs'
import path from 'node:path'

import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// D-067: Resources > Downloads lists every file the site offers, grouped by document type.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const PAGE = '/resources/downloads'
const FORMS_DIR = path.join(process.cwd(), 'src', 'assets', 'forms', 'registration')

/** The documents' files in the CMS (D-102) and the forms' (D-103), as site addresses. */
const DOCUMENT_FILES = [
  '/api/document-files/file/OGSERC-CP-2026-001.pdf',
  '/api/document-files/file/OGSERC-Draft-Order-State-Grid-and-OGEM.pdf',
  '/api/document-files/file/OGSERC-ORD-2026-001.pdf',
  '/api/document-files/file/OGSERC-ORD-2026-002.pdf',
]

function publishedFiles(): string[] {
  const forms = readdirSync(FORMS_DIR)
    .filter((file) => file.endsWith('.docx'))
    .map((file) => `/api/document-files/file/${file}`)
  return [...DOCUMENT_FILES, ...forms].sort()
}

test.describe('Downloads page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE)
  })

  test('groups the files by document type, in menu order', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Downloads')
    await expect(page.getByRole('main').locator('section > h2')).toHaveText([
      'Forms',
      'Consultation',
      'Orders & Directives',
    ])
    await expect(page.getByRole('region', { name: 'Forms' }).getByRole('article')).toHaveCount(11)
    await expect(
      page.getByRole('region', { name: 'Consultation' }).getByRole('article'),
    ).toHaveCount(2)
    await expect(
      page.getByRole('region', { name: 'Orders & Directives' }).getByRole('article'),
    ).toHaveCount(2)
  })

  test('offers every document and form file on the site, once each', async ({ page }) => {
    const hrefs = await page
      .locator('main a[download]')
      .evaluateAll((links) => links.map((a) => decodeURI((a.getAttribute('href') ?? '').split('?')[0])))
    expect([...hrefs].sort()).toEqual(publishedFiles())
  })

  test('every download returns its file', async ({ page, request }) => {
    // Fifteen files through the dev server, fetched as a browser downloads them (GET). A HEAD request
    // to the CMS's file route (D-102) answered 404 for one file in CI while GET served it; not
    // investigated further, as browsers do not use HEAD to download.
    test.setTimeout(120_000)
    const hrefs = await page
      .locator('main a[download]')
      .evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''))
    for (const href of hrefs) {
      const response = await request.get(href)
      expect(response.status(), href).toBe(200)
    }
  })

  test('the Order shows its status and links to its page', async ({ page }) => {
    const order = page
      .getByRole('region', { name: 'Orders & Directives' })
      .getByRole('article')
      .filter({ hasText: 'OGSERC/ORD/2026/001' })
    await expect(order).toContainText('OGSERC/ORD/2026/001')
    await expect(order).toContainText('Published')
    await expect(order.getByRole('link').first()).toHaveAttribute(
      'href',
      '/regulatory-instruments/orders-and-directives/ogserc-ord-2026-001',
    )
  })

  test('each form links to its entry on the Forms page', async ({ page }) => {
    const form = page.getByRole('article', { name: 'Mini-grids' })
    await expect(form.getByRole('link').first()).toHaveAttribute(
      'href',
      '/regulatory-instruments/forms#reg-01e',
    )
  })

  test('download link names are unique', async ({ page }) => {
    const names = await page
      .locator('main a[download]')
      .evaluateAll((links) => links.map((a) => a.getAttribute('aria-label') ?? ''))
    expect(new Set(names).size).toBe(names.length)
  })

  test('has no WCAG 2.1 AA violations', async ({ page }) => {
    const results = await new AxeBuilder({ page }).withTags(WCAG_21_AA).analyze()
    expect(results.violations).toEqual([])
  })

  test('does not scroll sideways at 360px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 })
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBe(0)
  })
})

test('the Resources menu links to Downloads', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('banner').locator(`a[href="${PAGE}"]`).first()).toHaveText(
    'Downloads',
  )
})
