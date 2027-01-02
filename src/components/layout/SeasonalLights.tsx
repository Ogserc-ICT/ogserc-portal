import type { LightSet } from '@/lib/season'

type Bulb = 'gold' | 'red' | 'green' | 'flag-green' | 'flag-white'

/** One repeat of each set, in the design's order. */
const sets: Record<LightSet, Bulb[]> = {
  christmas: ['gold', 'red', 'gold', 'green'],
  independence: ['flag-green', 'flag-white', 'flag-green', 'flag-white'],
}

const colour: Record<Bulb, string> = {
  gold: 'text-light-gold',
  red: 'text-light-red',
  green: 'text-light-green',
  'flag-green': 'text-light-flag-green',
  'flag-white': 'text-light-flag-white',
}

/** Pixels between bulbs. */
const GAP = 90

/**
 * The designer's string of lights above the header (D-164), in its own dark strip, so it covers
 * nothing; the strip scrolls away and the header then sticks as usual. Desktop only, like the
 * design. Still, decorative, hidden from assistive technology and left out of print. One SVG tile
 * of four bulbs repeats across any width; use it once a page, because its ids are fixed.
 */
export function SeasonalLights({ set }: { set: LightSet }) {
  const bulbs = sets[set]
  const width = GAP * bulbs.length
  return (
    <div
      aria-hidden="true"
      data-theme="dark"
      data-seasonal-lights={set}
      className="pointer-events-none hidden h-11 overflow-hidden bg-page lg:block print:hidden"
    >
      <svg focusable="false" className="block size-full">
        <defs>
          {[...new Set(bulbs)].map((bulb) => (
            <radialGradient key={bulb} id={`glow-${bulb}`} className={colour[bulb]}>
              <stop stopColor="currentColor" stopOpacity="0.55" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </radialGradient>
          ))}
          <pattern id="seasonal-lights" width={width} height="44" patternUnits="userSpaceOnUse">
            {bulbs.map((bulb, i) => (
              <g key={i} transform={`translate(${i * GAP} 0)`}>
                <path
                  d="M0 7Q45 20 90 7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-light-wire"
                />
                <circle cx="45" cy="24" r="20" fill={`url(#glow-${bulb})`} />
                <rect x="41" y="10" width="8" height="7" rx="2" fill="currentColor" className="text-light-cap" />
                <ellipse
                  cx="45"
                  cy="25.5"
                  rx="6.5"
                  ry="9.5"
                  fill="currentColor"
                  stroke="white"
                  strokeOpacity="0.55"
                  className={colour[bulb]}
                />
                <ellipse cx="43" cy="23" rx="1.5" ry="3" fill="white" fillOpacity="0.7" />
              </g>
            ))}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#seasonal-lights)" />
      </svg>
    </div>
  )
}
