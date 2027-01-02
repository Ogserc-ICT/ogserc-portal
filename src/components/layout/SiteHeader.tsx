import { Crest } from '@/components/layout/Crest'
import { HeaderScroll } from '@/components/layout/HeaderScroll'
import { Logo } from '@/components/layout/Logo'
import { MainNav } from '@/components/layout/MainNav'
import { MobileMenu } from '@/components/layout/MobileMenu'
import { SeasonalLights } from '@/components/layout/SeasonalLights'
import { ThemeSwitch } from '@/components/layout/ThemeSwitch'
import { UtilityBar } from '@/components/layout/UtilityBar'
import { Container } from '@/components/ui/Container'
import { contactDetails as readContactDetails, phoneHref } from '@/lib/cms/content'
import { mainMenu, utilityLinks } from '@/lib/navigation'
import { SEASONAL_LIGHTS } from '@/lib/season'
import { DARK_THEME_LIVE } from '@/lib/theme'

/**
 * The design's header (D-131, D-137): the utility bar (desktop), then a rounded "pill" holding the
 * wordmark, the main menu, the gold Consumer Complaint button and the crest. Below lg the pill
 * holds the crest, the wordmark and the Menu button, which opens the full-screen menu.
 *
 * The header sticks to the top; on desktop the utility bar scrolls away first. Once the page has
 * scrolled 40px the pill's background shrinks from 72px to 60px and turns to glass. Its own box
 * never changes size, so nothing below it moves (transform and opacity only, in globals.css).
 *
 * The header (and so the menus and the phone menu inside it) is dark in both themes, like the hero
 * and the title bands it sits over (owner, D-147).
 *
 * When SEASONAL_LIGHTS is set, a string of lights hangs above it on desktop (D-164). The strip is
 * 44px tall, so the scroll marker moves down by the same amount.
 */
export async function SiteHeader() {
  const { phone, email } = await readContactDetails()
  return (
    <>
      {SEASONAL_LIGHTS ? <SeasonalLights set={SEASONAL_LIGHTS} /> : null}
      <div
        aria-hidden="true"
        data-scroll-marker
        className={`pointer-events-none absolute top-10 left-0 h-px w-px ${SEASONAL_LIGHTS ? 'lg:top-21' : ''}`}
      />
      <header data-site-header data-theme="dark" className="sticky top-0 z-40 lg:-top-9">
        <HeaderScroll />
        <UtilityBar />
        <Container className="pt-4 pb-2 lg:pt-1">
          <div className="relative isolate flex h-15 items-center gap-1 pr-2 pl-3 min-[24rem]:gap-2 sm:gap-3 lg:h-18 lg:pr-3 lg:pl-5">
            <span aria-hidden="true" className="header-pill absolute inset-0 -z-10">
              <span className="header-pill-solid absolute inset-0 rounded-full border border-edge bg-surface/95 shadow-sm" />
              <span className="header-pill-glass absolute inset-0 rounded-full border border-edge bg-surface/75 shadow-md backdrop-blur-md" />
            </span>
            <span className="order-first shrink-0 lg:order-last">
              <Crest />
            </span>
            <Logo />
            <MainNav entries={mainMenu} />
            {/* The theme switch, in the bar at every width: on phones just before the Menu button
                (owner, D-146), on desktop after the menu. */}
            {DARK_THEME_LIVE ? (
              <span className="ml-auto inline-flex lg:ml-0">
                <ThemeSwitch className="text-heading" />
              </span>
            ) : null}
            <div className={DARK_THEME_LIVE ? 'lg:hidden' : 'ml-auto lg:hidden'}>
              <MobileMenu
                entries={mainMenu}
                utility={utilityLinks}
                contact={{ phone, phoneHref: phoneHref(phone), email }}
                brand={
                  <span className="flex items-center gap-2">
                    <Crest />
                    <Logo priority={false} />
                  </span>
                }
              />
            </div>
          </div>
        </Container>
      </header>
    </>
  )
}
