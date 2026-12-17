import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

import { withoutDocumentLocks } from './data/without-document-locks'

// Homepage slides 2 and 3 (20261124_103400_real_content) were written when their pages did not exist,
// so they lead to "This section is being prepared". Both pages exist now (D-104, D-107), so each slide
// leads to its own (Step 13 slice 1, D-151). A slide changes only if it still has its headline and
// the old link, so staff's edits are kept and a second run changes nothing.

const OLD_LINK = '/being-prepared'
const LINKS = [
  { headline: 'Know the energy caps for your area', link: '/regulatory-instruments/energy-caps' },
  { headline: 'Regulations, orders and codes in one place', link: '/regulatory-instruments' },
]

async function relink({ payload, req }: MigrateUpArgs | MigrateDownArgs, forward: boolean): Promise<void> {
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0, req })
  const slides = settings.heroSlides ?? []
  let changed = false
  const next = slides.map((slide) => {
    const match = LINKS.find(({ headline }) => headline === slide.headline)
    const [from, to] = forward ? [OLD_LINK, match?.link] : [match?.link, OLD_LINK]
    if (!match || slide.actionLink !== from || !to) return slide
    changed = true
    return { ...slide, actionLink: to }
  })
  if (changed) await payload.updateGlobal({ slug: 'site-settings', req, data: { heroSlides: next } })
}

// Locking off while it runs, so it also runs on a fresh database (D-106).
export const up = (args: MigrateUpArgs): Promise<void> => withoutDocumentLocks(args.payload, () => relink(args, true))
export const down = (args: MigrateDownArgs): Promise<void> => withoutDocumentLocks(args.payload, () => relink(args, false))
