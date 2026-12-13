import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// The Licensing & Registration page (FR-LICP-01 to FR-LICP-06, D-110, D-142). The Registration category and
// its details come from migrations (D-108, D-110), word for word from the Registration Form Selection
// Guide.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const PAGE = '/mandate/licensing-and-registration'
const REGISTRATION = `${PAGE}/registration`

const PACK = `${PAGE}?activity=reg-01c#register`

for (const path of [PAGE, REGISTRATION, PACK]) {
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

test.describe('Operator registration guide, with plain links (FR-LICP-06, D-128)', () => {
  test.use({ javaScriptEnabled: false })

  test('lists the activities A to K from the registration forms, each with its fee', async ({ page }) => {
    await page.goto(PAGE)
    const guide = page.getByRole('region', { name: 'Which best describes you?' })
    const activities = guide.getByRole('list', { name: 'Activities' }).getByRole('link')
    await expect(activities).toHaveCount(11)
    const c = activities.nth(2)
    await expect(c).toHaveAccessibleName(/^Category C: .*, fee ₦500,000$/)
    await expect(c).toHaveAttribute('href', `${PAGE}?activity=reg-01c#register`)
    await expect(guide.locator('[aria-current="step"]')).toContainText('Choose')
    await expect(guide).toContainText('Rules for choosing')
  })

  test('choosing an activity shows its pack: form, fee and accounts, and how to submit', async ({ page }) => {
    await page.goto(PAGE)
    await page.getByRole('list', { name: 'Activities' }).getByRole('link').nth(2).click()
    await expect(page).toHaveURL(/\?activity=reg-01c#register$/)
    const pack = page.getByRole('region', { name: 'Your registration pack' })
    await expect(pack).toContainText('Category C')
    await expect(pack.getByRole('link', { name: /^Download REG-01C \(/ })).toHaveAttribute('href', /REG-01C/)
    await expect(pack.getByRole('heading', { name: 'Step 2: Pay ₦500,000' })).toBeVisible()
    await expect(pack.getByRole('heading', { name: 'Step 3: Submit your form' })).toBeVisible()
    await expect(pack).toContainText('registration@ogserc.org.ng')
    await expect(pack.locator('[aria-current="step"]')).toContainText('Download and pay')

    await pack.getByRole('link', { name: 'Change activity' }).click()
    await expect(page).toHaveURL(new RegExp(`${PAGE}#register$`))
    await expect(page.getByRole('region', { name: 'Which best describes you?' })).toBeVisible()
  })

  test('an unknown activity shows the list', async ({ page }) => {
    await page.goto(`${PAGE}?activity=no-such-form`)
    await expect(page.getByRole('region', { name: 'Which best describes you?' })).toBeVisible()
  })

  test('the category page keeps the guide on its own address', async ({ page }) => {
    await page.goto(REGISTRATION)
    await expect(page.getByRole('list', { name: 'Activities' }).getByRole('link').first()).toHaveAttribute(
      'href',
      `${REGISTRATION}?activity=reg-01a#register`,
    )
  })
})
