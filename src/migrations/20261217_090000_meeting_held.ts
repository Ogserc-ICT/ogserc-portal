import path from 'node:path'

import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

import { withoutDocumentLocks } from './data/without-document-locks'

// The stakeholders meeting of 16 December 2026 has been held (owner, 2026-12-17, D-150). The homepage
// slideshow returns: "Show only the first slide" is unticked if the meeting's slide is the one held,
// and the meeting's slide is removed; the other slides were never touched (D-112). The notice, its
// Latest updates item and the consultation's update now say the meeting was held, and nothing more.
// The notice and flyers stay as a record (D-111).
//
// Each text changes only if it is still the wording the earlier migrations wrote, so staff's edits are
// kept, and running it again changes nothing.

const SLUG = 'stakeholders-meeting-16-december-2026'
const NOTICE_PATH = `/media-center/notices/${SLUG}`
const SLIDE_IMAGE = {
  file: 'notices/stakeholder-meeting-hero.jpg',
  alt: 'Graphic: a calendar card for Wednesday 16 December 2026, 10:00 am to 3:00 pm, on OGSERC green and gold',
}
const SLIDE = {
  headline: 'Stakeholders meeting on 16 December',
  text: "On the draft Order on the State's Grid and Electricity Market. Wednesday, 10:00 am, Kuto, Abeokuta.",
  actionLabel: 'See the details',
  actionContext: 'of the stakeholders meeting',
  actionLink: NOTICE_PATH,
}

type Collection = 'announcements' | 'news'
type Swap = { from: string; to: string }
type FieldChange = { collection: Collection; slug: string; field: 'summary' } & Swap

const FIELD_CHANGES: FieldChange[] = [
  {
    collection: 'announcements',
    slug: SLUG,
    field: 'summary',
    from: 'OGSERC invites stakeholders to a meeting on the draft Order on the State Grid and the Ogun Electricity Market and Consultation Paper OGSERC/CP/2026/001: Wednesday 16 December 2026, 10:00 am, Kuto, Abeokuta.',
    to: 'OGSERC held a stakeholders meeting on the draft Order on the State Grid and the Ogun Electricity Market and Consultation Paper OGSERC/CP/2026/001 on Wednesday 16 December 2026 in Kuto, Abeokuta.',
  },
  {
    collection: 'news',
    slug: SLUG,
    field: 'summary',
    from: "OGSERC invites stakeholders to a meeting on the draft Order on the State's Grid and Electricity Market and Consultation Paper OGSERC/CP/2026/001: Wednesday 16 December 2026, 10:00 am to 3:00 pm, Kuto, Abeokuta.",
    to: "OGSERC held a stakeholders meeting on the draft Order on the State's Grid and Electricity Market and Consultation Paper OGSERC/CP/2026/001 on Wednesday 16 December 2026 in Kuto, Abeokuta.",
  },
  {
    collection: 'news',
    slug: 'ogserc-cp-2026-001',
    field: 'summary',
    from: 'Consultation paper OGSERC/CP/2026/001 and the draft Order were open for comment until 7 December 2026. The stakeholders meeting on them is on Wednesday 16 December 2026 in Abeokuta.',
    to: 'Consultation paper OGSERC/CP/2026/001 and the draft Order were open for comment until 7 December 2026. The stakeholders meeting on them was held on Wednesday 16 December 2026 in Abeokuta.',
  },
]

// The notice's text (20261208_085100_stakeholder_meeting), one text node each.
const BODY_CHANGES: Swap[] = [
  {
    from: 'The Ogun State Electricity Regulatory Commission (OGSERC) invites you to a stakeholder meeting on the proposed ',
    to: 'The Ogun State Electricity Regulatory Commission (OGSERC) held a stakeholder meeting on Wednesday 16 December 2026 on the proposed ',
  },
  {
    from: 'The meeting is convened to present the key issues, regulatory proposals and policy implications contained in the consultation paper and the Order, and to seek the input and perspectives of stakeholders.',
    to: 'The meeting was convened to present the key issues, regulatory proposals and policy implications contained in the consultation paper and the Order, and to seek the input and perspectives of stakeholders.',
  },
  { from: 'Who should attend', to: 'Who was invited' },
]

