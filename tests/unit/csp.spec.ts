import { expect, test } from '@playwright/test'

import {
  buildPolicy,
  createNonce,
  CSP_ENFORCED,
  CSP_HEADER,
  FRAME_SOURCES,
  MAX_PER_REQUEST,
  parseReports,
  withoutQuery,
} from '../../src/lib/security/csp'

// The Content Security Policy and the reports browsers send about it (D-149). The pages themselves
// are checked in tests/e2e/csp.spec.ts.

const directive = (policy: string, name: string) =>
  policy
    .split('; ')
    .find((d) => d.startsWith(`${name} `))
    ?.split(' ')
    .slice(1)

test.describe('the policy', () => {
  test('is Report-Only until a clean week of reports (D-149)', () => {
    expect(CSP_ENFORCED).toBe(false)
    expect(CSP_HEADER).toBe('Content-Security-Policy-Report-Only')
  })

  test('nonces are 128 random bits and never repeat', () => {
    const nonces = new Set(Array.from({ length: 200 }, createNonce))
    expect(nonces.size).toBe(200)
    for (const nonce of nonces) expect(atob(nonce)).toHaveLength(16)
  })

  test('scripts run only with the nonce, and never inline or from another site', () => {
    const script = directive(buildPolicy({ nonce: 'abc' }), 'script-src')
    expect(script).toEqual(["'self'", "'nonce-abc'", "'strict-dynamic'"])
    expect(directive(buildPolicy({ nonce: 'abc', dev: true }), 'script-src')).toContain("'unsafe-eval'")
  })

  test('locks down plugins, base, forms and framing, and names the report endpoint', () => {
    const policy = buildPolicy({ nonce: 'abc' })
    expect(directive(policy, 'object-src')).toEqual(["'none'"])
    expect(directive(policy, 'base-uri')).toEqual(["'self'"])
    expect(directive(policy, 'form-action')).toEqual(["'self'"])
    expect(directive(policy, 'frame-ancestors')).toEqual(["'self'"])
    expect(directive(policy, 'connect-src')).toEqual(["'self'"])
    expect(directive(policy, 'report-uri')).toEqual(['/api/csp-report'])
    expect(directive(policy, 'report-to')).toBeUndefined()
  })

  test('frames only our pages, the office map and the two video sites', () => {
    expect(directive(buildPolicy({ nonce: 'abc' }), 'frame-src')).toEqual(["'self'", ...FRAME_SOURCES])
    for (const source of FRAME_SOURCES) expect(source).toMatch(/^https:\/\/[a-z.-]+$/)
  })
})

test.describe('reports', () => {
  const legacy = (report: Record<string, unknown>) => JSON.stringify({ 'csp-report': report })

  test('reads the report-uri format', () => {
    const [v] = parseReports(
      legacy({
        'document-uri': 'https://ogserc.org.ng/search?q=my+name',
        'effective-directive': 'script-src-elem',
        'blocked-uri': 'https://evil.example/x.js?token=1',
        'source-file': 'https://ogserc.org.ng/_next/static/chunks/a.js?v=2',
        'line-number': 12,
      }),
    )
    expect(v).toEqual({
      directive: 'script-src-elem',
      blocked: 'https://evil.example/x.js',
      page: 'https://ogserc.org.ng/search',
      source: 'https://ogserc.org.ng/_next/static/chunks/a.js',
      line: 12,
    })
  })

  test('reads the Reporting API format and ignores other report types', () => {
    const body = JSON.stringify([
      { type: 'csp-violation', body: { documentURL: 'https://ogserc.org.ng/', effectiveDirective: 'script-src-elem', blockedURL: 'inline', sample: 'alert(1)' } },
      { type: 'deprecation', body: { id: 'x' } },
    ])
    expect(parseReports(body)).toEqual([
      { directive: 'script-src-elem', blocked: 'inline', page: 'https://ogserc.org.ng/', sample: 'alert(1)' },
    ])
  })

  test('gives nothing for bodies that are not reports', () => {
    for (const body of ['', 'not json', '{}', '[]', 'null', '{"csp-report": 5}', '[{"type":"csp-violation"}]', legacy({})]) {
      expect(parseReports(body)).toEqual([])
    }
  })

  test('cannot forge log lines and stays short', () => {
    const [v] = parseReports(legacy({ 'effective-directive': 'img-src', 'blocked-uri': `data\n[csp-report] fake${'x'.repeat(500)}`, 'script-sample': 'y'.repeat(100) }))
    expect(v.blocked).not.toMatch(/[\n\r]/)
    expect(v.blocked.length).toBeLessThanOrEqual(200)
    expect(v.sample).toHaveLength(40)
  })

  test('reads at most a fixed number of violations from one request', () => {
    const many = Array.from({ length: 50 }, () => ({ type: 'csp-violation', body: { effectiveDirective: 'img-src', blockedURL: 'data' } }))
    expect(parseReports(JSON.stringify(many))).toHaveLength(MAX_PER_REQUEST)
  })

  test('drops query strings and fragments from addresses', () => {
    expect(withoutQuery('https://a.example/p?q=1#f')).toBe('https://a.example/p')
    expect(withoutQuery('/search?q=x')).toBe('/search')
    expect(withoutQuery('eval')).toBe('eval')
  })
})

test('the admin panel uses its own avatar, not Gravatar, so no staff email hash leaves the site', async () => {
  const { default: configPromise } = await import('../../src/payload.config')
  expect((await configPromise).admin.avatar).toBe('default')
})
