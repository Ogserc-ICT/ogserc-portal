// Gallery videos (FR-NEWS-04, D-116): YouTube and Vimeo players in privacy mode, loaded only when the
// visitor presses play. Pure, so it can be unit tested. An address we cannot read is shown as a
// plain link only, never embedded.

export type VideoSite = 'YouTube' | 'Vimeo'

export type GalleryVideo = {
  title: string
  /** The address staff entered, for the "Watch on …" link. */
  url: string
  site: VideoSite
  /** The privacy-mode player, with autoplay (it loads on the visitor's press), or undefined. */
  embedUrl?: string
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/
const VIMEO_ID = /^\d{1,12}$/

function youtubeId(url: URL): string | undefined {
  const host = url.hostname.replace(/^www\./, '')
  const parts = url.pathname.split('/').filter(Boolean)
  let id: string | null | undefined
  if (host === 'youtu.be') id = parts[0]
  else if (host === 'youtube.com') id = parts[0] === 'watch' ? url.searchParams.get('v') : ['embed', 'shorts', 'live'].includes(parts[0] ?? '') ? parts[1] : undefined
  return id && YOUTUBE_ID.test(id) ? id : undefined
}

function vimeoId(url: URL): string | undefined {
  const parts = url.pathname.split('/').filter(Boolean)
  const id = url.hostname === 'player.vimeo.com' ? (parts[0] === 'video' ? parts[1] : undefined) : parts[0]
  return id && VIMEO_ID.test(id) ? id : undefined
}

/** A gallery video as the page shows it, or undefined if the address is not YouTube or Vimeo over https. */
export function galleryVideo(url: string, title: string): GalleryVideo | undefined {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return undefined
  }
  if (parsed.protocol !== 'https:') return undefined
  const host = parsed.hostname.replace(/^www\./, '')
  if (host === 'youtube.com' || host === 'youtu.be') {
    const id = youtubeId(parsed)
    return { title, url, site: 'YouTube', ...(id ? { embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` } : {}) }
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = vimeoId(parsed)
    return { title, url, site: 'Vimeo', ...(id ? { embedUrl: `https://player.vimeo.com/video/${id}?dnt=1&autoplay=1` } : {}) }
  }
  return undefined
}
