import { contactDetails } from '@/lib/cms/content'
import { absoluteUrl } from '@/lib/site-url'

// How to report a security problem (RFC 9116, NFR-SEC-17, D-151). The contact is the email address in
// Site settings > Contact, so staff can change it; until OGSERC names a security contact (SRS open
// item 21) that is the Commission's general address. RFC 9116 asks for an expiry under a year: the
// file is made on each request from the current settings, so it is dated 180 days ahead.

const DAY_MS = 24 * 60 * 60 * 1000
const VALID_DAYS = 180

export async function GET(): Promise<Response> {
  const { email } = await contactDetails()
  if (!email) return new Response('Not found', { status: 404 })
  const expires = new Date(Math.floor(Date.now() / DAY_MS + VALID_DAYS) * DAY_MS).toISOString()
  const body = [
    `Contact: mailto:${email}`,
    `Expires: ${expires}`,
    'Preferred-Languages: en',
    `Canonical: ${absoluteUrl('/.well-known/security.txt')}`,
    '',
  ].join('\n')
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
}
