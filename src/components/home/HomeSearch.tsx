import { SearchForm } from '@/components/search/SearchForm'
import { Container } from '@/components/ui/Container'

/**
 * The homepage search box (D-121), right under the hero: a plain form, no JavaScript. It sits
 * below the carousel rather than on a slide, so it never moves with the slides or covers them. The
 * form is the section's landmark (role "search"), so it needs no heading of its own.
 */
export function HomeSearch() {
  return (
    <div className="on-dark bg-green-900 py-6 sm:py-8">
      <Container className="max-w-3xl">
        <SearchForm id="home-search-q" label="Search regulations, tariffs, licences, news and more" onDark />
      </Container>
    </div>
  )
}
