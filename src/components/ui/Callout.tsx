import type { ReactNode } from 'react'

/**
 * The design's note box: a raised panel with a gold bar on its left (D-136). For short notes beside
 * a listing or inside page text. The bar is decorative; the text carries the meaning.
 */
export function Callout({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-3xl rounded-br-md border-l-4 border-gold-400 bg-surface-raised p-5 text-heading sm:p-6 ${className}`}
    >
      {children}
    </div>
  )
}
