import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import { fileIdsOf, toSearchEntry } from '../../src/lib/search/entries'
import { fileText } from '../../src/lib/search/pdf-text'
import { pdf } from '../support/zip'

// Text from uploaded files for the site search (D-122), on OGSERC's own published files: the
// consultation paper has a text layer; Orders 001 and 002 are scans.

const asset = (...parts: string[]) => new Uint8Array(readFileSync(path.join('src/assets', ...parts)))

test('a PDF with a text layer gives its words', async () => {
  const result = await fileText(asset('documents', 'ogserc-cp-2026-001.pdf'))
  expect(result.status).toBe('text')
  expect(result.text).toContain('Consultation paper OGSERC/CP/2026/001')
  expect(result.text).toMatch(/waterfall/i)
  expect(result.text).not.toMatch(/\s{2}/)
})

test('a scanned PDF has no text and is flagged', async () => {
  expect(await fileText(asset('documents', 'ogserc-ord-2026-001.pdf'))).toEqual({ status: 'scanned', text: null })
})

test('a broken PDF is "unreadable" and Word files are not read', async () => {
  expect(await fileText(new Uint8Array(pdf()))).toEqual({ status: 'unreadable', text: null })
  const word = readdirSync('src/assets/forms/registration').find((name) => name.endsWith('.docx'))!
  expect(await fileText(asset('forms', 'registration', word))).toEqual({ status: 'not-pdf', text: null })
})

test('the files an item uses are found in its file fields, as ids or populated', () => {
  expect(fileIdsOf('documents', { file: 4 })).toEqual([4])
  expect(fileIdsOf('tenders', { attachments: [{ id: 7 }, 8, null] })).toEqual([7, 8])
  expect(fileIdsOf('faqs', { file: 4 })).toEqual([])
})

test("a file's text is searched with the item, after the item's own words", () => {
  const entry = toSearchEntry('reports', { id: 1, title: '[Test] report', slug: 'r', summary: '[Test] s', period: '2026' }, '[Test] text from the PDF')
  expect(entry?.body).toBe('2026\n[Test] text from the PDF')
})
