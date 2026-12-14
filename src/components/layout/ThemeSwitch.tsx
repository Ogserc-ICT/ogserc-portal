'use client'

import { useEffect, useSyncExternalStore } from 'react'

import { Icon } from '@/components/ui/Icon'
import { isTheme, THEME_STORAGE_KEY, type Theme } from '@/lib/theme'

const noSubscription = () => () => {}

/** The theme in force: the visitor's choice if any, else the device setting where the site follows it. */
function currentTheme(): Theme {
  const root = document.documentElement
  const chosen = root.getAttribute('data-theme')
  if (chosen === 'light' || chosen === 'dark') return chosen
  const followsDevice = root.classList.contains('theme-auto')
  return followsDevice && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

/**
 * The theme script applies a saved choice before the first paint, but where React renders <html>
 * again in the browser (the 404 page does) it puts back the server's data-theme="dark". Applying
 * the saved choice once more after mounting keeps a visitor's "light" on every page (D-146).
 */
function reapplySavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (isTheme(saved)) document.documentElement.setAttribute('data-theme', saved)
  } catch {
    // Storage blocked: nothing saved to apply.
  }
}

function switchTheme() {
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark'
  document.documentElement.setAttribute('data-theme', next)
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next)
  } catch {
    // Storage blocked: the choice holds for this page only, then the default (dark) applies again.
  }
}

/**
 * Light/dark switch (FR-WEB-14, D-129). Its icon and accessible name come from CSS (.theme-when-*
 * in globals.css), so they always match the theme in force, with no flash and nothing to hydrate.
 * It needs JavaScript to work, so it renders only in the browser; without JavaScript the site
 * is dark (D-146). The empty placeholder keeps its 44×44px space, so nothing shifts. Sized in
 * pixels, not rem: an icon need not grow with the visitor's text size, and the header must still fit
 * a phone set to larger text (D-148).
 */
export function ThemeSwitch({ className = '' }: { className?: string }) {
  const inBrowser = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  )
  useEffect(reapplySavedTheme, [])

  if (!inBrowser) return <span aria-hidden="true" className={`inline-block size-[44px] ${className}`} />

  return (
    <button
      type="button"
      onClick={switchTheme}
      className={`inline-flex size-[44px] items-center justify-center rounded-full ${className}`}
    >
      <span className="theme-when-light">
        <Icon name="moon" className="size-[20px]" />
        <span className="sr-only">Switch to dark theme</span>
      </span>
      <span className="theme-when-dark">
        <Icon name="sun" className="size-[20px]" />
        <span className="sr-only">Switch to light theme</span>
      </span>
    </button>
  )
}
