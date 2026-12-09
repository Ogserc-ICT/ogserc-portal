import { RichText } from '@/components/content/RichText'
import { outlineOf } from '@/lib/cms/outline'

/**
 * CMS text with an "On this page" list made from its section headings (D-101): beside the text on
 * wide screens, above it on phones. The list shows only when the text has two or more sections.
 */
export function OutlinedText({ body, textClassName = '' }: { body: unknown; textClassName?: string }) {
  const outline = outlineOf(body)
  return (
    <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12">
      {outline.length > 1 && (
        <nav aria-labelledby="on-this-page" className="mb-10 lg:mb-0">
          <div className="rounded-lg border border-line bg-white p-5 lg:sticky lg:top-6">
            <h2 id="on-this-page" className="text-sm font-semibold tracking-widest text-green-900 uppercase">
              On this page
            </h2>
            <ul className="mt-3 space-y-1">
              {outline.map((entry) => (
                <li key={entry.id}>
                  <a href={`#${entry.id}`} className="block rounded py-1.5 font-semibold text-green-700 underline-offset-4 hover:underline">
                    {entry.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      )}
      <RichText data={body} className={`max-w-3xl space-y-4 text-lg leading-relaxed ${textClassName}`} />
    </div>
  )
}
