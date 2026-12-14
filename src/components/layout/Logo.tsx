import Image from 'next/image'
import Link from 'next/link'

import { ChristmasHat } from '@/components/layout/ChristmasHat'
import { isChristmasSeason } from '@/lib/season'

import wordmarkWhite from '@/assets/brand/ogserc-wordmark-white-64.png' // the designer's white version (D-137)

const sizes = '(min-width: 1024px) 151px, 116px'
const imageClass = 'block h-[26px] w-auto lg:h-[34px]'

/**
 * The OGSERC wordmark, linking home (SRS 2.4). The design's header shows the wordmark alone
 * (D-137); the link's accessible name carries the commission's full name, which the footer also
 * shows. The header is dark in both themes (D-147), so the wordmark is always the designer's white
 * version. In the Christmas season the wordmark's "O" wears a hat (D-114, D-134).
 *
 * `priority`: the header's copy loads first; the phone menu's copy (hidden until opened) does not.
 */
export function Logo({ priority = true }: { priority?: boolean }) {
  return (
    <Link
      href="/"
      className="flex min-h-11 shrink-0 items-center"
      aria-label="OGSERC, Ogun State Electricity Regulatory Commission: home"
    >
      <span className="relative block shrink-0">
        <Image
          src={wordmarkWhite}
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          sizes={sizes}
          className={imageClass}
        />
        {isChristmasSeason() ? <ChristmasHat /> : null}
      </span>
    </Link>
  )
}
