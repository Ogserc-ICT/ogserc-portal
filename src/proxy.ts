import { type NextRequest, NextResponse } from 'next/server'

import { buildPolicy, createNonce, CSP_HEADER } from '@/lib/security/csp'

// Runs before every page (D-149):
// - a fresh nonce and the Content Security Policy that names it. The policy goes on the request
//   too, because Next.js reads the nonce from there for its own scripts; the layout reads x-nonce
//   for ours. Values the browser sent in these headers are overwritten.
// - the admin's two-factor screens need the current path, which a server component cannot read
//   itself (D-084), so x-pathname carries it.
export function proxy(request: NextRequest) {
  const nonce = createNonce()
  const policy = buildPolicy({ nonce, dev: process.env.NODE_ENV === 'development' })

  const headers = new Headers(request.headers)
  headers.delete('content-security-policy')
  headers.delete('content-security-policy-report-only')
  headers.set(CSP_HEADER, policy)
  headers.set('x-nonce', nonce)
  headers.set('x-pathname', request.nextUrl.pathname)

  const response = NextResponse.next({ request: { headers } })
  response.headers.set(CSP_HEADER, policy)
  return response
}

export const config = {
  // Pages only: not the API (Payload and the report endpoint), built files and images, the
  // statistics script (served by Caddy) or the image files in public/ and the app folder.
  matcher: ['/((?!api/|_next/static|_next/image|pulse/|brand/|favicon\\.ico|icon\\.png|apple-icon\\.png|opengraph-image).*)'],
}
