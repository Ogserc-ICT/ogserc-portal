import Image from 'next/image'
import Link from 'next/link'

import { ChristmasHat } from '@/components/layout/ChristmasHat'
import { isChristmasSeason } from '@/lib/season'

import wordmark from '@/assets/brand/ogserc-wordmark-96.png' // twice its largest display size (D-127)

/**
 * The OGSERC wordmark beside the commission's full name (SRS 2.4). The name is live text, so it
 * stays sharp at any size. Below lg only the wordmark shows, to keep the mobile header compact;
 * the link's accessible name always includes the full name. In the Christmas season the wordmark's
 * "O" wears a hat (D-114, D-134).
 */
export function Logo() {
  return (
    <Link
      href="/"
      className="flex min-w-0 items-center gap-4"
      aria-label="OGSERC, Ogun State Electricity Regulatory Commission: home"
    >
      <span className="relative block shrink-0">
        <Image
          src={wordmark}
          alt=""
          loading="eager"
          fetchPriority="high"
          sizes="(min-width: 640px) 214px, 142px"
          className="block h-8 w-auto sm:h-12"
        />
        {isChristmasSeason() ? <ChristmasHat /> : null}
      </span>
      <span className="hidden max-w-56 border-l-2 border-line pl-4 text-sm leading-tight font-semibold tracking-wide text-ink uppercase lg:block">
        Ogun State Electricity Regulatory Commission
      </span>
    </Link>
  )
}
