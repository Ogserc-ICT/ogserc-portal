import { buttonClasses } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import type { Download } from '@/lib/cms/files'

/** The report's file as a download button, with its type and size (D-117). */
export function ReportDownload({ file, label = 'Download the report' }: { file: Download; label?: string }) {
  return (
    <a href={file.href} download className={buttonClasses('primary', 'gap-2')}>
      <Icon name="download" className="size-5 shrink-0" />
      <span>
        {label} <span className="font-normal">({file.summary})</span>
      </span>
    </a>
  )
}
