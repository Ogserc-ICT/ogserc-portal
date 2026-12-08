import { findCategory } from '@/lib/documents/categories'
import { type SiteLink, routes } from '@/lib/navigation'

// The Resources pages whose words are a Pages entry staff write (step 9 slice 5, D-118):
// Tariff & Metering Information (FR-MET-01), Consumer Education (FR-CON-01) and Useful Links. Each
// is found by its web address, the same in the Pages collection and in the site's address. Until
// its entry is published, the address shows "This section is being prepared" (as D-101).

export type ResourceTextPage = {
  slug: string
  route: SiteLink
  /** Pages of this site that belong with it, shown beside the text. Navigation only, not content. */
  related: SiteLink[]
}

/** A Regulatory Instruments category page as a link. */
function instruments(value: string): SiteLink {
  const category = findCategory(value)
  if (!category) throw new Error(`Unknown document category: ${value}`)
  return { label: category.label, path: `${routes.regulatoryInstruments.path}/${value}`, ready: true }
}

export const RESOURCE_TEXT_PAGES: ResourceTextPage[] = [
  {
    slug: 'tariff-and-metering',
    route: routes.tariffAndMetering,
    related: [routes.energyCaps, instruments('rules-and-regulations'), instruments('standards'), instruments('codes')],
  },
  { slug: 'consumer-education', route: routes.consumerEducation, related: [routes.consumerComplaint] },
  { slug: 'useful-links', route: routes.usefulLinks, related: [] },
]

export const findResourceTextPage = (slug: string): ResourceTextPage | undefined => RESOURCE_TEXT_PAGES.find((page) => page.slug === slug)
