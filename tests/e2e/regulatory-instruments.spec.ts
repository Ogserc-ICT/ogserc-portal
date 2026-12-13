import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Step 6 slice 3 (D-104): the Regulatory Instruments overview with filters (FR-DOC-04), one page
// design for every category (FR-DOC-01, FR-DOC-03), the Codes page (FR-CODE-01) and the menu's
// eleven categories all live. The filters are a plain form, so they are tested without JavaScript.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const OVERVIEW = '/regulatory-instruments'
const ORDER_REF = 'OGSERC/ORD/2026/001'

const results = (page: Page) => page.getByRole('region', { name: /documents/ })
const cards = (page: Page) => results(page).getByRole('article')

test.describe('Regulatory Instruments overview', () => {
  test('lists every document with its category, newest first', async ({ page }) => {
    await page.goto(OVERVIEW)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Regulatory Instruments')
    await expect(results(page).getByRole('heading', { level: 2 })).toHaveText(
      /^All documents: \d+ documents$/,
    )
    const order = cards(page).filter({ hasText: ORDER_REF })
    await expect(order.getByText('Orders & Directives', { exact: true })).toBeVisible()
    const dates = await cards(page)
      .locator('time')
      .evaluateAll((els) => els.map((el) => el.getAttribute('datetime') ?? ''))
    expect(dates.length).toBeGreaterThan(1)
    expect(dates).toEqual([...dates].sort().reverse())
  })

  test('marks "All instruments" as the current page in the category list', async ({ page }) => {
    await page.goto(OVERVIEW)
    const nav = page.getByRole('navigation', { name: 'Instrument types' })
    await expect(nav.locator('[aria-current="page"]')).toHaveText('All instruments')
  })

  test('has no WCAG 2.1 AA violations', async ({ page }) => {
    await page.goto(OVERVIEW)
    const scan = await new AxeBuilder({ page }).withTags(WCAG_21_AA).analyze()
    expect(scan.violations).toEqual([])
  })
})

test.describe('Overview filters without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('filtering by category puts the choice in the address and keeps it selected', async ({
    page,
  }) => {
    await page.goto(OVERVIEW)
    await page.getByLabel('Category').selectOption('orders-and-directives')
    await page.getByRole('button', { name: 'Apply filters' }).click()
    await expect(page).toHaveURL(/[?&]category=orders-and-directives/)
    await expect(page.getByLabel('Category')).toHaveValue('orders-and-directives')
    await expect(results(page).getByRole('heading', { level: 2 })).toHaveText(/match your filters$/)
    const labels = await cards(page).getByText('Orders & Directives', { exact: true }).count()
    expect(labels).toBe(await cards(page).count())
    await expect(page.getByRole('link', { name: 'Clear filters' })).toHaveAttribute(
      'href',
      OVERVIEW,
    )
  })

  test('oldest first reverses the order', async ({ page }) => {
    await page.goto(`${OVERVIEW}?sort=oldest`)
    const dates = await cards(page)
      .locator('time')
      .evaluateAll((els) => els.map((el) => el.getAttribute('datetime') ?? ''))
    expect(dates).toEqual([...dates].sort())
  })

  test('a filter with no match says so', async ({ page }) => {
    await page.goto(`${OVERVIEW}?year=1999`)
    await expect(page.getByText('No documents match these filters.')).toBeVisible()
    await expect(page.getByLabel('Year')).toHaveValue('1999')
  })

  test('unknown values are ignored rather than failing', async ({ page }) => {
    const response = await page.goto(`${OVERVIEW}?category=nonsense&status=draft&sort=sideways`)
    expect(response?.status()).toBe(200)
    await expect(results(page).getByRole('heading', { level: 2 })).toHaveText(/^All documents:/)
  })
})

// D-140: the list search box, a plain GET form on the overview and every category page.
test.describe('List search without JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  const LIST = `${OVERVIEW}/orders-and-directives`

  test('a category page keeps only the documents with every word', async ({ page }) => {
    await page.goto(LIST)
    await page.getByLabel('Search documents').fill('transitional NERC')
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await expect(page).toHaveURL(/[?&]q=transitional\+NERC/)
    await expect(page.getByLabel('Search documents')).toHaveValue('transitional NERC')
    const found = page.getByRole('main').getByRole('article')
    await expect(found).toHaveCount(1)
    await expect(found).toContainText('OGSERC/ORD/2026/002')
    await expect(page.getByText('1 document match “transitional NERC”')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Clear search' })).toHaveAttribute('href', LIST)
  })

  test('a search with no match says so', async ({ page }) => {
    await page.goto(`${LIST}?q=zzzz`)
    await expect(page.getByText('No documents match your search.')).toBeVisible()
  })

  test('the overview searches and filters in one form', async ({ page }) => {
    await page.goto(`${OVERVIEW}?q=registration&category=orders-and-directives`)
    await expect(page.getByLabel('Search documents')).toHaveValue('registration')
    await expect(page.getByLabel('Category')).toHaveValue('orders-and-directives')
    await expect(page.locator('#results-title')).toHaveText(/match your filters$/)
    await expect(page.getByRole('main').getByRole('article').filter({ hasText: ORDER_REF })).toHaveCount(1)
  })
})

test.describe('Category pages', () => {
  test('a category with no documents yet says so and is marked current', async ({ page }) => {
    await page.goto(`${OVERVIEW}/manuals`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Manuals')
    await expect(
      page.getByText('No documents have been published in this category yet.'),
    ).toBeVisible()
    const nav = page.getByRole('navigation', { name: 'Instrument types' })
    await expect(nav.locator('[aria-current="page"]')).toHaveAccessibleName('Manuals')
    const scan = await new AxeBuilder({ page }).withTags(WCAG_21_AA).analyze()
    expect(scan.violations).toEqual([])
  })

  test('the Codes page loads', async ({ page }) => {
    const response = await page.goto(`${OVERVIEW}/codes`)
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Codes')
  })

  test('an unknown category, or a document under the wrong category, is a 404', async ({
    request,
  }) => {
    expect((await request.get(`${OVERVIEW}/not-a-category`)).status()).toBe(404)
    expect((await request.get(`${OVERVIEW}/codes/ogserc-ord-2026-001`)).status()).toBe(404)
  })

  test('every Regulatory Instruments menu entry is a live page', async ({ page, request }) => {
    await page.goto('/')
    const hrefs = await page
      .locator('[data-menu-id="regulatory-instruments"] a[href]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
    const unique = [...new Set(hrefs)]
    expect(unique).toHaveLength(11)
    for (const href of unique) {
      expect(href).toMatch(/^\/regulatory-instruments\/[a-z-]+$/)
      expect((await request.get(href)).status(), href).toBe(200)
    }
  })
})
