import path from 'node:path'

import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import type { PayloadRequest } from 'payload'

import { withoutDocumentLocks } from './data/without-document-locks'

// The stakeholders engagement meeting of 16 December 2026 on the draft Order and Consultation Paper
// OGSERC/CP/2026/001 (owner, 2026-12-08): a consultation notice with the meeting's date, time and
// venue, OGSERC's two printed flyers, and a homepage slide that leads to the notice. The wording is
// taken from the flyers and OGSERC's invitation letter. Where they differ on the venue, the notice
// follows the letter and the second flyer (AAE&T Limited, formerly Park Inn by Radisson) with the
// street address of the first flyer; staff can change any of it in the admin panel.
//
// Runs once per database: it skips the notice if its web address is taken, reuses its own images,
// and adds the slide only if no slide links to the notice and there is room (six at most). It never
// changes or removes anything staff made. Reads only this file and src/assets/.

const ASSETS = path.resolve(process.cwd(), 'src/assets')
const SLUG = 'stakeholders-meeting-16-december-2026'
const NOTICE_PATH = `/media-center/notices/${SLUG}`
const PAPER_PATH = '/regulatory-instruments/consultation/ogserc-cp-2026-001'
const ORDER_PATH = '/regulatory-instruments/consultation/draft-order-state-grid-and-ogem'
const EMAIL = 'info@ogserc.org.ng'

type Photo = { file: string; alt: string }

const FLYERS: Photo[] = [
  {
    file: 'notices/stakeholder-meeting-flyer-1.jpg',
    alt:
      'OGSERC flyer: You are invited. Stakeholder Meeting on the Regularization of Unlicensed Electricity Distribution in the Sagamu Interchange, Ota and Agbara Areas, and Gas Supply for Embedded Generation. Wednesday 16 December 2026, 10:00 am, at AA Entertainment Hotel (Park Inn by Radisson Abeokuta), No. 1, IBB Boulevard, Kuto Roundabout, Abeokuta, Ogun State. It lists the agenda and who should attend, as in the notice above, and enquiries to the Secretary to the Commission or info@ogserc.org.ng. Partners: Ministry of Industry, Trade and Investment, Ogun State; German Cooperation; GIZ.',
  },
  {
    file: 'notices/stakeholder-meeting-flyer-2.jpg',
    alt:
      "OGSERC and Ogun State flyer: Stakeholders Engagement Meeting on Draft Order on the State's Grid and Electricity Market, Gas for Embedded Generation and Regularization of Distribution in the Sagamu Interchange, Ota and Agbara Areas. Wednesday 16 December 2026, 10:00 am to 3:00 pm. Venue: AAE&T Limited (formerly Park Inn by Radisson), Kuto, Abeokuta. With a photograph of a conference audience and a QR code.",
  },
]
const SLIDE_IMAGE: Photo = {
  file: 'notices/stakeholder-meeting-hero.jpg',
  alt: 'Graphic: a calendar card for Wednesday 16 December 2026, 10:00 am to 3:00 pm, on OGSERC green and gold',
}

// --- Rich text (Payload's Lexical format), as in 20261124_103400_real_content ----------------------

type Inline = string | { link: string; text: string; bold?: boolean }
type LexicalNode = { type: string; version: number; [key: string]: unknown }

const textNode = (text: string, format = 0): LexicalNode => ({ type: 'text', version: 1, text, format, detail: 0, mode: 'normal', style: '' })
const inline = (part: Inline): LexicalNode =>
  typeof part === 'string'
    ? textNode(part)
    : { type: 'link', version: 3, fields: { url: part.link, linkType: 'custom', newTab: false }, direction: null, format: '', indent: 0, children: [textNode(part.text, part.bold ? 1 : 0)] }
const element = (type: string, children: LexicalNode[], extra: Record<string, unknown> = {}): LexicalNode & { children: LexicalNode[] } => ({
  type,
  version: 1,
  direction: null,
  format: '',
  indent: 0,
  ...extra,
  children,
})
const paragraph = (...parts: Inline[]) => element('paragraph', parts.map(inline), { textFormat: 0 })
const heading = (text: string) => element('heading', [textNode(text)], { tag: 'h2' })
const list = (items: string[]) =>
  element(
    'list',
    items.map((text, n) => element('listitem', [textNode(text)], { value: n + 1 })),
    { listType: 'bullet', tag: 'ul', start: 1 },
  )
const root = (children: LexicalNode[]) => ({
  root: { type: 'root', version: 1, direction: null, format: '' as const, indent: 0, children },
})

const body = () =>
  root([
    paragraph(
      'The Ogun State Electricity Regulatory Commission (OGSERC) invites you to a stakeholder meeting on the proposed ',
      { link: ORDER_PATH, text: 'OGSERC (Establishment of the Ogun State Grid and the Ogun Electricity Market) Order, 2026' },
      ' and ',
      { link: PAPER_PATH, text: 'Consultation Paper OGSERC/CP/2026/001' },
      ', both circulated on 16 November 2026.',
    ),
    paragraph(
      'The meeting is convened to present the key issues, regulatory proposals and policy implications contained in the consultation paper and the Order, and to seek the input and perspectives of stakeholders.',
    ),
    heading('On the agenda'),
    list([
      'Designating Sagamu Interchange, Ota and Agbara as Industrial Distribution Zones within the Ogun State Grid',
      'Bringing unlicensed distribution networks under regulation through the investment model',
      'Zone Agreements, customer contracts and supply standards',
      'A Regulated Gas Price for embedded generators that sell to the State Grid',
    ]),
    heading('Who should attend'),
    list([
      'Licensed distribution companies: IBEDC, EKEDC and Ikeja Electric',
      'Entities distributing electricity without a licence in the Areas',
      'Industrial and commercial customers in the Areas',
      'Generators and gas suppliers',
      'All other stakeholders and members of the public',
    ]),
    heading('Partners'),
    paragraph('Ministry of Industry, Trade and Investment, Ogun State. Supported by German Cooperation and GIZ.'),
  ])

