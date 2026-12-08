import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { BEING_PREPARED_TITLE, BeingPreparedView } from '@/components/layout/BeingPreparedView'
import { ResourceTextView } from '@/components/resources/ResourceTextView'
import { findPage } from '@/lib/cms/content'
import { type ResourceTextPage, findResourceTextPage } from '@/lib/resources/text-pages'

type Props = { params: Promise<{ page: string }> }

// Only the three Resources text pages live here; Downloads, Reports & Publications and Statistics
// have their own folders, which take precedence. Any other address is a 404.
async function load(params: Props['params']): Promise<ResourceTextPage> {
  const config = findResourceTextPage((await params).page)
  if (!config) notFound()
  return config
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await findPage((await load(params)).slug)
  if (!page) return { title: BEING_PREPARED_TITLE, robots: { index: false } }
  return { title: page.title, description: page.summary ?? undefined }
}

/**
 * Resources > Tariff & Metering Information, Consumer Education and Useful Links (FR-MET-01,
 * FR-CON-01, D-118): the published Pages entry with the same web address. Until staff publish it,
 * "This section is being prepared", so publishing it in the admin panel is all it takes to go live.
 */
export default async function ResourceTextRoute({ params }: Props) {
  const config = await load(params)
  const page = await findPage(config.slug)
  return page ? <ResourceTextView page={page} config={config} /> : <BeingPreparedView />
}
