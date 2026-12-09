import type { CollectionConfig } from 'payload'

import { denyAll } from '../access'
import { MAX_BODY_CHARS, SEARCH_KINDS } from '../lib/search/entries'

// The site search's index (Step 10, D-120): one row per published item, written only by server code
// (src/lib/search/sync.ts) with overrideAccess. Nobody, staff included, reads or changes it through
// Payload; the search page queries it with parameterised SQL. Drafts never get a row (D-049).
//
// The migration adds `search_vector`, a tsvector generated from title, summary and body, with a GIN
// index. Payload does not know that column and never writes it; Postgres keeps it current.
export const SearchIndex: CollectionConfig = {
  slug: 'search-index',
  admin: { hidden: true },
  access: {
    create: denyAll,
    read: denyAll,
    update: denyAll,
    delete: denyAll,
  },
  fields: [
    { name: 'key', type: 'text', required: true, unique: true, index: true },
    { name: 'kind', type: 'select', required: true, index: true, options: SEARCH_KINDS.map(({ value, label }) => ({ value, label })) },
    { name: 'title', type: 'text', required: true },
    { name: 'summary', type: 'textarea' },
    { name: 'date', type: 'text' },
    { name: 'path', type: 'text', required: true },
    // Above Payload's default 40,000 characters: PDF text can fill the whole cap (D-122).
    { name: 'body', type: 'textarea', maxLength: MAX_BODY_CHARS },
  ],
}
