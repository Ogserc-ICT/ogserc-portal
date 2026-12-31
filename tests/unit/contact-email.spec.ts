import { expect, test } from '@playwright/test'

import { RULES, type RuleName } from '../../src/lib/auth/rate-limit'
import { deliverEnquiry, enquiryEmail } from '../../src/lib/contact/deliver'
import type { EnquiryValues } from '../../src/lib/contact/enquiry'
import { type SendResult, sendGraphMail, type TextEmail } from '../../src/lib/email/graph'
import { graphSettings } from '../../src/lib/email/graph-settings'
import { checkServerEnv } from '../../src/lib/env'

// Contact form email through Microsoft Graph (D-156), without a network or database. The real
// form, server and Postgres limits are checked in tests/e2e-db/contact-email.spec.ts.

const KEY = 'made-up-client-key'
const env = {
  GRAPH_TENANT_ID: 'tenant-id',
  GRAPH_CLIENT_ID: 'client-id',
  GRAPH_CLIENT_SECRET: KEY,
  EMAIL_FROM: 'website@example.org',
}
const values: EnquiryValues = {
  name: 'Test Visitor',
  email: 'visitor@example.com',
  phone: '',
  subject: 'Estimated bill',
  location: 'Abeokuta',
  enquiryType: 'Consumer complaint',
  message: 'Line one\nLine two',
}
const email = enquiryEmail(values, 'info@example.org')
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })

test.describe('settings', () => {
  test('all four switch sending on, to Microsoft only', () => {
    expect(graphSettings(env)).toMatchObject({
      from: 'website@example.org',
      loginOrigin: 'https://login.microsoftonline.com',
      graphOrigin: 'https://graph.microsoft.com',
    })
    expect(graphSettings({})).toBeUndefined()
    expect(graphSettings({ EMAIL_FROM: 'website@example.org' })).toBeUndefined()
  })

  test('half set: a startup warning that names what is missing and shows no value', () => {
    const { errors, warnings } = checkServerEnv({ ...env, GRAPH_CLIENT_ID: ' ' })
    const warning = warnings.find((line) => line.includes('Contact form email'))
    expect(warning).toContain('GRAPH_CLIENT_ID')
    expect(warning).not.toContain(KEY)
    expect(errors.join()).not.toContain('GRAPH')
  })

  test('the test address must be http on this machine: anything else stops the server and sends nothing', () => {
    expect(graphSettings({ ...env, GRAPH_TEST_ORIGIN: 'http://localhost:3190/x' })).toMatchObject({ loginOrigin: 'http://localhost:3190' })
    for (const GRAPH_TEST_ORIGIN of ['https://example.org', 'http://localhost.example.org', 'http://localhost@example.org', 'nonsense']) {
      expect(graphSettings({ ...env, GRAPH_TEST_ORIGIN }), GRAPH_TEST_ORIGIN).toBeUndefined()
      expect(checkServerEnv({ GRAPH_TEST_ORIGIN }).errors.join(), GRAPH_TEST_ORIGIN).toContain('GRAPH_TEST_ORIGIN')
    }
  })
})

