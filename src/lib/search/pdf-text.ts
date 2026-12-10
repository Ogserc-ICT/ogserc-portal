import { extractText, getDocumentProxy } from 'unpdf'

import { MAX_BODY_CHARS } from './entries'

// The text inside an uploaded PDF, for the site search (FR-SRCH-04, D-122). Only the PDF's own text
// layer is read: a scan has none, and is flagged to staff rather than read by OCR (owner, 2026-12-09).
// Word and Excel files are not read.

export const TEXT_STATUSES = [
  { value: 'text', label: 'Text found' },
  { value: 'scanned', label: 'No text: scanned' },
  { value: 'unreadable', label: 'Could not be read' },
  { value: 'not-pdf', label: 'Not a PDF' },
] as const

/** Request context set by the text-reading job, the only code allowed to set a file's text without uploading it. */
export const FILE_TEXT_FROM_JOB = 'fileTextFromJob'

export type TextStatus = (typeof TEXT_STATUSES)[number]['value']

/** Fewer letters or digits than this in the whole file counts as no text layer. */
const MIN_TEXT_CHARS = 20

export type FileText = { status: TextStatus; text: string | null }

const isPdf = (bytes: Uint8Array) => bytes.length > 4 && String.fromCharCode(...bytes.subarray(0, 5)) === '%PDF-'

/** The file's searchable text and what was found. Never throws: a broken file is "unreadable". */
export async function fileText(bytes: Uint8Array): Promise<FileText> {
  if (!isPdf(bytes)) return { status: 'not-pdf', text: null }
  try {
    // A copy: pdf.js takes over the buffer it is given.
    const pdf = await getDocumentProxy(new Uint8Array(bytes), { verbosity: 0 })
    const { text } = await extractText(pdf, { mergePages: true })
    // pdf.js frees the document's memory here; unpdf's types leave the method out.
    await (pdf as unknown as { destroy?: () => Promise<void> }).destroy?.()
    const words = text.replace(/\s+/g, ' ').trim()
    if ((words.match(/[\p{L}\p{N}]/gu) ?? []).length < MIN_TEXT_CHARS) return { status: 'scanned', text: null }
    return { status: 'text', text: words.slice(0, MAX_BODY_CHARS) }
  } catch {
    return { status: 'unreadable', text: null }
  }
}
