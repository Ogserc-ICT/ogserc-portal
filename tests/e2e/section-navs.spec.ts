import { expect, test } from '@playwright/test'

// The Media Center and Resources pages carry their section's menu (D-143): chips on phones, a
// sidebar from 1024px, the current page marked. A single item marks its list page.

const MEDIA_CENTER = [
  { path: '/media-center/news', label: 'News' },
  { path: '/media-center/notices', label: 'Public Notices' },
  { path: '/media-center/tenders', label: 'Tenders' },
  { path: '/media-center/events', label: 'Events' },
  { path: '/media-center/photos-and-videos', label: 'Photos & Videos' },
]

const RESOURCES = [
  { path: '/resources/downloads', label: 'Downloads' },
  { path: '/resources/reports-and-publications', label: 'Reports & Publications' },
  { path: '/resources/statistics', label: 'Statistics' },
]

for (const [section, pages] of [
  ['Media Center', MEDIA_CENTER],
  ['Resources', RESOURCES],
] as const) {
  for (const { path, label } of pages) {
    test(`${path} marks itself in the ${section} menu`, async ({ page }) => {
      await page.goto(path)
      const nav = page.getByRole('main').getByRole('navigation', { name: section })
      await expect(nav.locator('[aria-current="page"]')).toHaveText(label)
      if (section === 'Media Center') await expect(nav.getByRole('link')).toHaveText(MEDIA_CENTER.map((p) => p.label))
    })
  }
}

test('a news story marks News in the Media Center menu', async ({ page }) => {
  await page.goto('/media-center/news/ogserc-visits-nerc')
  const nav = page.getByRole('main').getByRole('navigation', { name: 'Media Center' })
  await expect(nav.locator('[aria-current="page"]')).toHaveText('News')
})
