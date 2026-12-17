import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { BEING_PREPARED_TITLE, BeingPreparedView } from '@/components/layout/BeingPreparedView'
import { MandateTextView } from '@/components/mandate/MandateTextView'
import { findPage } from '@/lib/cms/content'
import { type MandateTextPage, findMandateTextPage } from '@/lib/mandate/text-pages'

type Props = { params: Promise<{ page: string }> }

// Only the three Mandate text pages live here; Licensing & Registration has its own folder, which
// takes precedence. Any other address is a 404.
async function load(params: Props['params']): Promise<MandateTextPage> {
  const config = findMandateTextPage((await params).page)
  if (!config) notFound()
  return config
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await findPage((await load(params)).slug)
  if (!page) return { title: BEING_PREPARED_TITLE, robots: { index: false } }
  return { title: page.title, description: page.summary ?? undefined }
}

/**
 * Mandate > Whistleblowing, Petitions, and Hearings & Dispute Resolution (D-151): the published Pages
 * entry with the same web address. Until staff publish it, "This section is being prepared", so
 * publishing it in the admin panel is all it takes to go live.
 */
export default async function MandateTextRoute({ params }: Props) {
  const config = await load(params)
  const page = await findPage(config.slug)
  return page ? <MandateTextView page={page} config={config} /> : <BeingPreparedView />
}
