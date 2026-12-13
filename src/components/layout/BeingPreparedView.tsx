import { PageBand } from '@/components/layout/PageBand'
import { SectionBody } from '@/components/layout/SectionBody'
import { ButtonLink } from '@/components/ui/Button'

export const BEING_PREPARED_TITLE = 'This section is being prepared'

/**
 * "This section is being prepared": the shared page for menu links whose page is not built yet
 * (D-027), also shown at a built page's own address until its CMS text is published (D-101).
 */
export function BeingPreparedView() {
  return (
    <>
      <PageBand
        breadcrumbs={[{ label: BEING_PREPARED_TITLE }]}
        eyebrow="Coming soon"
        titleId="page-title"
        title={BEING_PREPARED_TITLE}
      >
        <p className="mt-4 max-w-2xl text-lg text-body">
          The Commission is preparing the content for this part of the website. Please check back soon.
        </p>
      </PageBand>
      <SectionBody nav={null}>
        <ButtonLink href="/">Back to the homepage</ButtonLink>
      </SectionBody>
    </>
  )
}
