import { PdfPreview } from '@/components/documents/PdfPreview'
import { buttonClasses } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import type { Download } from '@/lib/cms/files'

const isPdf = (file: Download) => file.kind === 'PDF'

/**
 * An item's attached files, for its details panel (D-157): a button to view each PDF in the browser
 * and one to download it. Browsers cannot show Word and Excel files, so those only download.
 */
export function FileDownloads({ files }: { files: Download[] }) {
  if (files.length === 0) return null
  return (
    <ul className="mt-6 space-y-6">
      {files.map((file) => (
        <li key={file.href} className="space-y-3">
          <p className="text-sm break-all">
            <span className="font-semibold">{file.name}</span>{' '}
            <span className="text-muted">({file.summary})</span>
          </p>
          {isPdf(file) ? (
            <a href={file.href} className={buttonClasses('primary', 'w-full')}>
              <Icon name="eye" className="size-4 shrink-0" />
              View PDF<span className="sr-only">: {file.name}</span>
            </a>
          ) : null}
          <a href={file.href} download className={buttonClasses('outline', 'w-full')}>
            <Icon name="download" className="size-4 shrink-0" />
            Download {file.kind}<span className="sr-only">: {file.name}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

/**
 * The attached PDFs shown in the page, the first one open (D-157), so a signed copy is seen without
 * downloading it. From 1024px only, as PdfPreview: phones have the View button, first on the page.
 */
export function FilePreviews({ files }: { files: Download[] }) {
  return files.filter(isPdf).map((file, n) => (
    <section
      key={file.href}
      aria-labelledby={`attachment-${n + 1}`}
      className="hidden overflow-hidden rounded-3xl rounded-br-md border border-edge bg-surface text-body lg:block"
    >
      <h2 id={`attachment-${n + 1}`} className="p-5 font-bold break-all text-heading">
        {file.name}
      </h2>
      <PdfPreview href={file.href} title={file.name} id={`attachment-preview-${n + 1}`} label={file.name} initiallyShown={n === 0} />
    </section>
  ))
}
