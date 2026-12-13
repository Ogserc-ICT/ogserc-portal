import Link from 'next/link'
import type { ReactNode } from 'react'

import { Icon } from '@/components/ui/Icon'
import { contactDetails, phoneHref } from '@/lib/cms/content'
import { QUERY_MAX } from '@/lib/documents/filters'

const link = 'font-semibold text-accent underline underline-offset-4 hover:text-heading'

/**
 * The design's search field above a document list (D-140). A plain GET form, so it works without
 * JavaScript and a search has its own address. The overview passes its other filters as children,
 * inside the same form.
 */
export function DocumentSearch({
  action,
  value,
  children,
}: {
  action: string
  value?: string
  children?: ReactNode
}) {
  return (
    <form method="get" action={action} role="search" aria-label="Documents">
      <label htmlFor="document-search" className="sr-only">
        Search documents
      </label>
      <div className="relative">
        <Icon
          name="search"
          className="pointer-events-none absolute top-1/2 left-4 size-6 -translate-y-1/2 text-muted"
        />
        <input
          id="document-search"
          type="search"
          name="q"
          defaultValue={value}
          maxLength={QUERY_MAX}
          placeholder="Search documents"
          className="h-14 w-full rounded-full border border-control bg-surface pr-28 pl-13 text-base font-medium text-heading placeholder:text-muted"
        />
        <button
          type="submit"
          className="absolute top-1/2 right-1.5 min-h-11 -translate-y-1/2 rounded-full bg-accent px-5 text-sm font-semibold text-on-accent hover:bg-heading hover:text-page"
        >
          Search
        </button>
      </div>
      {children}
    </form>
  )
}

/**
 * The count above a list ("5 documents") and, after a search, the words searched for with a way
 * back to the whole list. Lists are always newest first, which the design's label says.
 */
export function ListSummary({
  count,
  query,
  clearHref,
  headingId,
  as: Tag = 'p',
}: {
  count: number
  query?: string
  clearHref: string
  headingId?: string
  as?: 'p' | 'h2'
}) {
  const documents = `${count} ${count === 1 ? 'document' : 'documents'}`
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <Tag id={headingId} className="text-sm font-bold text-muted">
        {query ? `${documents} match “${query}”` : documents}
      </Tag>
      {query ? (
        <Link href={clearHref} className={`text-sm ${link}`}>
          Clear search
        </Link>
      ) : (
        <p className="text-sm font-bold text-accent">Newest first</p>
      )}
    </div>
  )
}

/** The design's help card at the end of a list: whom to ask, from the CMS contact details. */
export async function FindHelp() {
  const { phone, email } = await contactDetails()
  return (
    <aside
      aria-labelledby="find-help"
      className="rounded-3xl rounded-br-md bg-surface-raised p-5 text-body sm:p-6"
    >
      <h2 id="find-help" className="text-[1.0625rem] font-extrabold text-heading">
        Can&rsquo;t find a document?
      </h2>
      <p className="mt-2 text-sm leading-relaxed">
        Call{' '}
        <a href={phoneHref(phone)} className={link}>
          {phone}
        </a>{' '}
        or write to{' '}
        <a href={`mailto:${email}`} className={link}>
          {email}
        </a>{' '}
        and we will point you to it.
      </p>
    </aside>
  )
}