// --- Writing it ------------------------------------------------------------------------------------

type Id = number | string

/** See 20261124_103400_real_content: the S3 plugin otherwise reuses the request's first file (D-097). */
function forgetPreviousUpload(req: PayloadRequest) {
  if (req.context) delete (req.context as Record<string, unknown>)._payloadCloudStorage
  req.file = undefined
  req.payloadUploadSizes = undefined
}

async function image({ payload, req }: MigrateUpArgs, photo: Photo): Promise<Id> {
  const filename = path.basename(photo.file)
  const { docs } = await payload.find({
    collection: 'media',
    where: { and: [{ filename: { equals: filename } }, { alt: { equals: photo.alt } }] },
    limit: 1,
    depth: 0,
    req,
  })
  if (docs[0]) return docs[0].id
  forgetPreviousUpload(req)
  return (await payload.create({ collection: 'media', data: { alt: photo.alt }, filePath: path.join(ASSETS, photo.file), req })).id
}

async function apply(args: MigrateUpArgs): Promise<void> {
  const { payload, req } = args

  const { totalDocs } = await payload.count({ collection: 'announcements', where: { slug: { equals: SLUG } }, req })
  if (totalDocs === 0) {
    // One at a time: they share the migration's transaction, so a failure stops at the first.
    const flyers: Id[] = []
    for (const flyer of FLYERS) flyers.push(await image(args, flyer))
    await payload.create({
      collection: 'announcements',
      req,
      data: {
        title: 'Stakeholders Engagement Meeting on the Draft Order, Wednesday 16 December 2026',
        slug: SLUG,
        category: 'consultation-notice',
        postedDate: '2026-12-08T00:00:00.000Z',
        summary:
          'OGSERC invites stakeholders to a meeting on the draft Order on the State Grid and the Ogun Electricity Market and Consultation Paper OGSERC/CP/2026/001: Wednesday 16 December 2026, 10:00 am, Kuto, Abeokuta.',
        meeting: {
          date: '2026-12-16T00:00:00.000Z',
          time: '10:00 am to 3:00 pm',
          venue: 'AAE&T Limited (formerly Park Inn by Radisson)',
          address: 'No. 1, IBB Boulevard, Kuto Roundabout, Abeokuta, Ogun State',
        },
        body: body(),
        flyers: flyers as number[],
        enquiries: { note: 'The Secretary to the Commission, OGSERC, Floor 5, OPIC Towers, Oke-Ilewo, Abeokuta.', email: EMAIL },
        relatedLinks: [
          { label: 'Read the consultation paper', link: PAPER_PATH },
          { label: 'Read the draft Order', link: ORDER_PATH },
        ],
        _status: 'published',
      },
    })
  }

  // The homepage slide goes first, so the meeting is the first thing visitors see.
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0, req })
  const slides = settings.heroSlides ?? []
  if (slides.length >= 6 || slides.some((slide) => slide.actionLink === NOTICE_PATH)) return
  const slideImage = await image(args, SLIDE_IMAGE)
  await payload.updateGlobal({
    slug: 'site-settings',
    req,
    data: {
      heroSlides: [
        {
          image: slideImage as number,
          headline: 'Stakeholders meeting on 16 December',
          text: "On the draft Order on the State's Grid and Electricity Market. Wednesday, 10:00 am, Kuto, Abeokuta.",
          actionLabel: 'See the details',
          actionContext: 'of the stakeholders meeting',
          actionLink: NOTICE_PATH,
        },
        ...slides,
      ],
    },
  })
}

async function revert({ payload, req }: MigrateDownArgs): Promise<void> {
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0, req })
  const slides = settings.heroSlides ?? []
  if (slides.some((slide) => slide.actionLink === NOTICE_PATH)) {
    await payload.updateGlobal({
      slug: 'site-settings',
      req,
      data: { heroSlides: slides.filter((slide) => slide.actionLink !== NOTICE_PATH) },
    })
  }
  await payload.delete({ collection: 'announcements', where: { slug: { equals: SLUG } }, req })
  for (const photo of [...FLYERS, SLIDE_IMAGE]) {
    await payload.delete({
      collection: 'media',
      where: { and: [{ filename: { equals: path.basename(photo.file) } }, { alt: { equals: photo.alt } }] },
      req,
    })
  }
}

// Locking off while it runs, so it also runs on a fresh database (D-106).
export const up = (args: MigrateUpArgs): Promise<void> => withoutDocumentLocks(args.payload, () => apply(args))
export const down = (args: MigrateDownArgs): Promise<void> => withoutDocumentLocks(args.payload, () => revert(args))
