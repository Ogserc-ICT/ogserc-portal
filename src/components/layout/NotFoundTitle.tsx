'use client'

import { useEffect } from 'react'

import { TITLE_TEMPLATE } from '@/lib/social'

/**
 * Keeps the 404 page's title (WCAG 2.4.2, D-148). The server sends "Page not found | OGSERC", but
 * the app has no root not-found page (two root layouts, D-144), so React renders the page again
 * in the browser with the site's default title. Like the theme switch (D-146), this puts it back
 * once the page has mounted. Renders nothing.
 */
export function NotFoundTitle({ title }: { title: string }) {
  useEffect(() => {
    document.title = TITLE_TEMPLATE.replace('%s', title)
  }, [title])
  return null
}
