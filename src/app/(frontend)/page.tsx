import { ContactSection } from '@/components/home/ContactSection'
import { Hero } from '@/components/home/Hero'
import { LatestUpdates } from '@/components/home/LatestUpdates'
import { PublicNotices } from '@/components/home/PublicNotices'
import { QuickServices } from '@/components/home/QuickServices'
import { Tenders } from '@/components/home/Tenders'
import { RevealOnScroll } from '@/components/motion/RevealOnScroll'
import { Container } from '@/components/ui/Container'
import { listNews, listNotices } from '@/lib/cms/content'
import { listTenders } from '@/lib/tenders/store'
import { groupTenders } from '@/lib/tenders/tenders'

// Homepage sections in FR-WEB-02 order. Header and footer come from the layout. Everything comes
// from the CMS (D-096): the slides and contact details from the site settings, the lists from News
// and Announcements, published items only.
// Tenders show only while one is open (D-062, D-113). Events are hidden until OGSERC has real ones;
// their component stays in src/components/home/ for when they return (Step 9 slice 2).
/** How many items each homepage list shows; the News, Notices and Tenders pages list the rest. */
const HOMEPAGE_ITEMS = { news: 6, notices: 5, tenders: 3 }

export default async function HomePage() {
  const [latestUpdates, notices, tenders] = await Promise.all([listNews(HOMEPAGE_ITEMS.news), listNotices(HOMEPAGE_ITEMS.notices), listTenders()])
  const openTenders = groupTenders(tenders).open.slice(0, HOMEPAGE_ITEMS.tenders)
  return (
    <>
      <Hero />
      <QuickServices />
      <LatestUpdates items={latestUpdates} />
      <PublicNotices items={notices} />
      {openTenders.length > 0 ? (
        <div className="pb-12 sm:pb-16">
          <Container className="grid gap-12 lg:grid-cols-2 lg:gap-8">
            <Tenders items={openTenders} />
          </Container>
        </div>
      ) : null}
      <ContactSection />
      <RevealOnScroll />
    </>
  )
}
