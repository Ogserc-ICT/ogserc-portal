'use client'

import Link from 'next/link'
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'

import { buttonClasses } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { trapTab } from '@/components/ui/trap-tab'
import type { RegistrationNotice as Notice } from '@/lib/cms/content'

/** Once per browser session; the key is also read by the tests. */
export const DEADLINE_STORAGE_KEY = 'ogserc-deadline-shown'
/** How long after the page's load event the notice opens, so the splash has finished first. */
const OPEN_DELAY_MS = 800

const daysLeftText = (days: number) =>
  days === 0 ? 'Last day today' : days === 1 ? '1 day left' : `${days} days left`

/**
 * The registration deadline notice (D-133): staff switch it on in Site settings, and it shows until
 * its last day, counted in Lagos time on the server so the number is right without JavaScript.
 *
 * - A small pill in the bottom-left corner names the deadline and opens the notice. Without
 *   JavaScript it is a plain link to the notice's action. It hides while the footer is in view, so
 *   it never covers footer links (Back to top is on the right, the hero's pause button above).
 * - After the page has loaded, the notice opens by itself at most once per browser session. Not
 *   for reduced-motion users or where storage is unavailable; they have the pill.
 * - It is a native modal <dialog>: a bottom sheet on phones, a centred dialog on wider screens.
 *   Focus moves into it and stays there; Escape, "Not now", the close button and a click outside
 *   close it; page scrolling is locked while it is open; focus then goes to the pill.
 */
export function RegistrationNotice({ notice }: { notice: Notice }) {
  const [open, setOpen] = useState(false)
  const [footerInView, setFooterInView] = useState(false)
  const hydrated = useHydrated()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const pillRef = useRef<HTMLButtonElement>(null)
  const days = daysLeftText(notice.daysLeft)

  const show = () => {
    if (dialogRef.current?.open) return
    dialogRef.current?.showModal()
    setOpen(true)
  }
  const close = () => dialogRef.current?.close()
  // Runs for every way the dialog closes.
  const onClose = () => {
    setOpen(false)
    pillRef.current?.focus()
  }

  // Opens by itself once per session, after the page has loaded.
  useEffect(() => {
    if (!shouldOpenByItself()) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const openNow = () => {
      const dialog = dialogRef.current
      if (!dialog || dialog.open) return
      markShown()
      dialog.showModal()
      setOpen(true)
    }
    const start = () => {
      timer = setTimeout(openNow, OPEN_DELAY_MS)
    }
    if (document.readyState === 'complete') start()
    else window.addEventListener('load', start, { once: true })
    return () => {
      window.removeEventListener('load', start)
      clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    root.style.overflow = 'hidden'
    return () => {
      root.style.overflow = ''
    }
  }, [open])

  useEffect(() => {
    const footer = document.querySelector('body > footer')
    if (!footer || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => setFooterInView(entry.isIntersecting))
    observer.observe(footer)
    return () => observer.disconnect()
  }, [])

  // A click on the backdrop lands on the <dialog> itself; clicks on its content land on children.
  const onDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) close()
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'Tab') trapTab(event)
  }

  const pillClass = `deadline-pill fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-[calc(1rem+env(safe-area-inset-left))] z-40 inline-flex min-h-11 items-center gap-2 rounded-full border border-gold-500 bg-gold-400 py-2 pr-4 pl-3 text-[0.8125rem] font-bold text-green-900 shadow-md transition-[opacity,visibility] duration-200 motion-reduce:transition-none print:hidden ${
    footerInView ? 'invisible opacity-0' : 'visible opacity-100'
  }`
  const pillText = (
    <>
      <Icon name="clock" className="size-4 shrink-0" />
      <span>
        <span className="sr-only sm:not-sr-only">{notice.label}: </span>
        {days}
      </span>
    </>
  )

  return (
    <>
      {hydrated ? (
        <button
          ref={pillRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls="deadline-notice"
          onClick={show}
          className={pillClass}
        >
          {pillText}
        </button>
      ) : (
        <Link href={notice.action.href} className={pillClass}>
          {pillText}
        </Link>
      )}

      <dialog
        ref={dialogRef}
        id="deadline-notice"
        aria-labelledby="deadline-notice-title"
        className="deadline-sheet"
        onClose={onClose}
        onClick={onDialogClick}
        onKeyDown={onKeyDown}
      >
        <div className="relative px-6 pt-4 pb-8 sm:px-8 sm:pt-8">
          <span
            aria-hidden="true"
            className="mx-auto mb-5 block h-1.5 w-11 rounded-full bg-edge sm:hidden"
          />
          <div className="flex items-start justify-between gap-4">
            <h2
              id="deadline-notice-title"
              className="flex items-center gap-2.5 pt-2.5 text-[0.8125rem] font-bold tracking-[0.08em] text-accent uppercase"
            >
              <Icon name="clock" className="size-6 text-heading" />
              {notice.label}
            </h2>
            <button
              type="button"
              autoFocus
              onClick={close}
              aria-label="Close"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-[0.875rem] bg-surface-raised text-heading hover:bg-edge"
            >
              <Icon name="close" className="size-6" />
            </button>
          </div>
          <p className="mt-4 flex flex-wrap items-end gap-x-4 text-heading">
            <span className="text-[6.5rem] leading-[0.85] font-extrabold tracking-[-0.05em] text-accent sm:text-[7.5rem]">
              {notice.daysLeft === 0 ? 'Today' : notice.daysLeft}
            </span>
            <span className="pb-1 text-[1.75rem] leading-tight font-bold">
              {notice.daysLeft === 0
                ? 'is the last day'
                : notice.daysLeft === 1
                  ? 'day left'
                  : 'days left'}
            </span>
          </p>
          <p className="mt-6 text-[1.0625rem] leading-relaxed text-body">{notice.text}</p>
          <Link
            href={notice.action.href}
            onClick={close}
            className={buttonClasses(
              'primary',
              'mt-7 min-h-16 w-full justify-between px-8 text-lg font-bold',
            )}
          >
            {notice.action.label}
            <Icon name="arrowRight" className="size-5" />
          </Link>
          <button
            type="button"
            onClick={close}
            className="mx-auto mt-3 flex min-h-11 items-center px-4 font-bold text-heading underline-offset-4 hover:underline"
          >
            Not now
          </button>
        </div>
      </dialog>
    </>
  )
}

/** Not for reduced motion, not where storage is unavailable, and once per session (as the splash, FR-WEB-09). */
function shouldOpenByItself(): boolean {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    // Reading, not writing: the visit is marked only when it opens (markShown), since an effect may
    // start, stop and start again before the delay ends (React does so in development).
    window.sessionStorage.setItem(`${DEADLINE_STORAGE_KEY}-check`, '1')
    window.sessionStorage.removeItem(`${DEADLINE_STORAGE_KEY}-check`)
    return !window.sessionStorage.getItem(DEADLINE_STORAGE_KEY)
  } catch {
    return false
  }
}

function markShown() {
  try {
    window.sessionStorage.setItem(DEADLINE_STORAGE_KEY, '1')
  } catch {
    // Checked writable in shouldOpenByItself; nothing more to do if that changed.
  }
}

const noopSubscribe = () => () => {}

/** False during server rendering and hydration, true afterwards. */
function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
}
