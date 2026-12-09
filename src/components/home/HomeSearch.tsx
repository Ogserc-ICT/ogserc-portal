import { SearchForm } from '@/components/search/SearchForm'
import { Container } from '@/components/ui/Container'

/**
 * The homepage search box (D-121), right under the hero: a plain form, no JavaScript. It sits
 * below the carousel rather than on a slide, so it never moves with the slides or covers them.
 */
export function HomeSearch() {
  return (
    <section aria-labelledby="home-search-heading" className="on-dark bg-green-900 py-6 sm:py-8">
      <Container className="max-w-3xl">
        <h2 id="home-search-heading" className="sr-only">
          Search
        </h2>
        <SearchForm id="home-search-q" label="Search regulations, tariffs, licences, news and more" onDark />
      </Container>
    </section>
  )
}
