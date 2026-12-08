// Tenders (SRS Section 4 Media Center, FR-WEB-02, D-113). Pure, so it can be unit tested. A tender is
// open until its closing date and time; it closes by itself, nobody has to change it (D-092).

export const TENDERS_PATH = '/media-center/tenders'
export const tenderHref = (slug: string) => `${TENDERS_PATH}/${slug}`

/** A tender as lists show it. */
export type TenderSummary = {
  id: string
  slug: string
  title: string
  reference?: string
  /** YYYY-MM-DD. */
  publishedDate: string
  /** The closing instant, ISO (UTC). */
  closesAt: string
  summary: string
}

export const isTenderOpen = (closesAt: string, now: Date = new Date()): boolean => now.getTime() < Date.parse(closesAt)

/** Open tenders, closing soonest first; then closed ones, most recently closed first. */
export function groupTenders(items: readonly TenderSummary[], now: Date = new Date()) {
  const byClosing = (a: TenderSummary, b: TenderSummary) => Date.parse(a.closesAt) - Date.parse(b.closesAt)
  const open = items.filter((item) => isTenderOpen(item.closesAt, now)).sort(byClosing)
  const closed = items.filter((item) => !isTenderOpen(item.closesAt, now)).sort((a, b) => byClosing(b, a))
  return { open, closed }
}
