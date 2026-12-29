import { documentFilePath } from '@/lib/media-path'
import type { DocumentFile } from '@/payload-types'

// Files from the document files collection (PDF, Word, Excel) as the pages show them: what kind of
// file, how big, where to download it. Shared by documents, tenders, events and reports.

export const FILE_KINDS: Record<string, string> = {
  'application/pdf': 'PDF',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel',
}

/** The file record, or undefined if Payload sent only its id (not loaded, or not visible). */
export const asFile = (value: unknown): DocumentFile | undefined =>
  value && typeof value === 'object' && 'filename' in value ? (value as DocumentFile) : undefined

/** "406 KB" or "2.5 MB". */
export const sizeOf = (bytes: number) => (bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`)

/** A file a visitor can download. */
export type Download = {
  href: string
  /** The file's name as uploaded, for example "Tender-ITB-2026-01.pdf". */
  name: string
  /** "PDF", "Word", "Excel" or "file". */
  kind: string
  /** "PDF, 406 KB". */
  summary: string
}

/** A download for a file, or undefined if it is not available. */
export function downloadOf(value: unknown): Download | undefined {
  const file = asFile(value)
  const href = documentFilePath(file?.url)
  if (!file || !href) return undefined
  const kind = FILE_KINDS[file.mimeType ?? '']
  return {
    href,
    name: file.filename ?? '',
    kind: kind ?? 'file',
    summary: `${kind ?? 'File'}, ${sizeOf(file.filesize ?? 0)}`,
  }
}

/** The downloads among a list of files, leaving out any that are not available. */
export const downloadsOf = (values: unknown[] | null | undefined): Download[] => (values ?? []).flatMap((value) => downloadOf(value) ?? [])
