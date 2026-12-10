import { expect, test } from '@playwright/test'

import { type FaqItem, faqAnchor, faqHref, groupFaqs } from '../../src/lib/faqs/faqs'

// FAQs are grouped by the topic staff type in, ordered by their number, and each has an anchor (D-119).

const faq = (id: string, topic: string, order: number, title = `[Test] question ${id}`): FaqItem => ({ id, title, topic, order, answer: null })

test('questions are grouped by topic, topics in the order of their first question', () => {
  const groups = groupFaqs([faq('1', 'Metering', 20), faq('2', 'Complaints', 10), faq('3', 'Metering', 5), faq('4', 'Complaints', 30)])
  expect(groups.map((group) => group.topic)).toEqual(['Metering', 'Complaints'])
  expect(groups[0]!.items.map((item) => item.id)).toEqual(['3', '1'])
  expect(groups[1]!.items.map((item) => item.id)).toEqual(['2', '4'])
})

test('topics that differ only in case or spaces are one topic, shown as first written', () => {
  const groups = groupFaqs([faq('1', 'Metering ', 1), faq('2', 'metering', 2), faq('3', 'Prepaid  meters', 3)])
  expect(groups.map((group) => group.topic)).toEqual(['Metering', 'Prepaid meters'])
  expect(groups[0]!.items).toHaveLength(2)
})

test('equal order numbers fall back to the question, then the topic name', () => {
  const groups = groupFaqs([faq('1', 'B', 100, 'Zeta'), faq('2', 'A', 100, 'Alpha'), faq('3', 'B', 100, 'Beta')])
  expect(groups.map((group) => group.topic)).toEqual(['A', 'B'])
  expect(groups[1]!.items.map((item) => item.title)).toEqual(['Beta', 'Zeta'])
})

test('anchors are unique and safe, even for topics that slug alike', () => {
  const groups = groupFaqs([faq('1', 'Billing & Tariffs', 1), faq('2', 'Billing / tariffs?', 2), faq('3', '***', 3)])
  const anchors = groups.map((group) => group.anchor)
  expect(new Set(anchors).size).toBe(3)
  for (const anchor of anchors) expect(anchor).toMatch(/^topic-[a-z0-9-]+$/)
  expect(faqAnchor('12')).toBe('faq-12')
  expect(faqHref('12')).toBe('/faqs#faq-12')
})

test('no questions, no topics', () => {
  expect(groupFaqs([])).toEqual([])
})
