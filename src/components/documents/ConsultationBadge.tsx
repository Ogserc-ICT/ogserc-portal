import { Badge } from '@/components/ui/Badge'
import type { Consultation } from '@/lib/documents/types'
import { formatDate } from '@/lib/format-date'

/** "Open for comments until 7 December 2026", or "Closed for comments" after that day (FR-DRAFT-01). */
export function ConsultationBadge({ consultation }: { consultation: Consultation }) {
  return consultation.open ? (
    <Badge tone="gold">{`Open for comments until ${formatDate(consultation.closingDate)}`}</Badge>
  ) : (
    <Badge tone="neutral">Closed for comments</Badge>
  )
}
