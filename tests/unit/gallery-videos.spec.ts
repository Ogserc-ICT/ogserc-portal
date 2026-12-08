import { expect, test } from '@playwright/test'

import { galleryVideo } from '../../src/lib/galleries/videos'

// Gallery videos embed only YouTube and Vimeo, in privacy mode, from addresses we can read (D-116).

const ID = 'dQw4w9WgXcQ'
const YOUTUBE_EMBED = `https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&rel=0`

test('YouTube addresses in each common form use the privacy-mode player', () => {
  for (const url of [
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?v=${ID}&t=42s`,
    `https://youtu.be/${ID}`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/live/${ID}`,
  ]) {
    expect(galleryVideo(url, '[Test] video'), url).toEqual({ title: '[Test] video', url, site: 'YouTube', embedUrl: YOUTUBE_EMBED })
  }
})

test('Vimeo addresses use the player with tracking off', () => {
  for (const url of ['https://vimeo.com/76979871', 'https://player.vimeo.com/video/76979871']) {
    expect(galleryVideo(url, '[Test] video')?.embedUrl, url).toBe('https://player.vimeo.com/video/76979871?dnt=1&autoplay=1')
  }
})

test('an address without a readable video is a link only, never embedded', () => {
  for (const url of [
    'https://www.youtube.com/watch?v=short',
    'https://www.youtube.com/@ogserc',
    'https://youtu.be/',
    'https://vimeo.com/channels/staffpicks',
    'https://player.vimeo.com/video/abc',
  ]) {
    const video = galleryVideo(url, '[Test] video')
    expect(video, url).toBeDefined()
    expect(video?.embedUrl, url).toBeUndefined()
  }
})

test('other sites, plain http and unreadable addresses are not videos', () => {
  for (const url of [`http://www.youtube.com/watch?v=${ID}`, `https://example.com/watch?v=${ID}`, 'not an address', '']) {
    expect(galleryVideo(url, '[Test] video'), url).toBeUndefined()
  }
})
