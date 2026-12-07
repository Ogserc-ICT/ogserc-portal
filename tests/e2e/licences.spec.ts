import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// The licence register, a licencee's profile and verification (FR-LIC-01 to FR-LIC-03, D-109).
// VERGE POWER LIMITED's registration is real, put in by a migration (D-108).

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const NAME = 'VERGE POWER LIMITED'
const NUMBER = 'OGSERC/REG/2026/F-DIS/0001'
const PROFILE = '/licences/verge-power-limited'

const PAGES = ['/licences', '/licences?q=verge&kind=registration', PROFILE, '/licences/verify', `/licences/verify?number=${encodeURIComponent(NUMBER)}`, '/licences/verify?number=NO%2FSUCH%2F1']

for (const path of PAGES) {
  test(`${path}: no WCAG 2.1 AA violations and no sideways scrolling at 360px`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 })
    await page.goto(path)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBe(0)
    const results = await new AxeBuilder({ page }).withTags(WCAG_21_AA).analyze()
    expect(results.violations).toEqual([])
  })
}

test('the register lists VERGE, and search finds it by name or by number in any case', async ({ page }) => {
  // The table shows from medium screens up; phones get cards (below).
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/licences')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Licence Register')
  const row = page.getByRole('table').getByRole('row', { name: new RegExp(NAME) })
  await expect(row.getByRole('cell')).toHaveText(['Registration', '', NUMBER, 'Current'])

  await page.getByLabel('Name or number').fill('ogserc/reg/2026/f-dis/0001')
  await page.getByRole('button', { name: 'Search' }).click()
  await expect(page).toHaveURL(/q=ogserc/)
  await expect(page.getByRole('heading', { name: /match(es)? your search/ })).toHaveText('1 entry matches your search')

  await page.goto('/licences?q=no-such-company')
  await expect(page.getByText('No entries match.')).toBeVisible()
  await page.getByRole('link', { name: 'Clear search' }).click()
  await expect(page).toHaveURL(/\/licences$/)
})

test('on a phone each entry is a card linking to the profile', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/licences')
  await expect(page.getByRole('table')).toBeHidden()
  await page.getByRole('listitem').getByRole('link', { name: NAME }).click()
  await expect(page).toHaveURL(new RegExp(`${PROFILE}$`))
})

test('the profile shows the registration and its details', async ({ page }) => {
  await page.goto(PROFILE)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(NAME)
  const registration = page.getByRole('article', { name: `Registration, ${NUMBER}` })
  await expect(registration).toContainText('Issued by')
  await expect(registration).toContainText('OGSERC')
  await expect(registration).toContainText('Current')
})

test('an unknown licencee is a 404', async ({ page }) => {
  const response = await page.goto('/licences/no-such-licencee')
  expect(response?.status()).toBe(404)
})

test('verification says VERGE’s number is valid, whatever its spaces and letter case', async ({ page }) => {
  await page.goto('/licences/verify')
  await page.getByLabel('Licence, permit or registration number').fill(' ogserc/reg/2026/f-dis/ 0001 ')
  await page.getByRole('button', { name: 'Verify' }).click()
  const answer = page.getByRole('region', { name: 'Valid' })
  await expect(answer).toContainText(`It is held by ${NAME}.`)
  await expect(answer).toContainText(NUMBER)
  await expect(answer).toContainText('Checked against OGSERC’s published register on')
})

test('verification says plainly when no published authorisation has the number', async ({ page }) => {
  await page.goto('/licences/verify?number=OGSERC%2FREG%2F2026%2FF-DIS%2F9999')
  const answer = page.getByRole('region', { name: 'No match found' })
  await expect(answer).toContainText('OGSERC/REG/2026/F-DIS/9999')
})

test('the utility bar and footer open the register', async ({ page }) => {
  await page.goto('/')
  // Below lg the utility links sit in the menu drawer (D-036), so check the address only.
  await expect(page.locator('nav[aria-label="Utility"] a', { hasText: 'Licences' }).first()).toHaveAttribute('href', '/licences')
  await page.getByRole('contentinfo').getByRole('link', { name: 'Licences & Permits' }).click()
  await expect(page).toHaveURL(/\/licences$/)
})
