import { type SiteLink, routes } from '@/lib/navigation'

// The Mandate pages whose words are a Pages entry staff write (Step 13 slice 1, D-151):
// Whistleblowing, Petitions, and Hearings & Dispute Resolution. Information only: how each works and
// how to reach OGSERC today. Submitting online is Phase 2 and 3 (CLAUDE.md), so these pages have no
// forms. Each is found by its web address, the same in the Pages collection and in the site's
// address. Until its entry is published, the address shows "This section is being prepared" (D-101).

export type MandateTextPage = { slug: string; route: SiteLink }

export const MANDATE_TEXT_PAGES: MandateTextPage[] = [
  { slug: 'whistleblowing', route: routes.whistleblowing },
  { slug: 'petitions', route: routes.petitions },
  { slug: 'hearings-and-dispute-resolution', route: routes.hearings },
]

export const findMandateTextPage = (slug: string): MandateTextPage | undefined => MANDATE_TEXT_PAGES.find((page) => page.slug === slug)
