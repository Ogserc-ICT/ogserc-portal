import Link from 'next/link'

import { Icon } from '@/components/ui/Icon'

type SectionHeadingProps = {
  id: string
  title: string
  /** Optional "view all" link shown beside the heading. */
  action?: { label: string; href: string }
  /** `display`: the redesign's large heading with no underline (homepage, D-138). */
  size?: 'default' | 'display'
}

/** Section title with the short gold underline accent used across the site. */
export function SectionHeading({ id, title, action, size = 'default' }: SectionHeadingProps) {
  const display = size === 'display'
  return (
    <div
      className={
        display
          ? 'mb-6 flex flex-col gap-2 sm:mb-8 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-x-6 lg:mb-10'
          : 'mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2'
      }
    >
      <h2
        id={id}
        className={
          display
            ? 'text-[2rem] leading-tight font-extrabold tracking-[-0.02em] text-heading sm:text-4xl lg:text-[2.75rem]'
            : 'text-2xl font-bold text-heading sm:text-3xl'
        }
      >
        {title}
        {display ? null : <span aria-hidden="true" className="mt-2 block h-1 w-16 rounded-full bg-gold-400 heading-rule" />}
      </h2>
      {action ? (
        <Link
          href={action.href}
          className={`inline-flex items-center gap-1 self-start text-accent underline-offset-4 hover:underline sm:self-auto ${
            display ? 'min-h-8 text-[0.9375rem] font-bold sm:pb-1.5' : 'font-semibold'
          }`}
        >
          {action.label}
          <Icon name="arrowRight" className="size-4" />
        </Link>
      ) : null}
    </div>
  )
}
