import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { LicensingView } from '@/components/licences/LicensingView'
import { findPage } from '@/lib/cms/content'
import { LICENSING_PAGE_SLUG } from '@/lib/licences/register'
import { licensingCategories } from '@/lib/licences/store'
import { routes } from '@/lib/navigation'

type Props = { params: Promise<{ category: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params
  const current = (await licensingCategories()).find((item) => item.slug === category)
  return current ? { title: `${current.title} | ${routes.licensing.label}` } : {}
}

/**
 * One licence category's details (FR-LICP-02, D-110). Only a published category has a page; any
 * other address is a 404. The address is only compared with the published categories.
 */
export default async function LicensingCategoryPage({ params }: Props) {
  const { category } = await params
  const [categories, page] = await Promise.all([licensingCategories(), findPage(LICENSING_PAGE_SLUG)])
  const current = categories.find((item) => item.slug === category)
  if (!current) notFound()
  return <LicensingView categories={categories} current={current} page={page} />
}
