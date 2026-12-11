'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

type State = 'idle' | 'loading' | 'done'

/** Never stuck: if a page never arrives, the bar gives up after this long. */
const GIVE_UP_MS = 20_000

/**
 * A thin gold bar along the top of the window while the next page loads (D-138), so a click on a
 * slow connection visibly registers. It starts when a link to another page of this site is
 * clicked and finishes when the address changes. Decorative (aria-hidden); with reduced motion it
 * shows without moving. Its look is in globals.css (.nav-progress).
 */
export function NavProgress() {
  const pathname = usePathname()
  const search = useSearchParams().toString()
  const location = `${pathname}?${search}`
  const [state, setState] = useState<State>('idle')
  const [seen, setSeen] = useState(location)

  // The new page has arrived: finish the bar (adjusting state during render, as React advises).
  if (seen !== location) {
    setSeen(location)
    if (state === 'loading') setState('done')
  }

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (isNewPageClick(event)) setState('loading')
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  useEffect(() => {
    if (state === 'idle') return
    const id = setTimeout(() => setState('idle'), state === 'done' ? 400 : GIVE_UP_MS)
    return () => clearTimeout(id)
  }, [state])

  return <div aria-hidden="true" className="nav-progress print:hidden" data-state={state} />
}

/** A plain left click on a link to another page of this site, opened in this tab. */
function isNewPageClick(event: MouseEvent): boolean {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false
  const link = (event.target as Element | null)?.closest?.('a[href]')
  if (!(link instanceof HTMLAnchorElement)) return false
  if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return false
  const to = new URL(link.href, window.location.href)
  const here = window.location
  if (to.origin !== here.origin) return false
  return to.pathname !== here.pathname || to.search !== here.search
}
