import Link from 'next/link'

import { NotFoundTitle } from '@/components/layout/NotFoundTitle'
import { PageBand } from '@/components/layout/PageBand'
import { SectionBody, cardClasses } from '@/components/layout/SectionBody'
import { SearchForm } from '@/components/search/SearchForm'
import { Icon } from '@/components/ui/Icon'
import { routes } from '@/lib/navigation'

export const NOT_FOUND_TITLE = 'Page not found'

const usefulLinks = [
  { label: 'Homepage', href: '/' },
  { label: routes.regulatoryInstruments.label, href: routes.regulatoryInstruments.path },
  { label: routes.news.label, href: routes.news.path },
  { label: 'Contact us', href: routes.contact.path },
]

/**
 * The site's 404 page (D-144): the page band, a search box and a few useful links, inside the
 * normal header and footer. Shown for unknown addresses and for anything a page reports missing.
 */
export function NotFoundView() {
  return (
    <>
      <NotFoundTitle title={NOT_FOUND_TITLE} />
      <PageBand breadcrumbs={[{ label: NOT_FOUND_TITLE }]} eyebrow="Error 404" titleId="page-title" title={NOT_FOUND_TITLE}>
        <p className="mt-4 max-w-2xl text-lg text-body">
          We could not find that page. It may have moved, or the address may be mistyped.
        </p>
      </PageBand>
      <SectionBody nav={null}>
        <div className={`${cardClasses} max-w-3xl p-6 sm:p-8`}>
          <SearchForm id="not-found-search" label="Search the website" />
          <h2 id="useful-links" className="mt-8 text-lg font-bold text-heading">
            Or go to
          </h2>
          <ul aria-labelledby="useful-links" className="mt-3 grid gap-2 sm:grid-cols-2">
            {usefulLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-2xl rounded-br-sm border border-edge bg-surface-raised px-4 py-2 font-semibold text-accent underline-offset-4 hover:underline"
                >
                  {link.label}
                  <Icon name="arrowRight" className="size-5 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </SectionBody>
    </>
  )
}
