import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Link from 'next/link'

import { PageBand } from '@/components/layout/PageBand'
import { SearchForm } from '@/components/search/SearchForm'
import { Container } from '@/components/ui/Container'
import { formatDate } from '@/lib/format-date'
import { routes } from '@/lib/navigation'
import { MIN_QUERY_CHARS, SEARCH_PATH, highlightParts, parseQuery, suggestSpelling } from '@/lib/search/query-text'
import { MAX_RESULTS, type ResultGroup, type SearchResult, groupResults, searchIndex, siteWords } from '@/lib/search/search'

type Props = { searchParams: Promise<{ q?: string | string[] }> }

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { text } = parseQuery((await searchParams).q)
  return {
    title: text ? `Search: ${text}` : 'Search',
    description: 'Search regulations, orders, codes, tariffs, licencees, news, notices, reports and FAQs from the Ogun State Electricity Regulatory Commission (OGSERC).',
    // A results page is a list of other pages; search engines should index those, not this.
    ...(text ? { robots: { index: false, follow: true } } : {}),
  }
}

/** "Did you mean": a corrected query, only when it finds something. */
async function suggestion(words: string[]): Promise<{ text: string; count: number } | null> {
  const corrected = suggestSpelling(words, await siteWords())
  if (!corrected) return null
  const count = (await searchIndex(corrected.split(' '))).length
  return count > 0 ? { text: corrected, count } : null
}

/**
 * Site search (SRS 6.11, D-121): published content only (D-120), grouped by type, each result with
 * its title, matching passage, date and link. Works without JavaScript: the form reloads this page.
 */
export default async function SearchPage({ searchParams }: Props) {
  const query = parseQuery((await searchParams).q)
  const results = query.tooShort ? [] : await searchIndex(query.words)
  const didYouMean = query.words.length > 0 && !query.tooShort && results.length === 0 ? await suggestion(query.words) : null

  return (
    <>
      <PageBand breadcrumbs={[{ label: routes.search.label }]} eyebrow="Search" titleId="page-title" title="Search the site">
        <p className="mt-4 max-w-2xl text-lg text-green-50">
          Regulations, orders, codes, tariffs, licencees, news, notices, reports and frequently asked questions.
        </p>
      </PageBand>

      <div className="bg-green-50 py-10 sm:py-14">
        <Container className="max-w-4xl space-y-8">
          <div className="rounded-lg border border-line bg-white p-5 sm:p-6">
            <SearchForm id="search-page-q" label="Search for" value={query.text} />
          </div>
          <Outcome query={query} results={results} didYouMean={didYouMean} />
        </Container>
      </div>
    </>
  )
}

type OutcomeProps = { query: ReturnType<typeof parseQuery>; results: SearchResult[]; didYouMean: { text: string; count: number } | null }

function Outcome({ query, results, didYouMean }: OutcomeProps) {
  if (!query.text) return null
  if (query.tooShort) return <Message>Type at least {MIN_QUERY_CHARS} letters or numbers.</Message>
  if (results.length === 0) {
    return (
      <div className="space-y-4" role="status">
        <Message>
          No results for <q className="font-semibold">{query.text}</q>.
        </Message>
        {didYouMean ? (
          <p className="text-lg">
            Did you mean{' '}
            <Link href={`${SEARCH_PATH}?q=${encodeURIComponent(didYouMean.text)}`} className="font-semibold text-green-700 underline underline-offset-4 hover:text-green-900">
              {didYouMean.text}
            </Link>
            ? ({didYouMean.count === 1 ? '1 result' : `${didYouMean.count} results`})
          </p>
        ) : null}
        <p>Check the spelling, use fewer or shorter words, or browse the <Link href={routes.regulatoryInstruments.path} className="font-semibold text-green-700 underline underline-offset-4">Regulatory Instruments</Link> and <Link href={routes.news.path} className="font-semibold text-green-700 underline underline-offset-4">News</Link>.</p>
      </div>
    )
  }
  const groups = groupResults(results)
  return (
    <div className="space-y-10">
      <p role="status" className="text-lg">
        {results.length === 1 ? '1 result' : `${results.length} results`} for <q className="font-semibold">{query.text}</q>
        {results.length >= MAX_RESULTS ? '. These are the best matches; add words to narrow the search.' : '.'}
      </p>
      {groups.length > 1 ? (
        <nav aria-labelledby="result-groups">
          <h2 id="result-groups" className="sr-only">
            Result groups
          </h2>
          <ul className="flex flex-wrap gap-2">
            {groups.map((group) => (
              <li key={group.kind}>
                <a href={`#results-${group.kind}`} className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 font-semibold text-green-700 hover:border-green-500">
                  {group.label} ({group.results.length})
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      {groups.map((group) => (
        <Group key={group.kind} group={group} />
      ))}
    </div>
  )
}

function Group({ group }: { group: ResultGroup }) {
  return (
    <section aria-labelledby={`results-${group.kind}`}>
      <h2 id={`results-${group.kind}`} className="scroll-mt-6 text-2xl font-bold text-green-900">
        {group.label} <span className="text-lg font-semibold text-ink-muted">({group.results.length})</span>
      </h2>
      <ul className="mt-4 space-y-4">
        {group.results.map((result) => (
          <li key={result.key} className="rounded-lg border border-line bg-white p-5">
            <h3 className="text-lg font-bold">
              <Link href={result.path} className="text-green-700 underline-offset-4 hover:text-green-900 hover:underline">
                {result.title}
              </Link>
            </h3>
            {result.date ? (
              <p className="mt-1 text-sm text-ink-muted">
                <time dateTime={result.date}>{formatDate(result.date)}</time>
              </p>
            ) : null}
            {result.excerpt ? (
              <p className="mt-2 leading-relaxed">
                {highlightParts(result.excerpt).map((part, index) =>
                  part.match ? (
                    <mark key={index} className="rounded-sm bg-gold-400/50 px-0.5 font-semibold text-ink">
                      {part.text}
                    </mark>
                  ) : (
                    part.text
                  ),
                )}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Message({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-line bg-white p-5 text-lg">{children}</p>
}
