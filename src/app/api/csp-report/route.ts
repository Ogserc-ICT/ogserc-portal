import type { PayloadRequest } from 'payload'

import { cms } from '@/lib/cms/content'
import { clientAddress, postgresStore, rateKey, RULES } from '@/lib/auth/rate-limit'
import { parseReports } from '@/lib/security/csp'

// Browsers post here what the Content Security Policy blocked, or would have blocked while it is
// Report-Only (D-149). Each violation is written to the server log as one line starting
// "[csp-report]": the directive, the blocked address, the page and script file without query
// strings, and no visitor address. Nothing is stored. The reply is always 204, so a browser never
// retries and nobody learns anything from it.

const MAX_BODY = 16 * 1024
const ACCEPTED = ['application/csp-report', 'application/reports+json', 'application/json']

const noContent = () => new Response(null, { status: 204 })

/** The body as text, or undefined once it passes MAX_BODY (stops reading there). */
async function readCapped(request: Request): Promise<string | undefined> {
  if (!request.body) return ''
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_BODY) {
      await reader.cancel()
      return undefined
    }
    chunks.push(value)
  }
  return new TextDecoder().decode(Buffer.concat(chunks))
}

/** Counts this report against the sender's address; false once the address is over its limit. */
async function withinLimit(request: Request): Promise<boolean> {
  try {
    const payload = await cms()
    const store = postgresStore({ payload } as PayloadRequest)
    const rule = RULES.cspReportIp
    const { count } = await store.hit(rateKey('cspReportIp', clientAddress(request.headers), payload.secret), rule.windowSeconds)
    return count <= rule.limit
  } catch {
    // Without the database, log nothing rather than everything.
    return false
  }
}

export async function POST(request: Request) {
  const type = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? ''
  if (!ACCEPTED.includes(type)) return noContent()
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) return noContent()

  const body = await readCapped(request)
  if (body === undefined) return noContent()

  const violations = parseReports(body)
  if (violations.length === 0 || !(await withinLimit(request))) return noContent()

  for (const violation of violations) console.warn('[csp-report]', JSON.stringify(violation))
  return noContent()
}
