import { ContactSection } from '@/components/home/ContactSection'
import { Events } from '@/components/home/Events'
import { Hero } from '@/components/home/Hero'
import { LatestUpdates } from '@/components/home/LatestUpdates'
import { PublicNotices } from '@/components/home/PublicNotices'
import { QuickServices } from '@/components/home/QuickServices'
import { Tenders } from '@/components/home/Tenders'
import { RevealOnScroll } from '@/components/motion/RevealOnScroll'
import { JsonLd } from '@/components/seo/JsonLd'
import { Container } from '@/components/ui/Container'
import { contactDetails, listNews, listNotices } from '@/lib/cms/content'
import { groupEvents } from '@/lib/events/events'
import { listEvents } from '@/lib/events/store'
import { organisation } from '@/lib/structured-data'
import { listTenders } from '@/lib/tenders/store'
import { groupTenders } from '@/lib/tenders/tenders'

// Homepage sections in FR-WEB-02 order. Header and footer come from the layout. Everything comes
// from the CMS (D-096): the slides and contact details from the site settings, the lists from News
// and Announcements, published items only.
// Tenders show only while one is open, and Events while one is upcoming (D-062, D-113, D-115).
/** How many items each homepage list shows; the News, Notices, Tenders and Events pages list the rest. */
const HOMEPAGE_ITEMS = { news: 6, notices: 5, tenders: 3, events: 3 }

export default async function HomePage() {
  const [latestUpdates, notices, tenders, events, contact] = await Promise.all([
    listNews(HOMEPAGE_ITEMS.news),
    listNotices(HOMEPAGE_ITEMS.notices),
    listTenders(),
    listEvents(),
    contactDetails(),
  ])
  const openTenders = groupTenders(tenders).open.slice(0, HOMEPAGE_ITEMS.tenders)
  const upcomingEvents = groupEvents(events).upcoming.slice(0, HOMEPAGE_ITEMS.events)
  return (
    <>
      <JsonLd data={organisation(contact)} />
      <Hero />
      <QuickServices />
      <LatestUpdates items={latestUpdates} />
      <PublicNotices items={notices} />
      {openTenders.length > 0 || upcomingEvents.length > 0 ? (
        <div className="pb-12 sm:pb-16">
          <Container className="grid gap-12 lg:grid-cols-2 lg:gap-8">
            {openTenders.length > 0 ? <Tenders items={openTenders} /> : null}
            {upcomingEvents.length > 0 ? <Events items={upcomingEvents} /> : null}
          </Container>
        </div>
      ) : null}
      <ContactSection />
      <RevealOnScroll />
    </>
  )
}
