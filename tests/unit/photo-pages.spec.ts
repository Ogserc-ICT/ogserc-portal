import { expect, test } from '@playwright/test'

import { pageNumbers, pageOf, parsePhotoView, photosHref, uniqueBy } from '../../src/lib/galleries/photos'

// The Photos & Videos page's address and pages (D-154).

const categories = [{ slug: 'stakeholders-meeting' }, { slug: 'visits' }]

test('the address gives the view and page; anything unknown is ignored', () => {
  expect(parsePhotoView({}, categories)).toEqual({ page: 1 })
  expect(parsePhotoView({ category: 'visits', page: '3' }, categories)).toEqual({ category: 'visits', page: 3 })
  expect(parsePhotoView({ show: 'videos', category: 'visits' }, categories)).toEqual({ videos: true, page: 1 })
  expect(parsePhotoView({ category: ['visits', 'x'] }, categories)).toEqual({ category: 'visits', page: 1 })
  expect(parsePhotoView({ category: 'no-such' }, categories)).toEqual({ page: 1 })
  for (const page of ['0', '-1', '1.5', 'abc', '1e3', '999999999', '']) {
    expect(parsePhotoView({ page }, categories), page).toEqual({ page: 1 })
  }
})

test('addresses leave out page 1 and All Photos', () => {
  expect(photosHref({})).toBe('/media-center/photos-and-videos')
  expect(photosHref({}, 2)).toBe('/media-center/photos-and-videos?page=2')
  expect(photosHref({ category: 'visits' }, 2)).toBe('/media-center/photos-and-videos?category=visits&page=2')
  expect(photosHref({ videos: true })).toBe('/media-center/photos-and-videos?show=videos')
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
