'use client'

import { useState, useSyncExternalStore } from 'react'

import { Button, buttonClasses } from '@/components/ui/Button'

type OfficeMapProps = {
  /** Google Maps embed address, loaded only when the visitor asks for it. */
  embedUrl: string
  /** Google Maps link for the place, which works without JavaScript. */
  linkUrl: string
  /** What the map shows, for the frame's accessible name. */
  place: string
  className?: string
}

const noSubscribe = () => () => {}

/**
 * Click-to-load map (FR-CNT-01, D-058): nothing is fetched from Google until the visitor presses
 * "Show map", which keeps the page light and sends no data to Google unasked. Without JavaScript
 * only the "Open in Google Maps" link shows. Until then, the design's stand-in: a faint grid and a
 * pin (D-138).
 */
export function OfficeMap({ embedUrl, linkUrl, place, className = '' }: OfficeMapProps) {
  const hydrated = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  )
  const [shown, setShown] = useState(false)
  const frame = `relative isolate overflow-hidden rounded-[1.75rem] rounded-br-md border border-edge bg-surface ${className}`

  if (shown) {
    return (
      <div className={frame}>
        <iframe
          ref={(el) => el?.focus()}
          src={embedUrl}
          title={`Map: ${place}`}
          className="absolute inset-0 size-full"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    )
  }

  return (
    <div className={`${frame} flex flex-col items-center justify-center gap-3 px-6 py-8 text-center`}>
      {/* The pin, with the grid's two lines crossing at it (the vertical one is the card's middle). */}
      <span aria-hidden="true" className="absolute inset-y-0 left-1/2 -z-10 w-0.5 -translate-x-1/2 bg-edge" />
      <span aria-hidden="true" className="relative mb-6 flex w-full justify-center">
        <span className="absolute top-1/2 right-[-50vw] left-[-50vw] -z-10 h-0.5 -translate-y-1/2 bg-edge" />
        <span className="size-7.5 rounded-full bg-accent ring-4 ring-surface" />
      </span>
      <p className="bg-surface px-2 text-lg font-bold text-heading">{place}</p>
      <p className="max-w-sm bg-surface px-2 text-sm text-muted">
        The map is provided by Google Maps and loads only when you ask for it.
      </p>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        {hydrated ? (
          <Button variant="secondary" onClick={() => setShown(true)}>
            Show map
          </Button>
        ) : null}
        <a href={linkUrl} className={buttonClasses('outline', 'bg-surface')}>
          Open in Google Maps
        </a>
      </div>
    </div>
  )
}
