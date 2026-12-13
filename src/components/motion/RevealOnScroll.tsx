'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/** Delay between items that come into view together, as in the design's Motion spec (D-145). */
const STAGGER_MS = 70
const MAX_STAGGER_STEPS = 6
/** Longest reveal (the image settle, 1.2 s) plus margin; then the classes go so hover effects are untouched. */
const SETTLE_MS = 1400

/**
 * Scroll reveal on every public page (FR-WEB-10, D-039, D-145). Renders nothing.
 *
 * Targets are elements marked `data-reveal` and the children of `data-reveal-children` (card grids,
 * lists, the sections of an inner page). A target that holds other targets is left still, so a
 * section's cards reveal one by one rather than inside a moving section. Section headings' gold
 * rules (`.heading-rule`) draw from the left.
 *
 * Content is never hidden by the server HTML: without JavaScript, before hydration, for reduced-motion
 * users and in browsers without IntersectionObserver, everything is simply visible. Only elements
 * that start below the screen are hidden, and each comes back once as it scrolls into view. Opacity
 * and transform only, so no layout shift.
 */
export function RevealOnScroll() {
  const pathname = usePathname()

  useEffect(() => {
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) {
      document.documentElement.dataset.revealReady = ''
      return
    }

    const below = (el: Element) => el.getBoundingClientRect().top > window.innerHeight
    const marked = Array.from(document.querySelectorAll('[data-reveal], [data-reveal-children] > *'))
    const blocks = marked.filter((el) => !marked.some((other) => other !== el && el.contains(other))).filter(below)
    const rules = Array.from(document.querySelectorAll('.heading-rule')).filter(below)
    const timers: number[] = []

    const observer = new IntersectionObserver(
      (entries) => {
        let step = 0
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const el = entry.target as HTMLElement
          observer.unobserve(el)
          if (el.classList.contains('rule-pending')) {
            el.classList.replace('rule-pending', 'rule-in')
            continue
          }
          el.style.setProperty('--reveal-delay', `${Math.min(step++, MAX_STAGGER_STEPS) * STAGGER_MS}ms`)
          el.classList.replace('reveal-pending', 'reveal-in')
          timers.push(window.setTimeout(() => settle(el), SETTLE_MS + MAX_STAGGER_STEPS * STAGGER_MS))
        }
      },
      // "15% visible" in the spec, measured as the top edge coming 15% up the screen, so even an
      // element taller than the screen always reveals.
      { rootMargin: '0px 0px -15% 0px' },
    )

    for (const el of blocks) {
      el.classList.add('reveal-pending')
      observer.observe(el)
    }
    for (const el of rules) {
      el.classList.add('rule-pending')
      observer.observe(el)
    }
    // Marks that this page's reveal has run; tests wait for it before checking the page (D-145).
    document.documentElement.dataset.revealReady = ''

    return () => {
      observer.disconnect()
      for (const id of timers) window.clearTimeout(id)
      for (const el of blocks) settle(el as HTMLElement)
      for (const el of rules) el.classList.remove('rule-pending', 'rule-in')
    }
  }, [pathname])

  return null
}

function settle(el: HTMLElement) {
  el.classList.remove('reveal-pending', 'reveal-in')
  el.style.removeProperty('--reveal-delay')
}
