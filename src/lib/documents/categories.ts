// The Regulatory Instruments categories (SRS Section 4, FR-DOC-01), in menu order. One list for the
// Documents collection's choices, the menu, the category pages and the overview's filter (D-104).
// Plain data with no imports, so the CMS config and the public pages can both use it.

export type DocumentCategory = {
  /** The page's address under /regulatory-instruments, and the value stored on each document. */
  value: string
  label: string
  /** One line under the page title, saying what the category holds. Never regulatory text. */
  intro: string
}

export const DOCUMENT_CATEGORIES = [
  { value: 'rules-and-regulations', label: 'Rules & Regulations', intro: 'Rules and regulations made by the Commission.' },
  { value: 'energy-caps', label: 'Energy Caps', intro: 'Energy caps documents issued by the Commission.' },
  { value: 'guidelines', label: 'Guidelines', intro: 'Guidelines issued by the Commission.' },
  { value: 'forms', label: 'Forms', intro: 'Forms issued by the Commission.' },
  {
    value: 'consultation',
    label: 'Consultation',
    intro: 'Consultation papers and draft instruments the Commission has published for comment.',
  },
  { value: 'licences', label: 'Licences', intro: 'Licensing documents published by the Commission.' },
  { value: 'orders-and-directives', label: 'Orders & Directives', intro: 'Orders and directives issued by the Commission.' },
  { value: 'codes', label: 'Codes', intro: 'Codes issued by the Commission, grouped by code.' },
  { value: 'manuals', label: 'Manuals', intro: 'Manuals published by the Commission.' },
  { value: 'market-documents', label: 'Market Documents', intro: 'Market documents published by the Commission.' },
  { value: 'standards', label: 'Standards', intro: 'Technical and commercial standards issued by the Commission.' },
] as const satisfies readonly DocumentCategory[]

export type DocumentCategoryValue = (typeof DOCUMENT_CATEGORIES)[number]['value']

export const findCategory = (value: string): DocumentCategory | undefined =>
  DOCUMENT_CATEGORIES.find((category) => category.value === value)

/** The legal statuses a visitor can see and filter by (FR-DOC-02, FR-DOC-05); drafts are never public. */
export const PUBLIC_STATUSES = [
  { value: 'published', label: 'Published (in force)' },
  { value: 'superseded', label: 'Superseded' },
  { value: 'revoked', label: 'Revoked' },
] as const
