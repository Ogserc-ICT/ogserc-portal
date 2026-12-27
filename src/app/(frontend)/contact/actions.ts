'use server'

import { headers } from 'next/headers'
import type { PayloadRequest } from 'payload'

import { clientAddress, postgresStore, rateKey, RULES } from '@/lib/auth/rate-limit'
import { cms, contactDetails } from '@/lib/cms/content'
import { deliverEnquiry, type Delivery } from '@/lib/contact/deliver'
import {
  HONEYPOT_FIELD,
  emptyEnquiry,
  readEnquiry,
  validateEnquiry,
  type ContactFormState,
  type EnquiryValues,
} from '@/lib/contact/enquiry'
import { checkFormToken, issueFormToken } from '@/lib/contact/form-token'
import { enquiryTypes } from '@/lib/contact/enquiry-types'
import { sendGraphMail } from '@/lib/email/graph'
import { graphSettings } from '@/lib/email/graph-settings'

/** Sends to the inbox in Site settings, through Microsoft Graph once it is set up (D-156). */
async function deliver(values: EnquiryValues): Promise<Delivery> {
  const settings = graphSettings(process.env)
  if (!settings || 'missing' in settings) return { status: 'unavailable' }
  try {
    const payload = await cms()
    const store = postgresStore({ payload } as PayloadRequest)
    return await deliverEnquiry(values, {
      send: (email) => sendGraphMail(settings, email),
      inbox: (await contactDetails()).email,
      address: clientAddress(await headers()),
      hit: (rule, value) => store.hit(rateKey(rule, value, payload.secret), RULES[rule].windowSeconds),
      log: (line) => console.error(line),
    })
  } catch {
    // The database is unreachable. The visitor keeps their message and gets the email link.
    console.error('[contact-email] A message was not sent: the site settings could not be read.')
    return { status: 'failed' }
  }
}

/**
 * Contact form submission (FR-CNT-02, D-059). Everything is checked here on the server; the
 * browser's checks are only a convenience. Nothing the visitor typed is logged.
 */
export async function submitEnquiry(
  previous: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const submission = previous.submission + 1
  const token = String(formData.get('token') ?? '')

  // A filled trap field means a bot: it is told the message was sent, and nothing is kept.
  if (String(formData.get(HONEYPOT_FIELD) ?? '') !== '') {
    return { status: 'sent', values: emptyEnquiry(), errors: {}, token, submission }
  }

  const values = readEnquiry(formData)
  const errors = validateEnquiry(values, enquiryTypes)
  if (Object.keys(errors).length > 0) {
    return { status: 'invalid', values, errors, token, submission }
  }

  const check = checkFormToken(token)
  if (check !== 'ok') {
    // Sent within seconds of opening the page, or from a page open for over a day: the visitor
    // is asked to send again. The message stays in the form.
    const nextToken = check === 'too-fast' ? token : issueFormToken()
    return { status: 'resend', values, errors: {}, token: nextToken, submission }
  }

  const delivery = await deliver(values)
  if (delivery.status === 'sent') {
    return { status: 'sent', values: emptyEnquiry(), errors: {}, token, submission }
  }
  // Not sent: the form keeps the message and offers an email link carrying it.
  const retryMinutes = delivery.status === 'limited' ? delivery.minutes : undefined
  return { status: delivery.status, values, errors: {}, token, submission, retryMinutes }
}
