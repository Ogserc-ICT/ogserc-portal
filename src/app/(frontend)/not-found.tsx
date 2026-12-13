import type { Metadata } from 'next'

import { NOT_FOUND_TITLE, NotFoundView } from '@/components/layout/NotFoundView'

export const metadata: Metadata = { title: NOT_FOUND_TITLE }

/** Every public page's 404 (D-144); Next adds noindex and the 404 status. */
export default function NotFound() {
  return <NotFoundView />
}
