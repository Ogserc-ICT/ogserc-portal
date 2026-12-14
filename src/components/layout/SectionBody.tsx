import type { ReactNode } from 'react'

import { Container } from '@/components/ui/Container'

/**
 * The body of an inner page that belongs to a section (D-142): the section's navigation beside the
 * content from 1024px, above it on phones, on the page colour in both themes.
 */
export function SectionBody({ nav, children }: { nav: ReactNode; children: ReactNode }) {
  return (
    <div className="bg-page py-8 text-body sm:py-12">
      <Container className={nav ? 'grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10' : undefined}>
        {nav}
        <div data-reveal-children className="min-w-0 space-y-12">
          {children}
        </div>
      </Container>
    </div>
  )
}

/** A section heading with the design's short gold rule under it. */
export function SectionHeading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <>
      <h2 id={id} className="text-2xl font-bold text-heading sm:text-3xl">
        {children}
      </h2>
      <span aria-hidden="true" className="mt-3 block h-1 w-12 rounded-full bg-gold-400 heading-rule" />
    </>
  )
}

/** The design's square icon tile: mint, the darkest green icon, rounded with one sharper corner. */
export const iconTileClasses =
  'flex size-11 shrink-0 items-center justify-center rounded-2xl rounded-br-sm bg-mint-400 text-green-900'

/** The design's card: the surface, a thin edge, large rounded corners and one sharper corner. */
export const cardClasses = 'rounded-3xl rounded-br-md border border-edge bg-surface text-body'
