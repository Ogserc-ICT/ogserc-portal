import { serialiseJsonLd, type JsonLdObject } from '@/lib/structured-data'

/**
 * Structured data for search engines (D-125). A data block, never run as script, so the strict
 * Content Security Policy of step 12 does not need to allow it. The content is escaped by
 * serialiseJsonLd, which is why dangerouslySetInnerHTML is safe here.
 */
export function JsonLd({ data }: { data: JsonLdObject | undefined }) {
  if (!data) return null
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serialiseJsonLd(data) }}
    />
  )
}
