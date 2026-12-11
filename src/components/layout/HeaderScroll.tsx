'use client'

import { useEffect } from 'react'

/**
 * Marks the header once the page has scrolled 40px, so its pill shrinks and turns to glass (D-131).
 * An IntersectionObserver watches a marker 40px down the page: no scroll listener. Without
 * JavaScript the header simply keeps its full size.
 */
export function HeaderScroll() {
  useEffect(() => {
    const marker = document.querySelector('[data-scroll-marker]')
    const header = document.querySelector('[data-site-header]')
    if (!marker || !header || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      header.toggleAttribute('data-scrolled', !entry.isIntersecting)
    })
    observer.observe(marker)
    return () => observer.disconnect()
  }, [])
  return null
}
