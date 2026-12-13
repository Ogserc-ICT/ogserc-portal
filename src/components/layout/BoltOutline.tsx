/**
 * The design's thin gold lightning-bolt outline (D-138, D-140), drawn behind the homepage hero and
 * the page band on wide screens. Decorative: hidden from assistive technology and the pointer.
 * Its colour, size, place and faintness come from the caller's classes.
 */
export function BoltOutline({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 520 520"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none ${className}`}
    >
      <path
        d="M281.667 43.3333L86.6667 303.333H238.333L216.667 476.667L411.667 216.667H260L281.667 43.3333Z"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