type Args = MigrateUpArgs | MigrateDownArgs
type Node = { text?: unknown; children?: unknown }

const flip = (swap: Swap, forward: boolean): Swap => (forward ? swap : { from: swap.to, to: swap.from })

async function findBySlug({ payload, req }: Args, collection: Collection, slug: string) {
  const { docs } = await payload.find({ collection, where: { slug: { equals: slug } }, limit: 1, depth: 0, req })
  return docs[0] as unknown as (Record<string, unknown> & { id: number }) | undefined
}

/** Replaces whole text nodes that still read `from`; returns how many it changed. */
function swapText(node: Node, swaps: Swap[]): number {
  let changed = 0
  const swap = swaps.find((s) => s.from === node.text)
  if (swap) {
    node.text = swap.to
    changed++
  }
  if (Array.isArray(node.children)) for (const child of node.children as Node[]) changed += swapText(child, swaps)
  return changed
}

async function rewordFields(args: Args, forward: boolean): Promise<void> {
  for (const change of FIELD_CHANGES) {
    const { from, to } = flip(change, forward)
    const doc = await findBySlug(args, change.collection, change.slug)
    if (!doc || doc[change.field] !== from) continue
    await args.payload.update({
      collection: change.collection,
      id: doc.id,
      data: { [change.field]: to, _status: 'published' },
      req: args.req,
    })
  }
}

async function rewordNotice(args: Args, forward: boolean): Promise<void> {
  const { docs } = await args.payload.find({
    collection: 'announcements',
    where: { slug: { equals: SLUG } },
    limit: 1,
    depth: 0,
    req: args.req,
  })
  const body = docs[0]?.body
  if (!docs[0] || !body?.root) return
  // Changes the text nodes in place, so the rest of the text is saved exactly as it was.
  if (swapText(body.root as unknown as Node, BODY_CHANGES.map((swap) => flip(swap, forward))) === 0) return
  await args.payload.update({ collection: 'announcements', id: docs[0].id, data: { body, _status: 'published' }, req: args.req })
}

async function removeSlide({ payload, req }: MigrateUpArgs): Promise<void> {
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0, req })
  const slides = settings.heroSlides ?? []
  if (!slides.some((slide) => slide.actionLink === NOTICE_PATH)) return
  // Lift the hold only if it holds the meeting's slide: staff may have reused it for another.
  const heldMeeting = settings.heroFirstSlideOnly && slides[0]?.actionLink === NOTICE_PATH
  await payload.updateGlobal({
    slug: 'site-settings',
    req,
    data: {
      heroSlides: slides.filter((slide) => slide.actionLink !== NOTICE_PATH),
      ...(heldMeeting ? { heroFirstSlideOnly: false } : {}),
    },
  })
}

async function restoreSlide({ payload, req }: MigrateDownArgs): Promise<void> {
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0, req })
  const slides = settings.heroSlides ?? []
  if (slides.length >= 6 || slides.some((slide) => slide.actionLink === NOTICE_PATH)) return
  const { docs } = await payload.find({
    collection: 'media',
    where: { and: [{ filename: { equals: path.basename(SLIDE_IMAGE.file) } }, { alt: { equals: SLIDE_IMAGE.alt } }] },
    limit: 1,
    depth: 0,
    req,
  })
  if (!docs[0]) return
  await payload.updateGlobal({
    slug: 'site-settings',
    req,
    data: { heroSlides: [{ image: docs[0].id, ...SLIDE }, ...slides], heroFirstSlideOnly: true },
  })
}

async function apply(args: MigrateUpArgs): Promise<void> {
  await removeSlide(args)
  await rewordFields(args, true)
  await rewordNotice(args, true)
}

async function revert(args: MigrateDownArgs): Promise<void> {
  await rewordNotice(args, false)
  await rewordFields(args, false)
  await restoreSlide(args)
}

// Locking off while it runs, so it also runs on a fresh database (D-106).
export const up = (args: MigrateUpArgs): Promise<void> => withoutDocumentLocks(args.payload, () => apply(args))
export const down = (args: MigrateDownArgs): Promise<void> => withoutDocumentLocks(args.payload, () => revert(args))
