// The words of a site search (FR-SRCH-01 to FR-SRCH-03, D-121). Pure, so it can be unit tested.
// Only letters and digits are kept, so a query can never carry full-text operators; the query
// still goes to Postgres as a parameter, never as part of the SQL text.

export const SEARCH_PATH = '/search'
/** Longest query kept, in characters, and most words used. */
export const MAX_QUERY_CHARS = 100
export const MAX_QUERY_WORDS = 8
/** Fewest letters or digits a search needs. */
export const MIN_QUERY_CHARS = 2

/** Marks around matching words in an excerpt (set in the SQL; removed from the indexed text first). */
export const HIGHLIGHT_START = '⟦'
export const HIGHLIGHT_END = '⟧'

export type ParsedQuery = { text: string; words: string[]; tooShort: boolean }

/** The visitor's query as shown back to them, and its words, lowercased. */
export function parseQuery(raw: unknown): ParsedQuery {
  const value = Array.isArray(raw) ? raw[0] : raw
  const text = (typeof value === 'string' ? value : '').replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY_CHARS)
  const words = (text.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu) ?? []).slice(0, MAX_QUERY_WORDS)
  return { text, words, tooShort: text !== '' && words.join('').length < MIN_QUERY_CHARS }
}

/** Every word, each also matching longer words that start with it ("regul" finds "regulations"). */
export const prefixTsquery = (words: readonly string[]): string => words.map((word) => `${word}:*`).join(' & ')

/** Edit distance with swapped neighbours counting as one edit ("tarfif" → "tariff" is 1). */
export function editDistance(a: string, b: string, max = Infinity): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  const rows: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) rows[0]![j] = j
  for (let i = 1; i <= a.length; i++) {
    let best = Infinity
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let value = Math.min(rows[i - 1]![j]! + 1, rows[i]![j - 1]! + 1, rows[i - 1]![j - 1]! + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) value = Math.min(value, rows[i - 2]![j - 2]! + 1)
      rows[i]![j] = value
      best = Math.min(best, value)
    }
    if (best > max) return max + 1
  }
  return rows[a.length]![b.length]!
}

/** A word on the site and how many items use it. */
export type SiteWord = { word: string; items: number }

/** Edits allowed for a word of this length: none under 4 letters, 1 up to 5, then 2. */
const allowedEdits = (length: number) => (length < 4 ? 0 : length <= 5 ? 1 : 2)

/**
 * "Did you mean": each query word that matches no word on the site (exactly or as the start of one)
 * replaced by the closest site word by spelling, preferring fewer edits, then words more items use.
 * Null when nothing would change.
 */
export function suggestSpelling(words: readonly string[], siteWords: readonly SiteWord[]): string | null {
  let changed = false
  const suggested = words.map((word) => {
    const edits = allowedEdits(word.length)
    if (edits === 0 || /\d/.test(word) || siteWords.some((site) => site.word.startsWith(word))) return word
    let best: { word: string; distance: number; items: number } | null = null
    for (const site of siteWords) {
      const distance = editDistance(word, site.word, edits)
      if (distance > edits) continue
      if (!best || distance < best.distance || (distance === best.distance && (site.items > best.items || (site.items === best.items && site.word < best.word)))) {
        best = { word: site.word, distance, items: site.items }
      }
    }
    if (!best) return word
    changed = true
    return best.word
  })
  return changed ? suggested.join(' ') : null
}

/** An excerpt split into plain and matching parts, for rendering without HTML strings. */
export function highlightParts(excerpt: string): { text: string; match: boolean }[] {
  const parts: { text: string; match: boolean }[] = []
  for (const [index, piece] of excerpt.split(new RegExp(`[${HIGHLIGHT_START}${HIGHLIGHT_END}]`)).entries()) {
    if (piece) parts.push({ text: piece, match: index % 2 === 1 })
  }
  return parts
}
