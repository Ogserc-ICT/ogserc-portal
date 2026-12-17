import { expect, test, type Page } from '@playwright/test'

// Critical visitor journeys (Step 12, tests/README.md): each starts on the homepage and gets there
// by clicking, as a visitor does, through the menu on a phone and the menu bar on a desktop. The
// pages along the way have their own detailed specs; these prove the links between them hold.

const isPhone = (page: Page) => page.getByRole('button', { name: 'Menu', exact: true }).isVisible()
const drawer = (page: Page) => page.getByRole('dialog', { name: 'Menu' })

/** Opens a page from a menu group: the menu bar's dropdown, or the phone menu's section. */
async function openFromMenu(page: Page, group: string, link: string) {
  if (await isPhone(page)) {
    await page.getByRole('button', { name: 'Menu', exact: true }).click()
    await drawer(page).getByRole('button', { name: group }).click()
    await drawer(page).getByRole('link', { name: link, exact: true }).click()
  } else {
    const bar = page.getByRole('navigation', { name: 'Main' })
    await bar.getByRole('button', { name: group }).click()
    await bar.getByRole('link', { name: link, exact: true }).click()
  }
}

/** Opens a utility link: the utility bar on a desktop, the phone menu on a phone. */
async function openUtility(page: Page, link: string) {
  if (await isPhone(page)) {
    await page.getByRole('button', { name: 'Menu', exact: true }).click()
    await drawer(page).getByRole('link', { name: link, exact: true }).click()
  } else {
    await page.getByRole('navigation', { name: 'Utility' }).getByRole('link', { name: link, exact: true }).click()
  }
}

const heading = (page: Page) => page.getByRole('heading', { level: 1 })

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('finding and downloading an order: menu, category, document, PDF', async ({ page, request }) => {
  await openFromMenu(page, 'Regulatory Instruments', 'Orders & Directives')
  await expect(page).toHaveURL(/\/regulatory-instruments\/orders-and-directives$/)
  await page.getByRole('link', { name: /Transitional Adoption of NERC Regulatory Instruments/ }).first().click()
  await expect(page).toHaveURL(/\/ogserc-ord-2026-002$/)
  await expect(heading(page)).toContainText('Transitional Adoption')
  const download = page.getByRole('link', { name: 'Download PDF of OGSERC/ORD/2026/002' }).first()
  const href = await download.getAttribute('href')
  const file = await request.get(href!)
  expect(file.status()).toBe(200)
  expect(file.headers()['content-type']).toContain('application/pdf')
})

test('checking a licence: Licences link, register, verification form, answer', async ({ page }) => {
  await openUtility(page, 'Licences')
  await expect(page).toHaveURL(/\/licences$/)
  await page.getByRole('main').getByRole('link', { name: 'Verify a Licence', exact: true }).click()
  await expect(page).toHaveURL(/\/licences\/verify$/)
  await page.getByLabel('Licence, permit or registration number').fill('OGSERC/REG/2026/F-DIS/0001')
  await page.getByRole('button', { name: 'Verify' }).click()
  await expect(page.getByRole('region', { name: 'Valid' })).toContainText('VERGE POWER LIMITED')
})

test('the tariff lookup: menu, Energy Caps', async ({ page }) => {
  await openFromMenu(page, 'Regulatory Instruments', 'Energy Caps')
  await expect(page).toHaveURL(/\/regulatory-instruments\/energy-caps$/)
  await expect(heading(page)).toBeVisible()
})

test('the contact form: utility link, form, errors listed', async ({ page }) => {
  await openUtility(page, 'Contact Us')
  await expect(page).toHaveURL(/\/contact$/)
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.getByRole('heading', { name: 'There is a problem' })).toBeVisible()
})

test('searching: utility link, words, a result', async ({ page }) => {
  await openUtility(page, 'Search')
  await expect(page).toHaveURL(/\/search/)
  const box = page.getByRole('searchbox', { name: 'Search for' })
  await box.fill('consultation')
  await box.press('Enter')
  await expect(page.getByRole('status')).toContainText(/\d+ results? for/)
  const first = page.locator('main h3 a').first()
  await first.click()
  await expect(heading(page)).toBeVisible()
  await expect(page).not.toHaveURL(/\/search/)
})
