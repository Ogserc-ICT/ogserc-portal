import { notFound } from 'next/navigation'

/**
 * Unknown addresses (D-144). The app has two root layouts (the public site and the admin panel), so
 * there is no root not-found page; this catch-all sends any address no other route claims to the
 * public site's 404, with the header and footer. Every real route is more specific and wins.
 */
export default function UnmatchedPage() {
  notFound()
}
