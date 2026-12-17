/**
 * Site structure from SRS Section 4: utility bar, main menu (six items, D-075), footer links.
 *
 * Each link records the page's final URL and whether that page exists yet. Links to pages that are
 * not built yet go to the shared "This section is being prepared" page. When a later build step
 * creates a page, set `ready: true` on its entry (docs/DECISIONS.md D-027). Since Step 13 every
 * link is ready (D-151); a unit test keeps it so.
 */

import { DOCUMENT_CATEGORIES } from '@/lib/documents/categories'
import { privacyPolicy, termsOfService } from '@/lib/legal/legal-pages'

export const PENDING_PATH = '/being-prepared'

export type SiteLink = { label: string; path: string; ready: boolean }

export type ResolvedLink = { label: string; href: string }

export type MenuEntry =
  | { kind: 'link'; id: string; label: string; href: string }
  | { kind: 'group'; id: string; label: string; links: ResolvedLink[] }

export const hrefFor = (link: SiteLink): string => (link.ready ? link.path : PENDING_PATH)

const resolve = (link: SiteLink): ResolvedLink => ({ label: link.label, href: hrefFor(link) })

export const routes = {
  about: { label: 'About Us', path: '/about', ready: true },
  history: { label: 'Our History', path: '/about/history', ready: true },
  // SRS Section 4's "Our Mission", renamed with the owner's agreement (D-061).
  visionMissionValues: { label: 'Vision, Mission & Values', path: '/about/mission', ready: true },
  structure: { label: "OGSERC's Structure", path: '/about/structure', ready: true },
  contact: { label: 'Contact Us', path: '/contact', ready: true },
  // The licencee register, profiles and verification (step 8 slice 2, D-109).
  licences: { label: 'Licences', path: '/licences', ready: true },
  licenceVerification: { label: 'Verify a Licence', path: '/licences/verify', ready: true },
  // Licence categories, what each needs and how to apply (step 8 slice 3, D-110).
  licensing: { label: 'Licensing & Registration', path: '/mandate/licensing-and-registration', ready: true },
  // Published questions grouped by topic (step 10 slice 1, D-119).
  faqs: { label: 'FAQs', path: '/faqs', ready: true },
  // Site search over published content (step 10 slice 3, D-121).
  search: { label: 'Search', path: '/search', ready: true },
  // Information pages from the Pages collection; each shows "This section is being prepared" until
  // its entry is published. No forms: online submission is a later phase (D-151).
  whistleblowing: { label: 'Whistleblowing', path: '/mandate/whistleblowing', ready: true },
  petitions: { label: 'Petitions', path: '/mandate/petitions', ready: true },
  hearings: { label: 'Hearings & Dispute Resolution', path: '/mandate/hearings-and-dispute-resolution', ready: true },
  // The page itself shows "This section is being prepared" until its CMS text is published (D-101).
  consumerComplaint: { label: 'Consumer Complaint', path: '/consumer-complaint', ready: true },
  // The overview with filters, and every category page (step 6 slice 3, D-104).
  regulatoryInstruments: { label: 'Regulatory Instruments', path: '/regulatory-instruments', ready: true },
  // A document list until step 7 adds the tariff lookup.
  energyCaps: { label: 'Energy Caps', path: '/regulatory-instruments/energy-caps', ready: true },
  forms: { label: 'Forms', path: '/regulatory-instruments/forms', ready: true },
  consultation: {
    label: 'Consultation',
    path: '/regulatory-instruments/consultation',
    ready: true,
  },
  ordersAndDirectives: {
    label: 'Orders & Directives',
    path: '/regulatory-instruments/orders-and-directives',
    ready: true,
  },
  downloads: { label: 'Downloads', path: '/resources/downloads', ready: true },
  // Every published report with type and year filters, and the statistics reports (step 9 slice 4, D-117).
  // Text pages from the CMS, "being prepared" until published, like Consumer Complaint (step 9 slice 5, D-118).
  tariffAndMetering: { label: 'Tariff & Metering Information', path: '/resources/tariff-and-metering', ready: true },
  consumerEducation: { label: 'Consumer Education', path: '/resources/consumer-education', ready: true },
  usefulLinks: { label: 'Useful Links', path: '/resources/useful-links', ready: true },
  reportsAndPublications: { label: 'Reports & Publications', path: '/resources/reports-and-publications', ready: true },
  statistics: { label: 'Statistics', path: '/resources/statistics', ready: true },
  // Lists the homepage's Latest updates until the News collection exists (D-068).
  news: { label: 'News', path: '/media-center/news', ready: true },
  // Open and closed tenders, each with its own page (step 9 slice 1, D-113).
  tenders: { label: 'Tenders', path: '/media-center/tenders', ready: true },
  // Upcoming and past events, each with its own page (step 9 slice 2, D-115).
  events: { label: 'Events', path: '/media-center/events', ready: true },
  // Photo and video galleries, videos loading only on play (step 9 slice 3, D-116).
  photosAndVideos: { label: 'Photos & Videos', path: '/media-center/photos-and-videos', ready: true },
  // Not in the SRS Section 4 Media Center menu; added with the owner's agreement (D-065).
  notices: { label: 'Public Notices', path: '/media-center/notices', ready: true },
  // Homepage quick service, not in SRS Section 4; added with the owner's agreement (D-088).
  registeredOperators: {
    label: 'Registered Operators',
    path: '/registered-operators',
    ready: true,
  },
} satisfies Record<string, SiteLink>

