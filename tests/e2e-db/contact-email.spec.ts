import { createServer, type Server } from 'node:http'

import { expect, type Page, test } from '@playwright/test'

import { RULES } from '../../src/lib/auth/rate-limit'
import { axe } from '../e2e/support/axe'
import { visitorAddress } from './support/auth'

// The contact form sending for real, to a stand-in for Microsoft on this machine (D-156). The test
// server's GRAPH_* settings point there (playwright.db.config.ts). Nothing leaves the machine.
test.describe.configure({ mode: 'serial' })

const MIN_FILL_MS = 3_100
type Mail = { message: { subject: string; body: { content: string }; replyTo: unknown; toRecipients: { emailAddress: { address: string } }[] } }

let microsoft: Server
let mails: Mail[] = []
let sendStatus = 202

test.beforeAll(async () => {
  microsoft = createServer((req, res) => {
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', () => {
      if (req.url?.endsWith('/oauth2/v2.0/token')) {
        res.setHeader('Content-Type', 'application/json')
        return res.end(JSON.stringify({ access_token: 'made-up' }))
      }
      if (sendStatus === 202) mails.push(JSON.parse(body))
      res.statusCode = sendStatus
      res.end()
    })
  })
  const port = Number(new URL(process.env.E2E_GRAPH_ORIGIN!).port)
  await new Promise<void>((resolve, reject) => microsoft.once('error', reject).listen(port, '127.0.0.1', resolve))
})
test.afterAll(async () => {
  microsoft.closeAllConnections()
  await new Promise((resolve) => microsoft.close(resolve))
})
test.beforeEach(async ({ context }) => {
  mails = []
  sendStatus = 202
  // Each test is its own visitor, so tests never share a limit.
  await context.setExtraHTTPHeaders(visitorAddress())
})

async function fill(page: Page) {
  await page.getByLabel('Full name').fill('Test Visitor')
  await page.getByLabel('Email address').fill('visitor@example.com')
  await page.getByLabel('Subject').fill('Estimated bill')
  await page.getByRole('textbox', { name: 'Message (required)' }).fill('My bill looks estimated.')
}
const send = (page: Page) => page.getByRole('button', { name: 'Send message' }).click()
const thanks = (page: Page) => page.getByText('Thank you. Your message has been sent.')

test('a message reaches the inbox in Site settings, with replies going to the visitor', async ({ page }) => {
  await page.goto('/contact')
  const inbox = (await page.getByRole('region', { name: 'Head office' }).locator('a[href^="mailto:"]').textContent())!.trim()
  await fill(page)
  await page.waitForTimeout(MIN_FILL_MS)
  await send(page)
  await expect(thanks(page)).toBeVisible()
  expect(mails).toHaveLength(1)
  const { message } = mails[0]!
  expect(message.subject).toBe('[Website] Estimated bill')
  expect(message.body.content).toContain('My bill looks estimated.')
  expect(message.toRecipients.map((to) => to.emailAddress.address)).toEqual([inbox])
  expect(message.replyTo).toEqual([{ emailAddress: { name: 'Test Visitor', address: 'visitor@example.com' } }])
})

test('when Microsoft refuses, the visitor keeps the message and gets an email link', async ({ page }) => {
  sendStatus = 403
  await page.goto('/contact')
  await fill(page)
  await page.waitForTimeout(MIN_FILL_MS)
  await send(page)
  const notice = page.getByRole('status')
  await expect(notice).toContainText('Sorry, your message could not be sent.')
  await expect(notice).toBeFocused()
  await expect(notice.getByRole('link', { name: 'Email your message' })).toHaveAttribute('href', /My%20bill%20looks%20estimated/)
  await expect(page.getByRole('textbox', { name: 'Message (required)' })).toHaveValue('My bill looks estimated.')
  expect((await (await axe(page)).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([])
})

test('one visitor is stopped after the hourly limit', async ({ page }) => {
  await page.goto('/contact')
  // One token serves every send, so the test waits out the minimum time only once.
  const token = await page.locator('input[name="token"]').inputValue()
  await page.waitForTimeout(MIN_FILL_MS)
  const sendAnother = async () => {
    await page.goto('/contact')
    await fill(page)
    await page.locator('input[name="token"]').evaluate((el: HTMLInputElement, value) => { el.value = value }, token)
    await send(page)
  }
  for (let n = 1; n <= RULES.contactIp.limit; n++) {
    await sendAnother()
    await expect(thanks(page), `message ${n}`).toBeVisible()
  }
  await sendAnother()
  await expect(page.getByRole('status')).toContainText(/Too many messages .* Try again in \d+ minutes?\./)
  expect(mails).toHaveLength(RULES.contactIp.limit)
})
