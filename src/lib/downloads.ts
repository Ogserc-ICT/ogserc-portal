import { FORMS_PATH, allDocuments, byReference, documentHref, downloadLabel, fileSummary } from '@/lib/documents/store'
import type { DocumentStatus, RegulatoryDocument } from '@/lib/documents/types'
import { instrumentCategories } from '@/lib/navigation'

/**
 * Resources > Downloads (D-067): every file the site offers, gathered from where each file is
 * published, so a new document shows up here without a separate entry. Groups follow the
 * Regulatory Instruments menu; empty groups are left out.
 */

export type DownloadItem = {
  id: string
  title: string
  /** Reference or form code, e.g. "OGSERC/ORD/2026/001" or "REG-01C". */
  reference: string
  /** "PDF, 2.5 MB, 20 pages" or "Word, 406 KB". */
  fileSummary: string
  href: string
  downloadName: string
  /** The download link's accessible name, unique on the page. */
  downloadLabel: string
  /** The item's own page, where it has one. */
  pageHref: string
  date?: string
  status?: DocumentStatus
  version?: string
}

export type DownloadGroup = { id: string; label: string; items: DownloadItem[] }

const documentItem = (doc: RegulatoryDocument): DownloadItem => ({
  id: doc.slug,
  title: doc.title,
  reference: doc.reference,
  fileSummary: fileSummary(doc),
  href: doc.file.href,
  downloadName: doc.file.downloadName,
  downloadLabel: downloadLabel(doc),
  pageHref: documentHref(doc),
  date: doc.publicationDate,
  status: doc.status,
  ...(doc.version ? { version: doc.version } : {}),
})

export async function downloadGroups(): Promise<DownloadGroup[]> {
  const documents = await allDocuments()
  const itemsIn = (categoryPath: string): DownloadItem[] => {
    const inCategory = documents.filter((doc) => doc.categoryPath === categoryPath)
    // Forms in reference order, as on the Forms page (REG-01A to REG-01K).
    return (categoryPath === FORMS_PATH ? [...inCategory].sort(byReference) : inCategory).map(documentItem)
  }
  return instrumentCategories()
    .map((category) => ({ id: category.path.split('/').pop() ?? category.path, label: category.label, items: itemsIn(category.path) }))
    .filter((group) => group.items.length > 0)
}
