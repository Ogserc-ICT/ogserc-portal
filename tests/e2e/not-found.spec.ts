import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// D-144: unknown addresses and missing items show the site's own 404 page, with the header, footer,
// a search box and useful links, and the 404 status.

for (const path of ['/no-such-page', '/media-center/no-such-section/deeper', '/media-center/news/no-such-story']) {
  test(`${path} shows the site's 404 page`, async ({ page }) => {
    const response = await page.goto(path)
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found')
    await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.getByRole('contentinfo')).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  })
}

test('the 404 page searches and links on', async ({ page }) => {
  await page.goto('/no-such-page')
  const main = page.getByRole('main')
  await expect(main.getByRole('link', { name: 'Homepage' })).toHaveAttribute('href', '/')
  await expect(main.getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '/contact')
  await main.getByRole('searchbox', { name: 'Search the website' }).fill('consultation')
  await main.getByRole('button', { name: 'Search' }).click()
  await expect(page).toHaveURL(/\/search\?q=consultation$/)
})

test('the 404 page passes axe in both themes', async ({ page }) => {
  await page.goto('/no-such-page')
  for (const theme of ['light', 'dark']) {
    await page.evaluate((value) => document.documentElement.setAttribute('data-theme', value), theme)
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(scan.violations, theme).toEqual([])
  }
})
