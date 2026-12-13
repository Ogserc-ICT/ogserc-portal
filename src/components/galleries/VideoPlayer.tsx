'use client'

import { useState, useSyncExternalStore } from 'react'

import { Icon } from '@/components/ui/Icon'
import type { GalleryVideo } from '@/lib/galleries/videos'

const noSubscribe = () => () => {}

/**
 * A gallery video that loads only when the visitor presses play (FR-NEWS-04, D-116), as the office
 * map does (D-058): until then nothing is fetched from YouTube or Vimeo. The player is the site's
 * privacy mode (youtube-nocookie.com, Vimeo with tracking off), and takes focus when it loads.
 * Without JavaScript, or for an address that cannot be embedded, only the "Watch on …" link shows.
 */
export function VideoPlayer({ video }: { video: GalleryVideo }) {
  const hydrated = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  )
  const [playing, setPlaying] = useState(false)
  const frame = 'aspect-video w-full overflow-hidden rounded-lg'

  if (playing && video.embedUrl) {
    return (
      <iframe
        ref={(el) => el?.focus()}
        src={video.embedUrl}
        title={`Video: ${video.title}`}
        className={`${frame} bg-black`}
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    )
  }

  return (
    <div className={`${frame} on-dark flex flex-col items-center justify-center gap-3 bg-green-900 p-4 text-center text-white`}>
      {hydrated && video.embedUrl ? (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Play video: ${video.title}`}
          className="inline-flex size-16 items-center justify-center rounded-full border border-gold-500 bg-gold-400 text-green-900 hover:bg-gold-500"
        >
          <Icon name="play" className="size-7" />
        </button>
      ) : null}
      <p className="max-w-md font-semibold">{video.title}</p>
      <p className="max-w-md text-sm text-green-100">
        {hydrated && video.embedUrl
          ? `Plays from ${video.site}. Nothing loads from ${video.site} until you press play.`
          : `This video is on ${video.site}.`}
      </p>
      <a href={video.url} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-white underline underline-offset-4">
        Watch on {video.site}
        <span className="sr-only">: {video.title}</span>
        <Icon name="external" className="size-4" />
      </a>
    </div>
  )
}
