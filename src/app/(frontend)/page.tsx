import { ContactSection } from '@/components/home/ContactSection'
import { Hero } from '@/components/home/Hero'
import { LatestUpdates } from '@/components/home/LatestUpdates'
import { PublicNotices } from '@/components/home/PublicNotices'
import { QuickServices } from '@/components/home/QuickServices'
import { RegistrationNotice } from '@/components/home/RegistrationNotice'
import { RevealOnScroll } from '@/components/motion/RevealOnScroll'
import { JsonLd } from '@/components/seo/JsonLd'
import { contactDetails, listNews, listNotices, registrationNotice } from '@/lib/cms/content'
import { organisation } from '@/lib/structured-data'

// Homepage sections in the design's order (FR-WEB-02, D-132, D-138): hero, quick services, latest
// updates, public notices, contact. Header and footer come from the layout. Everything comes from
// the CMS (D-096): the slides, contact details and the registration deadline notice (D-133) from
// the site settings, the lists from News and Announcements, published items only. Tenders and
// events are in the Media Center, not here (D-132).
/** How many items each homepage list shows; the News and Notices pages list the rest. */
const HOMEPAGE_ITEMS = { news: 6, notices: 5 }

export default async function HomePage() {
  const [latestUpdates, notices, contact, deadline] = await Promise.all([
    listNews(HOMEPAGE_ITEMS.news),
    listNotices(HOMEPAGE_ITEMS.notices),
    contactDetails(),
    registrationNotice(),
  ])
  return (
    // The design's page colour behind every section, in both themes (D-138). Other pages move to
    // it as their slices restyle them; the layout's body is still white until then.
    <div className="bg-page text-body">
      <JsonLd data={organisation(contact)} />
      <Hero />
      <QuickServices />
      <LatestUpdates items={latestUpdates} />
      <PublicNotices items={notices} />
      <ContactSection />
      {deadline ? <RegistrationNotice notice={deadline} /> : null}
      <RevealOnScroll />
    </div>
  )
}
