import { RichText } from '@/components/content/RichText'
import { outlineOf } from '@/lib/cms/outline'

// Full class names, so Tailwind finds them (D-143).
const LAYOUT = {
  lg: { grid: 'lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12', nav: 'mb-10 lg:mb-0', box: 'lg:sticky lg:top-28' },
  xl: { grid: 'xl:grid xl:grid-cols-[16rem_minmax(0,1fr)] xl:gap-12', nav: 'mb-10 xl:mb-0', box: 'xl:sticky xl:top-28' },
} as const

type Props = {
  body: unknown
  textClassName?: string
  /** Where the list moves beside the text: 1024px, or 1280px on pages that already have a side menu. */
  besideFrom?: keyof typeof LAYOUT
}

/**
 * CMS text with an "On this page" list made from its section headings (D-101): beside the text on
 * wide screens, above it on phones. The list shows only when the text has two or more sections.
 */
export function OutlinedText({ body, textClassName = '', besideFrom = 'lg' }: Props) {
  const outline = outlineOf(body)
  const layout = LAYOUT[besideFrom]
  const text = <RichText data={body} className={`max-w-3xl space-y-4 text-lg leading-relaxed ${textClassName}`} />
  if (outline.length < 2) return text
  return (
    <div className={layout.grid}>
      <nav aria-labelledby="on-this-page" className={layout.nav}>
        <div className={`rounded-2xl rounded-br-sm border border-edge bg-surface p-5 ${layout.box}`}>
          <h2 id="on-this-page" className="text-sm font-semibold tracking-widest text-heading uppercase">
            On this page
          </h2>
          <ul className="mt-3 space-y-1">
            {outline.map((entry) => (
              <li key={entry.id}>
                <a href={`#${entry.id}`} className="block rounded py-1.5 font-semibold text-accent underline-offset-4 hover:underline">
                  {entry.text}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>
      {text}
    </div>
  )
}
