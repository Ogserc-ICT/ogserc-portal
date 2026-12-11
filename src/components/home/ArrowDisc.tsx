import { Icon } from '@/components/ui/Icon'

/**
 * The design's gold "go" marker on homepage rows and tiles, as a pill (the owner's choice: no
 * slanted shapes, D-128). Decorative: the row's own link carries the name.
 */
export function ArrowDisc({
  className = '',
  size = 'h-11 w-14',
}: {
  className?: string
  /** Its height and width classes; passed separately, since a second size in className would not win. */
  size?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex ${size} shrink-0 items-center justify-center rounded-full border border-gold-500 bg-gold-400 text-green-900 transition duration-200 motion-safe:group-hover:translate-x-0.5 ${className}`}
    >
      <Icon name="arrowRight" className="size-5" />
    </span>
  )
}
