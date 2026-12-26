import { expect, test } from '@playwright/test'

import { pageNumbers, pageOf, parsePhotoView, phoneHref, phonePage, photosHref, uniqueBy } from '../../src/lib/galleries/photos'

// The Photos & Videos page's address and pages (D-154, D-155).

const categories = [{ slug: 'stakeholders-meeting' }, { slug: 'visits' }]

test('the address gives the view and page; anything unknown is ignored', () => {
  expect(parsePhotoView({}, categories)).toEqual({ view: {}, page: 1, part: 1 })
  expect(parsePhotoView({ category: 'visits', page: '3' }, categories)).toEqual({ view: { category: 'visits' }, page: 3, part: 1 })
  expect(parsePhotoView({ show: 'videos', category: 'visits' }, categories)).toEqual({ view: { videos: true }, page: 1, part: 1 })
  expect(parsePhotoView({ category: ['visits', 'x'] }, categories)).toEqual({ view: { category: 'visits' }, page: 1, part: 1 })
  expect(parsePhotoView({ category: 'no-such' }, categories)).toEqual({ view: {}, page: 1, part: 1 })
  for (const page of ['0', '-1', '1.5', 'abc', '1e3', '999999999', '']) {
    expect(parsePhotoView({ page }, categories), page).toEqual({ view: {}, page: 1, part: 1 })
  }
  expect(parsePhotoView({ part: '2' }, categories).part).toBe(2)
  for (const part of ['0', '1', '3', 'abc', '']) expect(parsePhotoView({ part }, categories).part, part).toBe(1)
})

test('addresses leave out page 1 and All Photos', () => {
  expect(photosHref({})).toBe('/media-center/photos-and-videos')
  expect(photosHref({}, 2)).toBe('/media-center/photos-and-videos?page=2')
  expect(photosHref({ category: 'visits' }, 2)).toBe('/media-center/photos-and-videos?category=visits&page=2')
  expect(photosHref({ videos: true })).toBe('/media-center/photos-and-videos?show=videos')
})

test('a phone page is half a page, and its address leads back to it', () => {
  expect([1, 2, 3, 4].map((n) => phoneHref({ category: 'visits' }, n).split('?')[1])).toEqual([
    'category=visits',
    'category=visits&part=2',
    'category=visits&page=2',
    'category=visits&page=2&part=2',
  ])
  for (let n = 1; n <= 6; n++) {
    const { page, part } = parsePhotoView(Object.fromEntries(new URL(phoneHref({}, n), 'http://x').searchParams), categories)
    expect(phonePage(page, part)).toBe(n)
  }
})

test('a list is cut into pages, and a page past the end is the last one', () => {
  const items = Array.from({ length: 81 }, (_, i) => i)
  expect(pageOf(items, 1, 40)).toMatchObject({ page: 1, pages: 3 })
  expect(pageOf(items, 2, 40).items[0]).toBe(40)
  expect(pageOf(items, 3, 40).items).toEqual([80])
  expect(pageOf(items, 99, 40)).toEqual({ items: [80], page: 3, pages: 3 })
  expect(pageOf(items.slice(0, 40), 1, 40).pages).toBe(1)
  expect(pageOf([], 5, 40)).toEqual({ items: [], page: 1, pages: 1 })
})

test('page numbers show the ends and the neighbours, with gaps', () => {
  expect(pageNumbers(1, 2)).toEqual([1, 2])
  expect(pageNumbers(1, 10)).toEqual([1, 2, null, 10])
  expect(pageNumbers(5, 10)).toEqual([1, null, 4, 5, 6, null, 10])
  expect(pageNumbers(4, 10)).toEqual([1, 2, 3, 4, 5, null, 10])
  expect(pageNumbers(10, 10)).toEqual([1, null, 9, 10])
})

test('a repeated picture is kept once, the first time', () => {
  expect(uniqueBy(['a1', 'b1', 'a2'], (value) => value[0]!)).toEqual(['a1', 'b1'])
})