const menuGroups: { id: string; label: string; links: SiteLink[] }[] = [
  {
    id: 'about',
    label: 'About OGSERC',
    links: [routes.about, routes.history, routes.visionMissionValues, routes.structure],
  },
  {
    id: 'regulatory-instruments',
    label: 'Regulatory Instruments',
    links: DOCUMENT_CATEGORIES.map(({ value, label }) => ({
      label,
      path: `${routes.regulatoryInstruments.path}/${value}`,
      ready: true,
    })),
  },
  {
    id: 'mandate',
    label: 'Mandate',
    links: [
      routes.licensing,
      routes.whistleblowing,
      routes.petitions,
      routes.hearings,
    ],
  },
  {
    id: 'media-center',
    label: 'Media Center',
    links: [
      routes.news,
      routes.notices,
      routes.tenders,
      routes.events,
      routes.photosAndVideos,
    ],
  },
  {
    id: 'resources',
    label: 'Resources',
    links: [
      routes.downloads,
      routes.reportsAndPublications,
      routes.statistics,
      routes.tariffAndMetering,
      routes.consumerEducation,
      routes.usefulLinks,
    ],
  },
]

const groupPages = (id: string): (ResolvedLink & { path: string })[] => {
  const found = menuGroups.find((g) => g.id === id)
  if (!found) throw new Error(`Unknown menu group: ${id}`)
  return found.links.map((link) => ({ ...resolve(link), path: link.path }))
}

/** The Regulatory Instruments categories, in menu order, for the document pages' sidebar. */
export const instrumentCategories = () => groupPages('regulatory-instruments')

/** The About OGSERC pages, in menu order, for the section's own navigation. */
export const aboutPages = () => groupPages('about')

/** The Mandate pages, in menu order, for the section's own navigation (D-151). */
export const mandatePages = () => groupPages('mandate')

/** The Media Center pages, in menu order, for the section's own navigation (D-143). */
export const mediaCenterPages = () => groupPages('media-center')

/** The Resources pages, in menu order, for the section's own navigation (D-143). */
export const resourcesPages = () => groupPages('resources')

const group = (id: string): MenuEntry => {
  const found = menuGroups.find((g) => g.id === id)
  if (!found) throw new Error(`Unknown menu group: ${id}`)
  return { kind: 'group', id, label: found.label, links: found.links.map(resolve) }
}

const single = (id: string, link: SiteLink): MenuEntry => ({
  kind: 'link',
  id,
  label: link.label,
  href: hrefFor(link),
})

/**
 * The six main-menu items. SRS Section 4's order, except that User Profile is dropped and Consumer
 * Complaint, which leads to the same portal, moves to the end (owner, D-075).
 */
export const mainMenu: MenuEntry[] = [
  group('about'),
  group('regulatory-instruments'),
  group('mandate'),
  group('media-center'),
  group('resources'),
  single('consumer-complaint', routes.consumerComplaint),
]

export const utilityLinks: ResolvedLink[] = [
  routes.contact,
  routes.licences,
  routes.faqs,
  routes.search,
].map(resolve)

export const footerQuickLinks: ResolvedLink[] = [
  routes.about,
  { ...routes.regulatoryInstruments, label: 'Regulatory Framework' },
  routes.energyCaps,
  { ...routes.licences, label: 'Licences & Permits' },
  { ...routes.consumerComplaint, label: 'Consumer Complaints' },
  { ...routes.news, label: 'News & Updates' },
].map(resolve)

/**
 * FR-WEB-06 legal pages. The owner dropped the Cookie Notice, Accessibility Statement and Sitemap
 * links; cookies are a section of the Privacy Policy (D-074).
 */
export const legalLinks: ResolvedLink[] = [privacyPolicy, termsOfService].map((page) => ({
  label: page.title,
  href: page.path,
}))
