// Content Security Policy (build step 12, D-011, D-149). Each page gets a fresh nonce; only scripts
// carrying it run, plus what they load themselves ('strict-dynamic'). Next.js reads the nonce from
// the request's policy header and puts it on its own scripts; the layout puts it on ours.
//
// The policy is sent as Report-Only first: browsers block nothing and report what they would have
// blocked to REPORT_PATH. Once a week of reports is clean, CSP_ENFORCED becomes true (D-149).

export const CSP_ENFORCED = false

export const CSP_HEADER = CSP_ENFORCED ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only'

/** Where browsers send reports (src/app/api/csp-report/route.ts). */
export const REPORT_PATH = '/api/csp-report'

/** The only other sites the pages may frame: the office map and gallery videos (D-058, D-116). */
export const FRAME_SOURCES = [
  'https://www.google.com',
  'https://www.youtube-nocookie.com',
  'https://player.vimeo.com',
] as const

/** 128 random bits, base64: unpredictable and new for every request. */
export function createNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return btoa(String.fromCharCode(...bytes))
}

type PolicyOptions = { nonce: string; dev?: boolean }

export function buildPolicy({ nonce, dev = false }: PolicyOptions): string {
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    // 'unsafe-eval' only in development, where React uses eval for its error overlay.
    'script-src': ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", ...(dev ? ["'unsafe-eval'"] : [])],
    // Inline styles stay allowed: React style attributes (the slideshow's timer) and Payload's admin
    // use them, and a nonce cannot cover attributes. Injected CSS cannot run script.
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:'],
    'font-src': ["'self'", 'data:'],
    // ws: in development only, for the dev server's live reload.
    'connect-src': ["'self'", ...(dev ? ['ws:'] : [])],
    'media-src': ["'self'"],
    'frame-src': ["'self'", ...FRAME_SOURCES],
    'worker-src': ["'self'", 'blob:'],
    'manifest-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    // 'self' so the admin's live preview can show our own pages (replaces X-Frame-Options).
    'frame-ancestors': ["'self'"],
    // report-uri only: every browser sends it at once. With report-to as well, Chrome switches to the
    // Reporting API and, in testing, delivered nothing (D-149).
    'report-uri': [REPORT_PATH],
  }
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(' ')}`)
    .join('; ')
}

/** One violation, reduced to what helps fix the policy. No query strings: they can hold searches. */
export type ViolationSummary = {
  directive: string
  blocked: string
  page: string
  source?: string
  line?: number
  sample?: string
}

const MAX_FIELD = 200

function clean(value: unknown): string {
  // Control characters out, so a report cannot forge extra log lines.
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, MAX_FIELD) : ''
}

/** A URL without its query and fragment; keywords such as 'inline' or 'eval' as they are. */
export function withoutQuery(value: unknown): string {
  const text = clean(value)
  try {
    const url = new URL(text)
    return clean(`${url.origin}${url.pathname}`)
  } catch {
    return text.split(/[?#]/)[0]
  }
}

type RawViolation = Record<string, unknown>

function summarise(raw: RawViolation): ViolationSummary | undefined {
  const directive = clean(raw['effective-directive'] ?? raw.effectiveDirective ?? raw['violated-directive'])
  if (!directive) return undefined
  const line = Number(raw['line-number'] ?? raw.lineNumber)
  const source = withoutQuery(raw['source-file'] ?? raw.sourceFile)
  // The first characters of a blocked inline script, as browsers send them (at most 40).
  const sample = clean(raw['script-sample'] ?? raw.sample).slice(0, 40)
  return {
    directive,
    blocked: withoutQuery(raw['blocked-uri'] ?? raw.blockedURL),
    page: withoutQuery(raw['document-uri'] ?? raw.documentURL),
    ...(source ? { source } : {}),
    ...(Number.isInteger(line) && line > 0 ? { line } : {}),
    ...(sample ? { sample } : {}),
  }
}

/** Most violations read from one request; more are ignored. */
export const MAX_PER_REQUEST = 10

/**
 * The violations in a report body: the older report-uri format ({"csp-report": {...}}) or the
 * Reporting API's list ([{type: "csp-violation", body: {...}}]). Anything else gives none.
 */
export function parseReports(body: string): ViolationSummary[] {
  let data: unknown
  try {
    data = JSON.parse(body)
  } catch {
    return []
  }
  const raws: RawViolation[] = []
  if (Array.isArray(data)) {
    for (const item of data) {
      if (item && typeof item === 'object' && item.type === 'csp-violation' && item.body && typeof item.body === 'object') {
        raws.push(item.body as RawViolation)
      }
    }
  } else if (data && typeof data === 'object' && 'csp-report' in data) {
    const report = (data as { 'csp-report': unknown })['csp-report']
    if (report && typeof report === 'object') raws.push(report as RawViolation)
  }
  return raws
    .slice(0, MAX_PER_REQUEST)
    .map(summarise)
    .filter((v): v is ViolationSummary => v !== undefined)
}
