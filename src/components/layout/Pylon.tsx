/**
 * The design's pylon outline (D-131, D-137): a decorative watermark behind the footer and the phone
 * menu. Inline SVG in currentColor, so its colour and faintness come from the caller's classes.
 * Hidden from assistive technology, never in the way of the pointer, and drawn behind the text.
 */
export function Pylon({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 300 300"
      fill="none"
      stroke="currentColor"
      strokeWidth={18.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none absolute -z-1 ${className}`}
    >
      <path d="M150 28.1 215.6 271.9H84.4Z" fill="currentColor" fillOpacity={0.2} stroke="none" />
      <path d="M84.4 271.9 150 28.1l65.6 243.8M112.5 89.1h75M79.7 145.3h140.6M112.5 89.1v28.1M187.5 89.1v28.1M79.7 145.3v28.1M220.3 145.3v28.1M118.4 145.3l86.7 89.1M181.6 145.3l-86.7 89.1M94.9 234.4h110.2" />
    </svg>
  )
}
