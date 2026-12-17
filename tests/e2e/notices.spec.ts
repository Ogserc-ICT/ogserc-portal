import { expect, test, type Page } from '@playwright/test'
import { axe } from './support/axe'

// D-065: Media Center > Public Notices, and the registration notice of 26 October 2026.

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const LIST_PATH = '/media-center/notices'
const NOTICE_PATH = `${LIST_PATH}/commencement-of-operations-and-mandatory-registration`
const TITLE = 'Commencement of Operations and Mandatory Registration of Electricity Operators'
const MEETING_PATH = `${LIST_PATH}/stakeholders-meeting-16-december-2026`
const MEETING_TITLE = 'Stakeholders Engagement Meeting on the Draft Order, Wednesday 16 December 2026'

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

for (const path of [LIST_PATH, NOTICE_PATH, MEETING_PATH]) {
  test.describe(path, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(path)
    })

    test('has no WCAG 2.1 AA violations', async ({ page }) => {
      const results = await (await axe(page)).withTags(WCAG_21_AA).analyze()
      expect(results.violations).toEqual([])
    })

    test('does not scroll sideways at 360px', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 780 })
      expect(await sideways(page)).toBe(0)
    })
  })
}

test('the list links to the notice', async ({ page }) => {
  await page.goto(LIST_PATH)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Public Notices')
  await page.getByRole('link', { name: TITLE }).click()
  await expect(page).toHaveURL(new RegExp(`${NOTICE_PATH}$`))
})

test.describe('the registration notice', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(NOTICE_PATH)
  })

  test('shows the notice with its sections, as issued', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(TITLE)
    const notice = page.getByRole('article')
    await expect(notice.getByRole('heading', { level: 2 })).toHaveText([
      'The Commission has begun operations',
      'Who must register',
      'Key deadlines',
      'What to expect',
      'How to register',
      'Payment details',
    ])
    await expect(notice).toContainText('register within 60 days of 2 November 2026')
    await expect(notice).toContainText('Jide Onakoya, Chairman/CEO')
    // "licence" throughout, to match the Order (owner, 2026-11-01).
    await expect(notice).not.toContainText(/\blicense\b|\blicenses\b/)
  })

  test('shows both bank accounts digit for digit', async ({ page }) => {
    const payment = page.getByRole('region', { name: 'Payment details' })
    await expect(payment.getByRole('listitem')).toHaveCount(2)
    await expect(payment).toContainText('1313352257')
    await expect(payment).toContainText('Zenith Bank')
    await expect(payment).toContainText('0150934805')
    await expect(payment).toContainText('Sterling Bank')
  })

  test('links to the Order, the forms and the registration email', async ({ page }) => {
    await expect(
      page.getByRole('region', { name: TITLE }).getByRole('link', { name: 'OGSERC/ORD/2026/001' }),
    ).toHaveAttribute('href', '/regulatory-instruments/orders-and-directives/ogserc-ord-2026-001')
    await expect(page.getByRole('link', { name: 'Registration forms' })).toHaveAttribute(
      'href',
      '/regulatory-instruments/forms',
    )
    await expect(
      page.getByRole('article').getByRole('link', { name: 'registration@ogserc.org.ng' }).first(),
    ).toHaveAttribute('href', 'mailto:registration@ogserc.org.ng')
  })

  test('an unknown notice address is a 404', async ({ page }) => {
    const response = await page.goto(`${LIST_PATH}/no-such-notice`)
    expect(response?.status()).toBe(404)
  })
})

test('the Media Center menu links to Public Notices', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('banner').locator(`a[href="${LIST_PATH}"]`).first()).toHaveText(
    'Public Notices',
  )
})

// The stakeholders meeting of 16 December 2026 (migration 20261208_085100), kept as a record now it has
// been held (20261217_090000, D-150): the date, time and venue in a box above the text, then the
// agenda, who was invited and OGSERC's two flyers.
test.describe('the stakeholders meeting notice', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(MEETING_PATH)
  })

  test('shows the date, time and venue, then the notice', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(MEETING_TITLE)
    const details = page.getByRole('group', { name: 'Date, time and venue' })
    await expect(details).toContainText('Wednesday')
    await expect(details).toContainText('16 December 2026')
    await expect(details).toContainText('10:00 am to 3:00 pm')
    await expect(details).toContainText('AAE&T Limited (formerly Park Inn by Radisson)')
    const notice = page.getByRole('article')
    await expect(notice.getByText(/held a stakeholder meeting on Wednesday 16 December 2026/)).toBeVisible()
    await expect(notice.getByText(/invites you/)).toHaveCount(0)
    await expect(notice.getByRole('heading', { level: 2 })).toHaveText(['On the agenda', 'Who was invited', 'Partners', 'Flyers'])
    await expect(notice.getByRole('link', { name: 'Consultation Paper OGSERC/CP/2026/001' })).toHaveAttribute(
      'href',
      '/regulatory-instruments/consultation/ogserc-cp-2026-001',
    )
  })

  test('shows both flyers, described, each opening full size', async ({ page }) => {
    const flyers = page.getByRole('region', { name: 'Flyers' })
    await expect(flyers.getByRole('img')).toHaveCount(2)
    for (const img of await flyers.getByRole('img').all()) {
      await expect(img).toHaveAttribute('alt', /16 December 2026/)
      expect(await img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)
    }
    await expect(flyers.getByRole('link', { name: /Open full size/ })).toHaveCount(2)
  })

  test('is listed as held, and its homepage slide is gone', async ({ page }) => {
    await page.goto(LIST_PATH)
    await expect(page.getByRole('link', { name: MEETING_TITLE })).toHaveAttribute('href', MEETING_PATH)
    await expect(page.getByText(/OGSERC held a stakeholders meeting/)).toBeVisible()
    await page.goto('/')
    const hero = page.getByRole('region', { name: 'Highlights' })
    await expect(hero.locator(`a[href="${MEETING_PATH}"]`)).toHaveCount(0)
  })
})
