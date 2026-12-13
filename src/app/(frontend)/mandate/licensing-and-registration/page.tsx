import type { Metadata } from 'next'

import { LicensingView } from '@/components/licences/LicensingView'
import { parseActivity } from '@/components/licences/RegistrationGuide'
import { findPage } from '@/lib/cms/content'
import { LICENSING_PAGE_SLUG } from '@/lib/licences/register'
import { licensingCategories } from '@/lib/licences/store'
import { routes } from '@/lib/navigation'

export const metadata: Metadata = {
  title: routes.licensing.label,
  description: 'The licences, permits and registrations OGSERC issues, what each requires, and how to apply.',
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/** The Licensing & Registration page with the first category chosen (FR-LICP-01, D-110). */
export default async function LicensingPage({ searchParams }: Props) {
  const [categories, page] = await Promise.all([licensingCategories(), findPage(LICENSING_PAGE_SLUG)])
  const activity = parseActivity(await searchParams)
  return (
    <LicensingView
      categories={categories}
      current={categories[0]}
      page={page}
      basePath={routes.licensing.path}
      activity={activity}
    />
  )
}
