import { buttonClasses } from '@/components/ui/Button'
import { Input } from '@/components/ui/form'
import { MAX_QUERY_CHARS, SEARCH_PATH } from '@/lib/search/query-text'

/**
 * The site search box (FR-SRCH-01, D-121): a plain GET form to /search, so it works without
 * JavaScript and every search has its own address. Used on the search page and the homepage.
 */
export function SearchForm({ id, label, value = '', onDark = false }: { id: string; label: string; value?: string; onDark?: boolean }) {
  return (
    <form method="get" action={SEARCH_PATH} role="search" aria-label="Site search">
      <label htmlFor={id} className={`block font-semibold ${onDark ? 'text-white' : 'text-ink'}`}>
        {label}
      </label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <Input id={id} name="q" type="search" required maxLength={MAX_QUERY_CHARS} defaultValue={value} className="sm:flex-1" />
        <button type="submit" className={buttonClasses('primary', 'shrink-0')}>
          Search
        </button>
      </div>
    </form>
  )
}
