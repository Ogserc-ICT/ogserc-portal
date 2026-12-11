import type { ReactNode } from 'react'

export type BadgeTone = 'green' | 'gold' | 'neutral' | 'danger'

// The design's chip: a small rounded label (D-136). Theme roles, so each tone reads in both themes;
// neutral and danger carry an outline so they stay visible on raised rows too.
const tones: Record<BadgeTone, string> = {
  green: 'border-transparent bg-surface-tag text-accent',
  gold: 'border-gold-500 bg-gold-400 text-green-900',
  neutral: 'border-control bg-surface text-muted',
  danger: 'border-error bg-surface text-error',
}

export function Badge({ tone = 'green', children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  )
}

/** Document statuses (CLAUDE.md: documents always show status). Used from build step 6. */
export const documentStatusTone = {
  draft: 'neutral',
  published: 'green',
  superseded: 'gold',
  revoked: 'danger',
} as const satisfies Record<string, BadgeTone>