test.describe('sending', () => {
  const settings = graphSettings(env)
  if (!settings || 'missing' in settings) throw new Error('settings')

  /** Answers each request in turn and records it. */
  function answers(...replies: (Response | Error)[]) {
    const calls: { url: string; init: RequestInit }[] = []
    const request = (async (url: string, init: RequestInit) => {
      calls.push({ url, init })
      const reply = replies.shift()
      if (!reply || reply instanceof Error) throw reply ?? new Error('unexpected request')
      return reply
    }) as typeof fetch
    return { calls, request }
  }

  test('signs in, then sends plain text from the mailbox with replies going to the visitor', async () => {
    const { calls, request } = answers(json(200, { access_token: 'made-up' }), new Response(null, { status: 202 }))
    expect(await sendGraphMail(settings, email, request)).toEqual({ ok: true })
    expect(calls.map(({ url }) => url)).toEqual([
      'https://login.microsoftonline.com/tenant-id/oauth2/v2.0/token',
      'https://graph.microsoft.com/v1.0/users/website%40example.org/sendMail',
    ])
    const sent = JSON.parse(String(calls[1]!.init.body))
    expect(sent.saveToSentItems).toBe(false)
    expect(sent.message.subject).toBe('[Website] Consumer complaint: Estimated bill')
    expect(sent.message.body.contentType).toBe('Text')
    expect(sent.message.body.content).toContain('Line one\nLine two')
    expect(sent.message.body.content).not.toContain('Phone number')
    expect(sent.message.toRecipients).toEqual([{ emailAddress: { address: 'info@example.org' } }])
    expect(sent.message.replyTo).toEqual([{ emailAddress: { name: 'Test Visitor', address: 'visitor@example.com' } }])
  })

  test('failures give the step and code only, never the key, the message or Microsoft’s full text', async () => {
    const cases: [(Response | Error)[], string][] = [
      [[json(401, { error: 'invalid_client', error_codes: [7000222], error_description: `expired ${KEY}` })], 'sign-in answered 401 (7000222)'],
      [[json(200, {})], 'sign-in gave no token'],
      [[json(200, { access_token: 'x' }), json(403, { error: { code: 'ErrorAccessDenied', message: 'visitor@example.com' } })], 'sendMail answered 403 (ErrorAccessDenied)'],
      [[json(200, { access_token: 'x' }), json(500, { error: { code: 'has spaces visitor@example.com' } })], 'sendMail answered 500'],
      [[new Error(KEY)], 'sign-in could not be reached'],
      [[json(200, { access_token: 'x' }), new Error(KEY)], 'sendMail could not be reached'],
      [
        [json(200, { access_token: 'x' }), new Error(KEY, { cause: { code: 'ETIMEDOUT' } })],
        'sendMail could not be reached (ETIMEDOUT)',
      ],
      [[new Error(KEY, { cause: { code: `failed: ${KEY}` } })], 'sign-in could not be reached'],
    ]
    for (const [replies, reason] of cases) {
      expect(await sendGraphMail(settings, email, answers(...replies).request)).toEqual({ ok: false, reason })
    }
  })
})

test.describe('delivery', () => {
  const now = new Date('2026-12-27T10:00:00Z')

  function setup(counts: Partial<Record<RuleName, number>> = {}, result: SendResult = { ok: true }) {
    const sent: TextEmail[] = []
    const lines: string[] = []
    return {
      sent,
      lines,
      deps: {
        inbox: 'info@example.org',
        address: '10.1.2.3',
        hit: async (rule: RuleName) => ({ count: counts[rule] ?? 1, resetAt: new Date(now.getTime() + 90_000) }),
        send: async (message: TextEmail) => (sent.push(message), result),
        log: (line: string) => void lines.push(line),
        now: () => now,
      },
    }
  }

  test('a message within the limits is sent once, and nothing is logged', async () => {
    const { deps, sent, lines } = setup({ contactIp: RULES.contactIp.limit, contactAll: RULES.contactAll.limit })
    expect(await deliverEnquiry(values, deps)).toEqual({ status: 'sent' })
    expect(sent).toHaveLength(1)
    expect(lines).toEqual([])
  })

  test('over the visitor’s limit: not sent, with the minutes left', async () => {
    const { deps, sent } = setup({ contactIp: RULES.contactIp.limit + 1 })
    expect(await deliverEnquiry(values, deps)).toEqual({ status: 'limited', minutes: 2 })
    expect(sent).toEqual([])
  })

  test('over the whole site’s limit, no inbox, unreadable limits or a failed send: "failed", one safe log line', async () => {
    const flood = setup({ contactAll: RULES.contactAll.limit + 1 })
    const noInbox = setup()
    noInbox.deps.inbox = ''
    const noLimits = setup()
    noLimits.deps.hit = async () => { throw new Error('visitor@example.com') }
    const refused = setup({}, { ok: false, reason: 'sendMail answered 403' })
    for (const { deps, lines } of [flood, noInbox, noLimits, refused]) {
      expect(await deliverEnquiry(values, deps)).toEqual({ status: 'failed' })
      expect(lines).toHaveLength(1)
      expect(lines[0]).toMatch(/^\[contact-email\] /)
      expect(lines[0]).not.toMatch(/visitor|Line one|Estimated|10\.1\.2\.3/i)
    }
    expect([...flood.sent, ...noInbox.sent, ...noLimits.sent]).toEqual([])
  })

  test('not set up: unavailable, and nothing is counted', async () => {
    const { deps } = setup()
    let hits = 0
    const counted = async (rule: RuleName) => (hits++, deps.hit(rule))
    expect(await deliverEnquiry(values, { ...deps, send: undefined, hit: counted })).toEqual({ status: 'unavailable' })
    expect(hits).toBe(0)
  })
})
