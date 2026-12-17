import { OutlinedText } from '@/components/content/OutlinedText'
import { PageBand } from '@/components/layout/PageBand'
import { SectionBody } from '@/components/layout/SectionBody'
import { MandateNav } from '@/components/layout/SectionNavs'
import type { MandateTextPage } from '@/lib/mandate/text-pages'
import type { Page } from '@/payload-types'

/** A Mandate text page (D-151): the title band, then the CMS text with its "On this page" list (D-101). */
export function MandateTextView({ page, config }: { page: Page; config: MandateTextPage }) {
  return (
    <>
      <PageBand breadcrumbs={[{ label: 'Mandate' }, { label: page.title }]} eyebrow="Mandate" titleId="page-title" title={page.title}>
        {page.summary && <p className="mt-4 max-w-3xl text-lg text-body">{page.summary}</p>}
      </PageBand>
      <SectionBody nav={<MandateNav currentPath={config.route.path} />}>
        <OutlinedText body={page.body} besideFrom="xl" />
      </SectionBody>
    </>
  )
}
