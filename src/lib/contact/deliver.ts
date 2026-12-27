import { RULES, type RuleName, type Window } from '@/lib/auth/rate-limit'
import type { SendResult, TextEmail } from '@/lib/email/graph'

import { ENQUIRY_LABELS, type EnquiryValues } from './enquiry'

// Delivers a checked contact form message to OGSERC's inbox, within limits (FR-CNT-02, D-156).
// What it needs is passed in, so every outcome can be unit tested. Nothing typed is ever logged.

export type Delivery = { status: 'sent' | 'unavailable' | 'failed' } | { status: 'limited'; minutes: number }

type Deps = {
  /** Undefined while sending is not set up on this server. */
  send?: (email: TextEmail) => Promise<SendResult>
  /** The inbox, from Site settings. */
  inbox: string
  /** The visitor's address, for the limit. */
  address: string
  /** Adds one to a limit's window. */
  hit: (rule: RuleName, value: string) => Promise<Window>
  log: (line: string) => void
  now?: () => Date
}

/** The email staff receive. Replying to it writes to the visitor. */
export function enquiryEmail(values: EnquiryValues, inbox: string): TextEmail {
  const topic = [values.enquiryType, values.subject].filter(Boolean).join(': ') || 'Enquiry'
  const details = (['name', 'email', 'phone', 'location', 'enquiryType', 'subject'] as const)
    .filter((field) => values[field])
    .map((field) => `${ENQUIRY_LABELS[field]}: ${values[field]}`)
  return {
    to: inbox,
    replyTo: { name: values.name, address: values.email },
    subject: `[Website] ${topic}`,
    text: [
      ...details,
      '',
      values.message,
      '',
      '--',
      'Sent with the contact form on the OGSERC website. The sender typed these details; the website has not checked who they are.',
    ].join('\n'),
  }
}

export async function deliverEnquiry(values: EnquiryValues, deps: Deps): Promise<Delivery> {
  if (!deps.send) return { status: 'unavailable' }
  const failed = (reason: string): Delivery => {
    deps.log(`[contact-email] A message was not sent: ${reason}.`)
    return { status: 'failed' }
  }
  if (!deps.inbox) return failed('Site settings has no contact email')

  try {
    const visitor = await deps.hit('contactIp', deps.address)
    if (visitor.count > RULES.contactIp.limit) {
      const left = visitor.resetAt.getTime() - (deps.now?.() ?? new Date()).getTime()
      return { status: 'limited', minutes: Math.max(1, Math.ceil(left / 60_000)) }
    }
    // Protects the inbox from a flood sent from many addresses.
    const everyone = await deps.hit('contactAll', 'all')
    if (everyone.count > RULES.contactAll.limit) return failed('the hourly limit for the whole site was reached')
  } catch {
    // Without its limits the form sends nothing; the visitor still gets the email link.
    return failed('the limits could not be read')
  }

  const result = await deps.send(enquiryEmail(values, deps.inbox))
  return result.ok ? { status: 'sent' } : failed(result.reason)
}
