import type { KeyboardEvent } from 'react'

/** Keeps Tab and Shift+Tab inside a modal dialog, wrapping at either end (the menu, D-131; the deadline notice, D-133). */
export function trapTab(event: KeyboardEvent<HTMLDialogElement>) {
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
