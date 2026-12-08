/**
 * A Santa hat for the "O" of the header wordmark in the Christmas season (D-114). Decorative only:
 * hidden from assistive technology, never in the way of the pointer, and placed absolutely, so the
 * header keeps its size and nothing shifts. A tiny inline SVG, no image request.
 */
export function ChristmasHat() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 100 80"
      className="pointer-events-none absolute top-[-30%] left-[-4%] w-[18%] -rotate-12"
    >
      {/* The hat, its tip falling to the right. */}
      <path d="M16 62 C24 38 42 12 70 8 C82 6 92 14 94 28 C86 22 76 23 71 31 C66 40 68 52 76 60 Z" className="fill-festive" />
      {/* The white fur band and the pom-pom, outlined so they show on the white header. */}
      <path d="M8 60 Q46 48 84 56 Q87 64 84 72 Q46 64 8 76 Q5 68 8 60 Z" className="fill-white stroke-line-strong" strokeWidth="2" />
      <circle cx="93" cy="31" r="8" className="fill-white stroke-line-strong" strokeWidth="2" />
    </svg>
  )
}
