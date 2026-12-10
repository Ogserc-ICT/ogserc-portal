import { type PostgresAdapter, sql } from '@payloadcms/db-postgres'

import { cms } from '@/lib/cms/content'

import { SEARCH_KINDS, type SearchKind } from './entries'
import { HIGHLIGHT_END, HIGHLIGHT_START, type SiteWord, prefixTsquery } from './query-text'

// The site search's queries (D-121), over the index of published content (D-120): drafts are never
// in it, so nothing here needs to filter them. Parameterised SQL only: the query words are values.
// Search words are not logged.

/** Most results one search returns. */
export const MAX_RESULTS = 100
/** Characters of an item's text looked at for its excerpt (the whole text is searched). */
const EXCERPT_SOURCE_CHARS = 50_000

export type SearchResult = { key: string; kind: SearchKind; title: string; date: string | null; path: string; excerpt: string }
export type ResultGroup = { kind: SearchKind; label: string; results: SearchResult[] }

async function database() {
  return ((await cms()).db as unknown as PostgresAdapter).drizzle
}

/** The best matches for every word (each also as a word start), best first. */
export async function searchIndex(words: readonly string[]): Promise<SearchResult[]> {
  if (words.length === 0) return []
  const options = `MaxWords=35, MinWords=15, MaxFragments=2, FragmentDelimiter=" … ", StartSel="${HIGHLIGHT_START}", StopSel="${HIGHLIGHT_END}"`
  const { rows } = await (await database()).execute(sql`
    with q as (select to_tsquery('english', ${prefixTsquery(words)}) as query),
    hits as (
      select key, kind, title, date, path, summary, body, ts_rank(search_vector, q.query) as rank
      from search_index, q
      where search_vector @@ q.query
      order by rank desc, date desc nulls last, title
      limit ${MAX_RESULTS}
    )
    select key, kind, title, date, path,
      ts_headline('english',
        translate(left(coalesce(summary, '') || ' ' || coalesce(body, ''), ${EXCERPT_SOURCE_CHARS}), ${HIGHLIGHT_START + HIGHLIGHT_END}, ''),
        q.query, ${options}) as excerpt
    from hits, q
    order by rank desc, date desc nulls last, title`)
  return (rows as SearchResult[]).map((row) => ({ ...row, excerpt: (row.excerpt ?? '').trim() }))
}

/** Results in the groups' fixed order (FR-SRCH-02); best first within each. */
export function groupResults(results: readonly SearchResult[]): ResultGroup[] {
  return SEARCH_KINDS.map(({ value, label }) => ({ kind: value, label, results: results.filter((result) => result.kind === value) })).filter(
    (group) => group.results.length > 0,
  )
}

/** The words used on the site, as written (not stemmed), with how many items use each, for "Did you mean". */
export async function siteWords(): Promise<SiteWord[]> {
  const { rows } = await (await database()).execute(sql`
    select word, ndoc as items from ts_stat(${`select to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(summary, '') || ' ' || left(coalesce(body, ''), ${EXCERPT_SOURCE_CHARS})) from search_index`})
    where length(word) between 3 and 30 and word ~ '^[[:alpha:]]+$'`)
  return rows as SiteWord[]
}
