import { OutlinedText } from '@/components/content/OutlinedText'
import { PageBand } from '@/components/layout/PageBand'
import { Container } from '@/components/ui/Container'
import type { Page } from '@/payload-types'

/**
 * FR-CON-01/02 Consumer Complaint page (D-101): the title band, an "On this page" list made from the
 * text's section headings (beside the text on wide screens, above it on phones), then the text from
 * the CMS. Information only: complaints are made by email or letter until the Phase 2 portal.
 */
export function ConsumerComplaintView({ page }: { page: Page }) {
  return (
    <>
      <PageBand breadcrumbs={[{ label: page.title }]} eyebrow="Consumers" titleId="page-title" title={page.title}>
        {page.summary && <p className="mt-4 max-w-3xl text-lg text-green-50">{page.summary}</p>}
      </PageBand>

      <div className="bg-green-50 py-12 sm:py-16">
        <Container>
          <OutlinedText body={page.body} textClassName="consumer-text" />
        </Container>
      </div>
    </>
  )
}
