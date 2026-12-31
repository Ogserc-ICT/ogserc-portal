import type { GraphSettings } from './graph-settings'

// Sends one plain-text email from OGSERC's sending mailbox through Microsoft Graph (D-156): a token
// for the site's own app registration, then sendMail. Two HTTPS requests, so no library is needed.
// A token is fetched for each message: the form sends few, and nothing is kept in memory (D-051).

export type TextEmail = {
  to: string
  replyTo: { name: string; address: string }
  subject: string
  text: string
}

/** `reason` is safe to log: the step, the HTTP status and Microsoft's error code, never content. */
export type SendResult = { ok: true } | { ok: false; reason: string }

const TIMEOUT_MS = 10_000

/** Microsoft's short error code from a failed reply; its longer text can name accounts, so it is left out. */
async function errorCode(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: unknown; error_codes?: unknown }
    const code = Array.isArray(body.error_codes)
      ? body.error_codes[0]
      : (body.error as { code?: unknown } | undefined)?.code
    return /^[\w.]{1,60}$/.test(String(code ?? '')) ? ` (${String(code)})` : ''
  } catch {
    return ''
  }
}

/** The connection's short code, such as ETIMEDOUT. The error's own text could repeat the request. */
function connectionCode(error: unknown): string {
  const cause = error instanceof Error ? (error.cause as { code?: unknown } | undefined) : undefined
  const code = cause?.code
  return typeof code === 'string' && /^[A-Z][A-Z_]{1,40}$/.test(code) ? ` (${code})` : ''
}

const refused = async (step: string, response: Response): Promise<SendResult> => ({
  ok: false,
  reason: `${step} answered ${response.status}${await errorCode(response)}`,
})

export async function sendGraphMail(
  settings: GraphSettings,
  email: TextEmail,
  request: typeof fetch = fetch,
): Promise<SendResult> {
  let step = 'sign-in'
  try {
    // One limit for both requests, so a visitor never waits longer than this.
    const signal = AbortSignal.timeout(TIMEOUT_MS)
    const signIn = await request(
      `${settings.loginOrigin}/${encodeURIComponent(settings.tenantId)}/oauth2/v2.0/token`,
      {
        method: 'POST',
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: settings.clientId,
          client_secret: settings.clientSecret,
          scope: 'https://graph.microsoft.com/.default',
        }),
        cache: 'no-store',
        signal,
      },
    )
    if (!signIn.ok) return await refused(step, signIn)
    const { access_token: token } = (await signIn.json()) as { access_token?: unknown }
    if (typeof token !== 'string' || !token) return { ok: false, reason: 'sign-in gave no token' }

    step = 'sendMail'
    const sent = await request(
      `${settings.graphOrigin}/v1.0/users/${encodeURIComponent(settings.from)}/sendMail`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: {
            subject: email.subject,
            body: { contentType: 'Text', content: email.text },
            toRecipients: [{ emailAddress: { address: email.to } }],
            replyTo: [{ emailAddress: email.replyTo }],
          },
          // The inbox holds the message; a second copy of personal data is not kept.
          saveToSentItems: false,
        }),
        cache: 'no-store',
        signal,
      },
    )
    return sent.ok ? { ok: true } : await refused(step, sent)
  } catch (error) {
    // No connection or no answer in time.
    return { ok: false, reason: `${step} could not be reached${connectionCode(error)}` }
  }
}
