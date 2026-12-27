// Settings for sending the contact form's messages through Microsoft Graph (D-156). Pure, so the
// rules can be unit tested; nothing here includes a value in a message.

export type GraphSettings = {
  tenantId: string
  clientId: string
  clientSecret: string
  /** The one mailbox the site may send from. */
  from: string
  /** Where tokens come from, and the Graph API: Microsoft's own addresses except in tests. */
  loginOrigin: string
  graphOrigin: string
}

type Env = Record<string, string | undefined>

const REQUIRED = ['GRAPH_TENANT_ID', 'GRAPH_CLIENT_ID', 'GRAPH_CLIENT_SECRET', 'EMAIL_FROM'] as const
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])

/**
 * GRAPH_TEST_ORIGIN points sending at a stand-in for Microsoft in the database tests. Only plain
 * http on this machine is accepted, so it can never send messages or the key to another server.
 */
export function graphTestOrigin(env: Env): { origin?: string; valid: boolean } {
  const value = env.GRAPH_TEST_ORIGIN?.trim()
  if (!value) return { valid: true }
  try {
    const url = new URL(value)
    if (url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname)) return { origin: url.origin, valid: true }
  } catch {
    // Not an address: refused below.
  }
  return { valid: false }
}

/** The settings, the names of those missing when only some are set, or undefined when none is. */
export function graphSettings(env: Env): GraphSettings | { missing: string[] } | undefined {
  const value = (name: (typeof REQUIRED)[number]) => env[name]?.trim() ?? ''
  const missing = REQUIRED.filter((name) => !value(name))
  // EMAIL_FROM alone is not an attempt to switch sending on.
  if (missing.length === REQUIRED.length || (missing.length === 3 && value('EMAIL_FROM'))) return undefined
  if (missing.length > 0) return { missing: [...missing] }
  const test = graphTestOrigin(env)
  if (!test.valid) return undefined
  return {
    tenantId: value('GRAPH_TENANT_ID'),
    clientId: value('GRAPH_CLIENT_ID'),
    clientSecret: value('GRAPH_CLIENT_SECRET'),
    from: value('EMAIL_FROM'),
    loginOrigin: test.origin ?? 'https://login.microsoftonline.com',
    graphOrigin: test.origin ?? 'https://graph.microsoft.com',
  }
}
