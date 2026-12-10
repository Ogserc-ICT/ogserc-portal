'use client'

import { useSyncExternalStore } from 'react'

import { Icon } from '@/components/ui/Icon'
import { THEME_STORAGE_KEY, type Theme } from '@/lib/theme'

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

function switchTheme() {
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark'
  document.documentElement.setAttribute('data-theme', next)
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next)
  } catch {
    // Storage blocked: the choice holds for this page only, then the device setting applies again.
  }
}

/**
 * Light/dark switch (FR-WEB-14, D-129). Its icon and accessible name come from CSS (.theme-when-*
 * in globals.css), so they always match the theme in force, with no flash and nothing to hydrate.
 * It needs JavaScript to work, so it renders only in the browser; without JavaScript the site
 * follows the device setting. The empty placeholder keeps its 44×44px space, so nothing shifts.
 */
export function ThemeSwitch({ className = '' }: { className?: string }) {
  const inBrowser = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  )

  if (!inBrowser) return <span aria-hidden="true" className={`inline-block size-11 ${className}`} />

  return (
    <button
      type="button"
      onClick={switchTheme}
      className={`inline-flex size-11 items-center justify-center rounded-full ${className}`}
    >
      <span className="theme-when-light">
        <Icon name="moon" />
        <span className="sr-only">Switch to dark theme</span>
      </span>
      <span className="theme-when-dark">
        <Icon name="sun" />
        <span className="sr-only">Switch to light theme</span>
      </span>
    </button>
  )
}
