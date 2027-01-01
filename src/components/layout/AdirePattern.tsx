/** Spokes around the large circle, one every 30 degrees. */
const spokes = Array.from({ length: 12 }, (_, i) => i * 30)

/**
 * The design's Adire (Yoruba resist-dyed cloth) motif behind the footer (D-163): circles and
 * diamonds on a repeating 180px tile, with a faint gold glow and a fade to dark at the foot.
 * Decorative: hidden from assistive technology, never in the way of the pointer, drawn behind the
 * text and left out of print. Use it once a page, because the SVG pattern has a fixed id.
 */
export function AdirePattern() {
  return (
    <div
      aria-hidden="true"
      data-adire=""
      className="pointer-events-none absolute inset-0 -z-1 overflow-hidden opacity-[0.38] print:hidden"
    >
      <svg focusable="false" className="size-full text-footer-subtle opacity-[0.22]">
        <defs>
          <pattern id="adire" x="10" y="10" width="180" height="180" patternUnits="userSpaceOnUse">
            <g fill="none" stroke="currentColor" strokeWidth="2.5">
              {[64, 46, 28, 9].map((r) => (
                <circle key={r} cx="90" cy="90" r={r} />
              ))}
              {spokes.map((angle) => (
                <path key={angle} d="M160 90h10" transform={`rotate(${angle} 90 90)`} />
              ))}
              {/* Shapes centred on the tile's corners and edges are finished by its neighbours. */}
              {['0 0', '180 0', '0 180', '180 180'].map((at) => (
                <g key={at} transform={`translate(${at})`}>
                  <circle r="30" />
                  <circle r="17" />
                  <circle r="5" />
                </g>
              ))}
              {['90 0', '90 180', '0 90', '180 90'].map((at) => (
                <g key={at} transform={`translate(${at})`}>
                  <path d="M0-26 26 0 0 26-26 0ZM0-13 13 0 0 13-13 0Z" />
                  <circle r="3" />
                </g>
              ))}
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#adire)" />
      </svg>
      <div className="footer-glow absolute -top-65 left-[47%] h-200 w-225" />
      <div className="absolute inset-0 bg-linear-to-b from-footer-deep/15 to-footer-deep/80" />
    </div>
  )
}
