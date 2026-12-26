// The Photos & Videos page's address, pages and lists (FR-NEWS-04, D-154). Pure, so it can be unit
// tested. Values from the address are only compared with what is published; none reaches a query.

export const PHOTOS_PATH = '/media-center/photos-and-videos'

/** Photos on a page, on every screen, so a link to a page shows the same photos everywhere. */
export const PHOTOS_PER_PAGE = 40
/** How many of them a phone shows before "Show more". */
export const PHOTOS_FIRST_ON_PHONES = 20
export const VIDEOS_PER_PAGE = 20

type SearchParams = Record<string, string | string[] | undefined>

/** What the visitor asked for: a category's photos, the videos, or (neither) all photos. */
export type PhotoView = { category?: string; videos?: true }

const first = (value: string | string[] | undefined): string => (Array.isArray(value) ? value[0] : value) ?? ''

/** The view and page number in an address. An unknown category means all photos; a bad page, page 1. */
export function parsePhotoView(params: SearchParams, categories: { slug: string }[]): PhotoView & { page: number } {
  const page = /^[1-9]\d{0,4}$/.test(first(params.page)) ? Number(first(params.page)) : 1
  if (first(params.show) === 'videos') return { videos: true, page }
  const category = first(params.category)
  return { ...(categories.some(({ slug }) => slug === category) ? { category } : {}), page }
}

/** The address of a view's page; page 1 and "all photos" are left out. */
export function photosHref({ category, videos }: PhotoView, page = 1): string {
  const query = new URLSearchParams({
    ...(videos ? { show: 'videos' } : category ? { category } : {}),
    ...(page > 1 ? { page: String(page) } : {}),
  }).toString()
  return query ? `${PHOTOS_PATH}?${query}` : PHOTOS_PATH
}

/** One page of a list. A page past the end is the last one. */
export function pageOf<T>(items: T[], page: number, perPage: number): { items: T[]; page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(items.length / perPage))
  const current = Math.min(Math.max(1, page), pages)
  return { items: items.slice((current - 1) * perPage, current * perPage), page: current, pages }
}

/** The page numbers to show: the first, the last and those beside the current one; null is a gap. */
export function pageNumbers(page: number, pages: number): (number | null)[] {
  const near = [1, page - 1, page, page + 1, pages].filter((n) => n >= 1 && n <= pages)
  const shown = [...new Set(near)].sort((a, b) => a - b)
  return shown.flatMap((n, i) => {
    const gap = n - (shown[i - 1] ?? n - 1)
    // A gap of one page shows that page: "…" would take as much room.
    return gap === 2 ? [n - 1, n] : gap > 2 ? [null, n] : [n]
  })
}

/** The first of each, by `key`: a picture used in two places shows once. */
export function uniqueBy<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>()
  return items.filter((item) => {
    const value = key(item)
    return seen.has(value) ? false : Boolean(seen.add(value))
  })
}
