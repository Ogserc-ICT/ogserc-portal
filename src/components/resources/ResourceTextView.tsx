import Link from 'next/link'

import { OutlinedText } from '@/components/content/OutlinedText'
import { PageBand } from '@/components/layout/PageBand'
import { Container } from '@/components/ui/Container'
import { Icon } from '@/components/ui/Icon'
import type { ResourceTextPage } from '@/lib/resources/text-pages'
import type { Page } from '@/payload-types'

/**
 * A Resources text page (D-118): the title band, the CMS text with its "On this page" list (D-101),
 * and links to the site's pages that belong with it.
 */
export function ResourceTextView({ page, config }: { page: Page; config: ResourceTextPage }) {
  return (
    <>
      <PageBand breadcrumbs={[{ label: 'Resources' }, { label: page.title }]} eyebrow="Resources" titleId="page-title" title={page.title}>
        {page.summary && <p className="mt-4 max-w-3xl text-lg text-green-50">{page.summary}</p>}
      </PageBand>

      <div className="bg-green-50 py-12 sm:py-16">
        <Container className="space-y-12">
          <OutlinedText body={page.body} />
          {config.related.length > 0 ? (
            <section aria-labelledby="related-title" className="rounded-lg border border-line bg-white p-5 sm:p-6">
              <h2 id="related-title" className="text-xl font-bold text-green-900">
                Related pages
              </h2>
              <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
                {config.related.map((link) => (
                  <li key={link.path}>
                    <Link href={link.path} className="inline-flex min-h-11 items-center gap-2 font-semibold text-green-700 underline underline-offset-4 hover:text-green-900">
                      <Icon name="arrowRight" className="size-4 shrink-0" />
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </Container>
      </div>
    </>
  )
}
