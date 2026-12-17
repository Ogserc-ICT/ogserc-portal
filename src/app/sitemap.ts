import type { MetadataRoute } from 'next'

import { allDocuments, documentHref, hasOwnPage } from '@/lib/documents/store'
import { privacyPolicy, termsOfService } from '@/lib/legal/legal-pages'
import { licensingHref } from '@/lib/licences/register'
import { licenceeProfiles, licensingCategories } from '@/lib/licences/store'
import { eventPages } from '@/lib/events/store'
import { galleryHref, galleryPages } from '@/lib/galleries/store'
import { eventHref } from '@/lib/events/events'
import { reportHref } from '@/lib/reports/reports'
import { reportPages } from '@/lib/reports/store'
import { tenderPages } from '@/lib/tenders/store'
import { tenderHref } from '@/lib/tenders/tenders'
import { instrumentCategories, routes } from '@/lib/navigation'
import { findPage, pagedItems } from '@/lib/cms/content'
import { CONSUMER_COMPLAINT_SLUG } from '@/lib/consumer/consumer-complaint'
import { MANDATE_TEXT_PAGES } from '@/lib/mandate/text-pages'
import { RESOURCE_TEXT_PAGES } from '@/lib/resources/text-pages'
import { absoluteUrl } from '@/lib/site-url'

/**
 * Every public page that exists, for search engines (D-078). Built from the same lists as the menu
 * and the pages themselves, so new content appears here without editing this file. Menu entries
 * that are not ready, the Consumer Complaint page until it is published, and the "being prepared"
 * and design-review pages, are left out. Stories and notices come from the CMS, published ones
 * with a page of their own only (D-049, D-096), so the sitemap is made when it is asked for.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ news, notices }, licencees, categories, tenders, events, galleries, reports] = await Promise.all([
    pagedItems(),
    licenceeProfiles(),
    licensingCategories(),
    tenderPages(),
    eventPages(),
    galleryPages(),
    reportPages(),
  ])
  const pages = new Set<string>(['/', privacyPolicy.path, termsOfService.path])
  // Each published licence category's page on Licensing & Registration (D-110).
  for (const category of categories) pages.add(licensingHref(category.slug))
  for (const route of Object.values(routes)) {
    if (route.ready) pages.add(route.path)
  }
  for (const category of instrumentCategories()) pages.add(category.path)
  // Ready in the menu, but only a real page once its CMS text is published (D-101).
  if (!(await findPage(CONSUMER_COMPLAINT_SLUG))) pages.delete(routes.consumerComplaint.path)
  // The same for the Resources and Mandate text pages (D-118, D-151).
  for (const { slug, route } of [...RESOURCE_TEXT_PAGES, ...MANDATE_TEXT_PAGES]) {
    if (!(await findPage(slug))) pages.delete(route.path)
  }

  // Forms are entries on the Forms page, which is listed already (D-103).
  const documents = (await allDocuments()).filter(hasOwnPage).map((doc) => ({
    url: absoluteUrl(documentHref(doc)),
    lastModified: doc.publicationDate,
  }))

  return [
    ...[...pages].map((path) => ({ url: absoluteUrl(path) })),
    ...[...news, ...notices].map((item) => ({ url: absoluteUrl(item.path), lastModified: item.updatedAt })),
    ...documents,
    // Published licencees' profiles (D-109).
    ...licencees.map((item) => ({ url: absoluteUrl(item.path), lastModified: item.updatedAt })),
    // Published tenders, open or closed (D-113).
    ...tenders.map((item) => ({ url: absoluteUrl(tenderHref(item.slug)), lastModified: item.updatedAt })),
    // Published events, upcoming or past (D-115).
    ...events.map((item) => ({ url: absoluteUrl(eventHref(item.slug)), lastModified: item.updatedAt })),
    // Published photo and video galleries (D-116).
    ...galleries.map((item) => ({ url: absoluteUrl(galleryHref(item.slug)), lastModified: item.updatedAt })),
    // Published reports and publications (D-117).
    ...reports.map((item) => ({ url: absoluteUrl(reportHref(item.slug)), lastModified: item.updatedAt })),
  ]
}
