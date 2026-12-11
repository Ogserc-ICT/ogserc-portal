import type { ReactNode } from 'react'

/** A card with a titled header, for page sidebars (contact page, document pages). */
export function Panel({
  id,
  title,
  children,
}: {
  id: string
  title: ReactNode
  children: ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className="rounded-3xl rounded-br-md border border-edge bg-surface p-6 text-body"
    >
      <h2 id={id} className="border-b border-divider pb-4 text-lg font-bold text-heading">
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  )
}
