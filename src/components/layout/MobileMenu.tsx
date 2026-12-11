'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

import { PanelLink } from '@/components/layout/menu-parts'
import { Pylon } from '@/components/layout/Pylon'
import { ThemeSwitch } from '@/components/layout/ThemeSwitch'
import { Icon } from '@/components/ui/Icon'
import type { MenuEntry, ResolvedLink } from '@/lib/navigation'
import { DARK_THEME_LIVE } from '@/lib/theme'

/**
 * Below lg: a gold Menu button that opens the design's full-screen menu, sliding down from the top
 * (D-131, replacing D-036's drawer). It holds the six main-menu items, the utility links and the
 * phone number and email address. The menu is a native modal <dialog>: showModal() makes the rest
 * of the page inert, Escape fires the dialog's own cancel event, and the browser's top layer keeps
 * it above everything. This component adds the rest: Tab wraps inside the menu, page scrolling is
 * locked while it is open, and focus returns to the Menu button on close. It fills the screen, so
 * there is no backdrop to click; the close button and Escape close it.
 */
export function MobileMenu({
  entries,
  utility,
  contact,
  brand,
}: {
  entries: MenuEntry[]
  utility: ResolvedLink[]
  /** From the CMS's contact details; `phoneHref` is the phone number's tel: link. */
  contact: { phone: string; phoneHref: string; email: string }
  /** The crest and wordmark, rendered on the server, for the menu's own header pill. */
  brand: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const show = () => {
    dialogRef.current?.showModal()
    setOpen(true)
  }
  const close = () => dialogRef.current?.close()

  // Runs for every way the dialog closes: Escape, close button, a link, or resize.
  const onClose = () => {
    setOpen(false)
    setExpanded(null)
    buttonRef.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    root.style.overflow = 'hidden'
    // The menu is hidden from lg up; close it if the window grows past that while it is open,
    // so an invisible modal never leaves the page inert.
    const desktop = window.matchMedia('(min-width: 64rem)')
    const onChange = () => desktop.matches && dialogRef.current?.close()
    desktop.addEventListener('change', onChange)
    return () => {
      root.style.overflow = ''
      desktop.removeEventListener('change', onChange)
    }
  }, [open])

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'Tab') trapTab(event)
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={show}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-gold-500 bg-gold-400 px-4 font-bold text-green-900 hover:bg-gold-500"
      >
        <Icon name="menu" className="size-5" />
        Menu
      </button>

      <dialog
        ref={dialogRef}
        id="mobile-menu"
        aria-labelledby="mobile-menu-title"
        className="menu-sheet"
        onClose={onClose}
        onKeyDown={onKeyDown}
      >
        <div className="relative isolate flex min-h-full flex-col overflow-hidden px-4 pt-4 pb-10">
          <Pylon className="top-96 -right-36 size-[32.5rem] text-heading opacity-[0.07]" />
          <div className="flex h-15 items-center justify-between gap-2 rounded-full border border-edge bg-surface/95 pr-2 pl-3">
            {brand}
            <h2 id="mobile-menu-title" className="sr-only">
              Menu
            </h2>
            <button
              type="button"
              onClick={close}
              autoFocus
              aria-label="Close menu"
              className="inline-flex h-11 w-14 shrink-0 items-center justify-center rounded-full border border-gold-500 bg-gold-400 text-green-900 hover:bg-gold-500"
            >
              <Icon name="close" className="size-5" />
            </button>
          </div>

          <nav aria-label="Main" className="mt-6 px-2">
            <ul className="border-t border-edge">
              {entries.map((entry) =>
                entry.kind === 'link' ? (
                  <li key={entry.id} className="pt-7">
                    <Link
                      href={entry.href}
                      onClick={close}
                      className="flex min-h-14 items-center justify-between gap-3 rounded-full border border-gold-500 bg-gold-400 px-6 text-lg font-extrabold text-green-900 hover:bg-gold-500"
                    >
                      {entry.label}
                      <Icon name="arrowRight" className="size-5 shrink-0" />
                    </Link>
                  </li>
                ) : (
                  <li key={entry.id} className="border-b border-edge">
                    <MenuGroup
                      entry={entry}
                      open={expanded === entry.id}
                      onToggle={() => setExpanded(expanded === entry.id ? null : entry.id)}
                      onNavigate={close}
                    />
                  </li>
                ),
              )}
            </ul>
          </nav>

          <nav aria-label="Utility" className="mt-8 px-2">
            <ul className="grid grid-cols-2 gap-x-4">
              {utility.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    onClick={close}
                    className="flex min-h-11 items-center gap-2 font-semibold text-muted hover:text-accent"
                  >
                    {link.label === 'Search' ? <Icon name="search" className="size-4" /> : null}
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-8 flex flex-col items-start px-2">
            <a href={contact.phoneHref} className="text-lg font-extrabold text-heading underline-offset-4 hover:underline">
              {contact.phone}
            </a>
            <a href={`mailto:${contact.email}`} className="mt-1 font-semibold text-accent underline-offset-4 hover:underline">
              {contact.email}
            </a>
            {DARK_THEME_LIVE ? <ThemeSwitch className="mt-6 border border-control text-heading" /> : null}
          </div>
        </div>
      </dialog>
    </>
  )
}

/** Keeps Tab and Shift+Tab inside the menu, wrapping at either end. */
function trapTab(event: KeyboardEvent<HTMLDialogElement>) {
  const focusable = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
  ).filter((el) => el.getClientRects().length > 0) // skip links in collapsed sections
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (!first || !last) return
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

type MenuGroupProps = {
  entry: Extract<MenuEntry, { kind: 'group' }>
  open: boolean
  onToggle: () => void
  onNavigate: () => void
}

/** One section: a large heading-sized toggle with + or −, then its links (WAI-ARIA disclosure). */
function MenuGroup({ entry, open, onToggle, onNavigate }: MenuGroupProps) {
  const panelId = `mobile-menu-${entry.id}`
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className="flex min-h-[4.75rem] w-full items-center justify-between gap-3 text-left text-2xl font-extrabold tracking-tight text-heading"
      >
        {entry.label}
        <Icon name={open ? 'minus' : 'plus'} className="size-7 shrink-0 text-accent" />
      </button>
      <ul id={panelId} hidden={!open} className="-mt-2 pb-4">
        {entry.links.map((link) => (
          <li key={link.label}>
            <PanelLink link={link} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    </>
  )
}
