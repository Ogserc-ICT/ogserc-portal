import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// The Licensing & Registration page (FR-LICP-01 to FR-LICP-05, D-110). The Registration category and
// its details come from migrations (D-108, D-110), word for word from the Registration Form Selection
// Guide.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const PAGE = '/mandate/licensing-and-registration'
const REGISTRATION = `${PAGE}/registration`

for (const path of [PAGE, REGISTRATION]) {
  for (const width of [360, 1280]) {
    test(`${path} at ${width}px: no WCAG 2.1 AA violations and no sideways scrolling`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(path)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow).toBe(0)
      const results = await new AxeBuilder({ page }).withTags(WCAG_21_AA).analyze()
      expect(results.violations).toEqual([])
    })
  }
}

test('Registration is listed and chosen, with the guide’s words and its links', async ({ page }) => {
  await page.goto(PAGE)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Licensing & Registration')
  const nav = page.getByRole('navigation', { name: 'Licence categories' })
  await expect(nav.getByRole('link', { name: 'Registration' })).toHaveAttribute('aria-current', 'page')

  const details = page.getByRole('article', { name: 'Registration' })
  await expect(details).toContainText('Which form to file under the OGSERC Commencement and Registration Order, 2026 (Schedule 3 categories)')
  await expect(details).toContainText('One registration covers all your activities and locations in Ogun State (para 11(4)).')
  // No requirements checklist until OGSERC writes one.
  await expect(details.getByRole('heading', { name: 'Requirements' })).toHaveCount(0)
  await expect(details.getByRole('link', { name: 'View Application Forms' })).toHaveAttribute('href', '/regulatory-instruments/forms#forms-title')
  await expect(details.getByRole('link', { name: 'View the Registration Form Selection Guide' })).toHaveAttribute('href', '/regulatory-instruments/forms#guide-title')
  await expect(details.getByRole('link', { name: 'View registration fees' })).toHaveAttribute('href', '/regulatory-instruments/forms#guide-title')
})

test('the category’s own address shows the same details', async ({ page }) => {
  await page.goto(REGISTRATION)
  await expect(page.getByRole('article', { name: 'Registration' })).toContainText('para 11(4)')
  await page.getByRole('navigation', { name: 'Licence categories' }).getByRole('link', { name: 'Registration' }).click()
  await expect(page).toHaveURL(new RegExp(`${REGISTRATION}$`))
})

test('How to apply has the three steps, and the page links to the register, verification and fees', async ({ page }) => {
  await page.goto(PAGE)
  const steps = page.getByRole('region', { name: 'How to apply' }).getByRole('listitem')
  await expect(steps).toHaveCount(3)
  await expect(steps.nth(0)).toContainText('Select the licence type')
  await expect(steps.nth(1)).toContainText('Submit documents')
  await expect(steps.nth(1).getByRole('link', { name: 'How to submit' })).toHaveAttribute('href', '/regulatory-instruments/forms#how-to-submit')
  await expect(steps.nth(2)).toContainText('Receive approval')

  const related = page.getByRole('navigation', { name: 'Related' })
  await expect(related.getByRole('link', { name: 'See the licence register' })).toHaveAttribute('href', '/licences')
  await expect(related.getByRole('link', { name: 'Verify a licence, permit or registration' })).toHaveAttribute('href', '/licences/verify')
  await expect(related.getByRole('link', { name: 'View registration fees' })).toHaveAttribute('href', '/regulatory-instruments/forms#guide-title')
})

test('the anchors the Registration links point to exist on the Forms page', async ({ page }) => {
  await page.goto('/regulatory-instruments/forms')
  for (const id of ['forms-title', 'guide-title', 'how-to-submit']) await expect(page.locator(`#${id}`), id).toHaveCount(1)
})

test('an unknown category is a 404', async ({ page }) => {
  const response = await page.goto(`${PAGE}/no-such-category`)
  expect(response?.status()).toBe(404)
})

test('the Mandate menu links to the page', async ({ page }) => {
  await page.goto('/')
  // The menu is closed until opened, so check the address only.
  await expect(page.locator(`header a[href="${PAGE}"]`).first()).toHaveAttribute('href', PAGE)
})
